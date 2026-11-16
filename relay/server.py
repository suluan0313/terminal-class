#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
终端小课 · 中转站

手机上的 app 从外面连不到，所以需要这么一个一直开着的小服务站在中间：
  - app 把学习进度、问答记录、整理好的笔记同步到这里；
  - 别的 AI 通过 MCP 连到这里，能看到学得怎么样，也能回答你留给它的问题。

只用 Python 自带的库，不用装任何东西。运行：

    python server.py

第一次运行会生成一个口令，存在 data/token.txt 里，并把两个地址打在屏幕上：
  - 给 app 用的：  http://127.0.0.1:8765/app/<口令>
  - 给 AI 用的：   http://<这台机器对外的地址>/mcp/<口令>

可以用环境变量改设置：TC_PORT（端口，默认 8765）、TC_DATA（数据目录，默认 ./data）、TC_TOKEN（自己指定口令）。
"""
import json
import os
import secrets
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

PORT = int(os.environ.get("TC_PORT", "8765"))
DATA = os.environ.get("TC_DATA", os.path.join(os.path.dirname(os.path.abspath(__file__)), "data"))
STATE_FILE = os.path.join(DATA, "state.json")
TOKEN_FILE = os.path.join(DATA, "token.txt")
MCP_VERSIONS = ["2025-06-18", "2025-03-26", "2024-11-05"]
LOCK = threading.Lock()


def load_token():
    os.makedirs(DATA, exist_ok=True)
    env = os.environ.get("TC_TOKEN", "").strip()
    if env:
        return env
    if os.path.exists(TOKEN_FILE):
        with open(TOKEN_FILE, encoding="utf-8") as f:
            t = f.read().strip()
            if t:
                return t
    t = secrets.token_urlsafe(18)
    with open(TOKEN_FILE, "w", encoding="utf-8") as f:
        f.write(t + "\n")
    return t


TOKEN = load_token()


def load_state():
    try:
        with open(STATE_FILE, encoding="utf-8") as f:
            s = json.load(f)
    except Exception:
        s = {}
    s.setdefault("progress", None)      # app 最近一次报上来的进度
    s.setdefault("synced_at", 0)        # 最近一次同步的时间（毫秒）
    s.setdefault("records", [])         # 问答记录，只增不删
    s.setdefault("notes", [])           # 模型整理好的学习笔记
    s.setdefault("questions", [])       # 留给外面 AI 的问题
    s.setdefault("inbox", [])           # 要送回 app 的东西：回答、留言
    return s


def save_state(s):
    tmp = STATE_FILE + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(s, f, ensure_ascii=False)
    os.replace(tmp, STATE_FILE)


STATE = load_state()


def now_ms():
    return int(time.time() * 1000)


def stamp(ms):
    return time.strftime("%Y-%m-%d %H:%M", time.localtime(ms / 1000)) if ms else "从未"


# ---------------------------------------------------------------- app 这一侧

def app_sync(body):
    """app 报进度、交新记录，顺便取走还没看到的回答和留言。"""
    with LOCK:
        if isinstance(body.get("progress"), dict):
            STATE["progress"] = body["progress"]
        have = {r.get("t") for r in STATE["records"]}
        for r in body.get("records") or []:
            if isinstance(r, dict) and r.get("t") not in have:
                STATE["records"].append(r)
                have.add(r.get("t"))
        STATE["records"].sort(key=lambda r: r.get("t") or 0)
        have_n = {n.get("t") for n in STATE["notes"]}
        for n in body.get("notes") or []:
            if isinstance(n, dict) and n.get("t") not in have_n:
                STATE["notes"].append(n)
        seen = set(body.get("seen") or [])
        for item in STATE["inbox"]:
            if item["id"] in seen:
                item["delivered"] = True
        STATE["synced_at"] = now_ms()
        save_state(STATE)
        pending = [i for i in STATE["inbox"] if not i.get("delivered")]
        return {"ok": True, "records": len(STATE["records"]), "notes": len(STATE["notes"]), "inbox": pending,
                "waiting": len([q for q in STATE["questions"] if not q.get("answered")])}


def app_ask(body):
    """app 把一个问题留给外面的 AI。"""
    q = str(body.get("q") or "").strip()
    if not q:
        return {"ok": False, "error": "问题是空的"}
    with LOCK:
        qid = str(body.get("id") or ("q" + str(now_ms())))
        if not any(x["id"] == qid for x in STATE["questions"]):
            STATE["questions"].append({"id": qid, "t": body.get("t") or now_ms(), "q": q, "ctx": body.get("ctx") or {}, "answered": False})
            save_state(STATE)
        return {"ok": True, "id": qid}


# ---------------------------------------------------------------- AI 这一侧（MCP 工具）

def rec_text(r):
    head = "[%s] 第 %s 步「%s」" % (stamp(r.get("t")), (r.get("i") or 0) + 1, r.get("step") or "")
    kind = r.get("kind")
    if kind == "msg":
        return "%s\n%s 给学生的留言：%s" % (head, r.get("from") or "外面的 AI", r.get("a"))
    if kind == "ask":
        body = "学生问：%s" % r.get("q")
    elif kind == "ext":
        body = "学生留给外面 AI 的问题：%s" % r.get("q")
    else:
        body = "学生敲错：%s" % r.get("q")
        if r.get("d"):
            body += "\n程序判断：%s" % r.get("d")
    who = "外面的 AI 答" if kind == "ext" else "老师答"
    return "%s\n%s\n%s：%s" % (head, body, who, r.get("a"))


def tool_get_progress(_args):
    p = STATE["progress"]
    if not p:
        return "还没有收到 app 同步上来的进度。让学生在 app 的“外部连接”里填好中转站地址，点一次同步。"
    out = ["最近一次同步：%s" % stamp(STATE["synced_at"])]
    if p.get("finished"):
        out.append("学生已经学完全部 %s 步，现在是自由练习。" % p.get("total"))
    else:
        out.append("现在学到第 %s 步，共 %s 步。章节：%s；这一步：%s。" % (p.get("step"), p.get("total"), p.get("chapter"), p.get("title")))
    out.append("最远学到过第 %s 步。" % p.get("max"))
    ch = p.get("chapters") or []
    if ch:
        out.append("各章进度：" + "；".join("%s %s/%s" % (c.get("name"), c.get("done"), c.get("total")) for c in ch))
    recs = STATE["records"]
    asks = [r for r in recs if r.get("kind") == "ask"]
    fixes = [r for r in recs if r.get("kind") == "fix"]
    out.append("累计问答记录 %d 条：主动提问 %d 条，敲错后老师讲解 %d 条。整理好的笔记 %d 份。" % (len(recs), len(asks), len(fixes), len(STATE["notes"])))
    count = {}
    for r in fixes:
        key = (r.get("i") or 0, r.get("step") or "")
        count[key] = count.get(key, 0) + 1
    hard = sorted(count.items(), key=lambda kv: -kv[1])[:5]
    if hard:
        out.append("敲错后需要讲解最多的几步：" + "；".join("第 %d 步「%s」%d 次" % (k[0] + 1, k[1], v) for k, v in hard))
    waiting = [q for q in STATE["questions"] if not q.get("answered")]
    if waiting:
        out.append("有 %d 个问题在等外面的 AI 回答，用 get_pending_questions 查看。" % len(waiting))
    return "\n".join(out)


def tool_get_records(args):
    limit = max(1, min(100, int(args.get("limit") or 20)))
    kind = args.get("kind")
    recs = [r for r in STATE["records"] if not kind or r.get("kind") == kind]
    if not recs:
        return "还没有这类记录。"
    pick = recs[-limit:]
    return "共 %d 条，下面是最近的 %d 条（从旧到新）：\n\n" % (len(recs), len(pick)) + "\n\n".join(rec_text(r) for r in pick)


def tool_get_notes(_args):
    if not STATE["notes"]:
        return "还没有整理好的笔记。学生在 app 的“记录”里点“整理归档”之后才会有。"
    return "\n\n".join("【%s 到 %s，%s 条记录】\n%s" % (stamp(n.get("from")), stamp(n.get("to")), n.get("n"), n.get("text")) for n in STATE["notes"])


def tool_get_pending_questions(_args):
    waiting = [q for q in STATE["questions"] if not q.get("answered")]
    if not waiting:
        return "现在没有等着回答的问题。"
    out = []
    for q in waiting:
        c = q.get("ctx") or {}
        lines = ["问题编号：%s" % q["id"], "提问时间：%s" % stamp(q.get("t")), "问题：%s" % q["q"]]
        if c.get("title"):
            lines.append("当时学到：第 %s 步「%s」（%s）" % (c.get("step"), c.get("title"), c.get("chapter")))
        if c.get("goal"):
            lines.append("那一步的目标：%s" % c.get("goal"))
        if c.get("cwd"):
            lines.append("当时所在目录：%s" % c.get("cwd"))
        if c.get("recent"):
            lines.append("当时最近敲的命令和输出：\n%s" % c.get("recent"))
        out.append("\n".join(lines))
    return ("有 %d 个问题等着回答。学生完全零基础，请用中文、口语化、简短地回答，命令用反引号包起来；"
            "回答时调用 answer_question，带上问题编号。\n\n" % len(waiting)) + "\n\n".join(out)


def tool_answer_question(args):
    qid = str(args.get("id") or "")
    text = str(args.get("answer") or "").strip()
    if not text:
        return "回答是空的，没有保存。"
    with LOCK:
        q = next((x for x in STATE["questions"] if x["id"] == qid), None)
        if not q:
            return "没有编号是 %s 的问题。先用 get_pending_questions 看看有哪些。" % qid
        q["answered"] = True
        STATE["inbox"].append({"id": "a" + str(now_ms()) + secrets.token_hex(3), "kind": "answer", "qid": qid, "q": q["q"], "text": text,
                               "from": str(args.get("from") or "外面的 AI"), "t": now_ms(), "delivered": False})
        save_state(STATE)
    return "回答已经存好。学生下一次打开 app 或 app 下一次同步时就能看到。"


def tool_leave_message(args):
    text = str(args.get("text") or "").strip()
    if not text:
        return "留言是空的，没有保存。"
    with LOCK:
        STATE["inbox"].append({"id": "m" + str(now_ms()) + secrets.token_hex(3), "kind": "message", "text": text,
                               "from": str(args.get("from") or "外面的 AI"), "t": now_ms(), "delivered": False})
        save_state(STATE)
    return "留言已经存好，app 下一次同步时会显示给学生。"


FROM = {"type": "string", "description": "你是谁，会显示给学生看，比如 Claude。可以不填。"}
TOOLS = [
    {"name": "get_progress", "fn": tool_get_progress,
     "description": "查看学生在「终端小课」里学 Linux 命令的总体情况：学到第几步、各章进度、问过多少问题、哪几步最容易错、有没有问题在等回答。想知道“学得怎么样”先调这个。",
     "inputSchema": {"type": "object", "properties": {}}},
    {"name": "get_records", "fn": tool_get_records,
     "description": "查看学生和 app 里的老师之间的问答原文：主动提的问题，以及敲错命令后老师的讲解。用来了解具体卡在哪、怎么理解错的。",
     "inputSchema": {"type": "object", "properties": {
         "limit": {"type": "integer", "description": "要最近多少条，默认 20，最多 100"},
         "kind": {"type": "string", "enum": ["ask", "fix", "ext"], "description": "只看某一类：ask 主动提问，fix 敲错后的讲解，ext 留给外面 AI 的问题。不填就全部"}}}},
    {"name": "get_notes", "fn": tool_get_notes,
     "description": "查看 app 里的模型整理好的学习笔记（学到哪、反复卡住的地方、该记住的命令、建议再练的内容）。",
     "inputSchema": {"type": "object", "properties": {}}},
    {"name": "get_pending_questions", "fn": tool_get_pending_questions,
     "description": "查看学生在 app 里专门留给外面 AI 的、还没人回答的问题，附带提问时的现场（学到哪一步、所在目录、刚敲的命令）。",
     "inputSchema": {"type": "object", "properties": {}}},
    {"name": "answer_question", "fn": tool_answer_question,
     "description": "回答学生留下的一个问题。回答会出现在学生 app 的终端里。学生零基础，请用中文、口语化、简短地讲，命令用反引号包起来。",
     "inputSchema": {"type": "object", "required": ["id", "answer"], "properties": {
         "id": {"type": "string", "description": "问题编号，从 get_pending_questions 里拿"},
         "answer": {"type": "string", "description": "给学生的回答"}, "from": FROM}}},
    {"name": "leave_message", "fn": tool_leave_message,
     "description": "给学生留一句话（不针对某个问题），比如提醒复习某条命令。会显示在学生 app 的终端里。",
     "inputSchema": {"type": "object", "required": ["text"], "properties": {
         "text": {"type": "string", "description": "留言内容"}, "from": FROM}}},
]


def mcp_handle(msg):
    """处理一条 JSON-RPC 消息。通知类的消息返回 None。"""
    method = msg.get("method")
    mid = msg.get("id")
    params = msg.get("params") or {}
    if mid is None:
        return None
    def ok(result):
        return {"jsonrpc": "2.0", "id": mid, "result": result}
    def err(code, message):
        return {"jsonrpc": "2.0", "id": mid, "error": {"code": code, "message": message}}
    if method == "initialize":
        want = params.get("protocolVersion")
        return ok({"protocolVersion": want if want in MCP_VERSIONS else MCP_VERSIONS[0],
                   "capabilities": {"tools": {}},
                   "serverInfo": {"name": "terminal-class-relay", "title": "终端小课 · 学习记录", "version": "1.0.0"},
                   "instructions": "这里能看到一个零基础学生在「终端小课」里学 Linux 命令的进度和问答记录，也能回答她留下的问题。先调 get_progress。"})
    if method == "ping":
        return ok({})
    if method == "tools/list":
        return ok({"tools": [{k: t[k] for k in ("name", "description", "inputSchema")} for t in TOOLS]})
    if method == "tools/call":
        tool = next((t for t in TOOLS if t["name"] == params.get("name")), None)
        if not tool:
            return err(-32602, "没有这个工具：%s" % params.get("name"))
        try:
            text = tool["fn"](params.get("arguments") or {})
            return ok({"content": [{"type": "text", "text": text}], "isError": False})
        except Exception as e:  # 工具自己出错，按 MCP 的约定放在结果里
            return ok({"content": [{"type": "text", "text": "出错了：%s" % e}], "isError": True})
    if method in ("resources/list", "prompts/list"):
        return ok({"resources": []} if method.startswith("resources") else {"prompts": []})
    return err(-32601, "不支持的方法：%s" % method)


# ---------------------------------------------------------------- HTTP

class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    server_version = "terminal-class-relay/1.0"

    def log_message(self, fmt, *args):
        print("%s  %s" % (time.strftime("%H:%M:%S"), (fmt % args).replace(TOKEN, "<口令>")), flush=True)

    def send(self, code, obj=None, text=None):
        data = b"" if obj is None and text is None else (json.dumps(obj, ensure_ascii=False) if text is None else text).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8" if text is None else "text/plain; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.end_headers()
        self.wfile.write(data)

    def route(self):
        parts = [p for p in self.path.split("?")[0].split("/") if p]
        if len(parts) >= 2 and parts[0] in ("app", "mcp") and secrets.compare_digest(parts[1], TOKEN):
            return parts[0], parts[2] if len(parts) > 2 else ""
        return None, None

    def read_json(self):
        n = int(self.headers.get("Content-Length") or 0)
        raw = self.rfile.read(n) if n else b""
        return json.loads(raw.decode("utf-8")) if raw else {}

    def do_OPTIONS(self):
        self.send(204)

    def do_GET(self):
        kind, _ = self.route()
        if self.path.split("?")[0] in ("/", "/health"):
            return self.send(200, text="终端小课中转站在运行。\n")
        if kind == "mcp":
            return self.send(405, {"error": "这个地址只接受 POST"})
        if kind == "app":
            return self.send(200, {"ok": True, "synced_at": STATE["synced_at"]})
        self.send(404, {"error": "地址不对，或者口令不对"})

    def do_POST(self):
        # 先把发来的内容读完再说别的。连接是复用的，不读完的话，剩下的内容会被当成下一个请求的开头。
        try:
            body = self.read_json()
            bad = False
        except Exception:
            body, bad = None, True
        kind, sub = self.route()
        if not kind:
            return self.send(404, {"error": "地址不对，或者口令不对"})
        if bad:
            return self.send(400, {"error": "发来的不是合法的 JSON"})
        if kind == "app":
            if sub == "sync":
                return self.send(200, app_sync(body))
            if sub == "ask":
                return self.send(200, app_ask(body))
            return self.send(404, {"error": "没有这个接口"})
        # MCP：可以是一条消息，也可以是一批
        if isinstance(body, list):
            out = [r for r in (mcp_handle(m) for m in body if isinstance(m, dict)) if r is not None]
            return self.send(200, out) if out else self.send(202)
        if not isinstance(body, dict):
            return self.send(400, {"error": "格式不对"})
        res = mcp_handle(body)
        return self.send(202) if res is None else self.send(200, res)


def main():
    srv = ThreadingHTTPServer(("0.0.0.0", PORT), Handler)
    print("终端小课中转站已启动，端口 %d，数据存在 %s" % (PORT, DATA))
    print("")
    print("填进 app（设置 → 外部连接 → 中转站地址）：")
    print("    http://127.0.0.1:%d/app/%s" % (PORT, TOKEN))
    print("")
    print("给别的 AI 用的 MCP 地址（把前面换成这台机器对外的网址）：")
    print("    https://你的对外网址/mcp/%s" % TOKEN)
    print("")
    print("口令等于钥匙，别发到公开的地方。按 Ctrl+C 停止。", flush=True)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print("\n已停止。")


if __name__ == "__main__":
    main()
