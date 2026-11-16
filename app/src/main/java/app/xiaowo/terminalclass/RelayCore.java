package app.xiaowo.terminalclass;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.security.SecureRandom;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.Date;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/**
 * 内置的中转站：一个只监听本机的小型 HTTP 服务。
 *
 * - app 自己把进度、问答记录、笔记交到 /app/口令/sync；
 * - 别的 AI 通过 MCP 连 /mcp/口令，能看学习情况，也能回答留下的问题。
 *
 * 这个类不依赖安卓，所以可以在电脑上单独运行和测试。
 */
final class RelayCore {
    static final int DEFAULT_PORT = 8765;
    private static final List<String> MCP_VERSIONS = Arrays.asList("2025-06-18", "2025-03-26", "2024-11-05");

    private final File dir;
    private final File stateFile;
    private final int port;
    private final String token;
    private final Object lock = new Object();
    private Map<String, Object> state;
    private volatile ServerSocket server;
    private volatile boolean running;

    RelayCore(File dir, int port) throws Exception {
        this.dir = dir;
        this.port = port;
        this.stateFile = new File(dir, "state.json");
        this.token = loadToken(dir);
        this.state = loadState();
    }

    String token() { return token; }
    int port() { return port; }
    boolean isRunning() { return running; }

    /** 口令存在文件里，第一次用的时候随机生成。 */
    static String loadToken(File dir) throws Exception {
        if (!dir.isDirectory() && !dir.mkdirs()) throw new Exception("建不了数据目录");
        File f = new File(dir, "token.txt");
        if (f.isFile()) {
            String t = new String(Files.readAllBytes(f.toPath()), StandardCharsets.UTF_8).trim();
            if (!t.isEmpty()) return t;
        }
        byte[] b = new byte[18];
        new SecureRandom().nextBytes(b);
        final String abc = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
        StringBuilder t = new StringBuilder();
        for (byte x : b) t.append(abc.charAt((x & 0xff) % abc.length()));
        try (FileOutputStream o = new FileOutputStream(f)) { o.write((t + "\n").getBytes(StandardCharsets.UTF_8)); }
        return t.toString();
    }

    // ------------------------------------------------------------ 数据

    @SuppressWarnings("unchecked")
    private Map<String, Object> loadState() {
        Map<String, Object> s = null;
        try {
            if (stateFile.isFile()) s = (Map<String, Object>) Json.parse(new String(Files.readAllBytes(stateFile.toPath()), StandardCharsets.UTF_8));
        } catch (Exception ignored) { }
        if (s == null) s = new LinkedHashMap<>();
        if (!(s.get("records") instanceof List)) s.put("records", new ArrayList<>());
        if (!(s.get("notes") instanceof List)) s.put("notes", new ArrayList<>());
        if (!(s.get("questions") instanceof List)) s.put("questions", new ArrayList<>());
        if (!(s.get("inbox") instanceof List)) s.put("inbox", new ArrayList<>());
        if (!(s.get("synced_at") instanceof Number)) s.put("synced_at", 0L);
        return s;
    }

    private void saveState() throws Exception {
        File tmp = new File(dir, "state.json.tmp");
        try (FileOutputStream o = new FileOutputStream(tmp)) { o.write(Json.str(state).getBytes(StandardCharsets.UTF_8)); }
        if (!tmp.renameTo(stateFile)) {
            try (FileOutputStream o = new FileOutputStream(stateFile)) { o.write(Json.str(state).getBytes(StandardCharsets.UTF_8)); }
        }
    }

    @SuppressWarnings("unchecked")
    private List<Map<String, Object>> list(String key) { return (List<Map<String, Object>>) state.get(key); }

    @SuppressWarnings("unchecked")
    private static Map<String, Object> map(Object o) { return o instanceof Map ? (Map<String, Object>) o : new LinkedHashMap<String, Object>(); }

    private static String s(Object o) { return o == null ? "" : String.valueOf(o); }

    private static long num(Object o) { return o instanceof Number ? ((Number) o).longValue() : 0L; }

    private static String stamp(long ms) {
        return ms <= 0 ? "从未" : new SimpleDateFormat("yyyy-MM-dd HH:mm", Locale.US).format(new Date(ms));
    }

    private static Map<String, Object> obj(Object... kv) {
        Map<String, Object> m = new LinkedHashMap<>();
        for (int k = 0; k + 1 < kv.length; k += 2) m.put((String) kv[k], kv[k + 1]);
        return m;
    }

    private static String rnd() {
        return Long.toHexString(new SecureRandom().nextLong() & 0xffffffL);
    }

    // ------------------------------------------------------------ app 这一侧

    private Map<String, Object> appSync(Map<String, Object> body) throws Exception {
        synchronized (lock) {
            if (body.get("progress") instanceof Map) state.put("progress", body.get("progress"));
            List<Map<String, Object>> recs = list("records");
            Set<Long> have = new HashSet<>();
            for (Map<String, Object> r : recs) have.add(num(r.get("t")));
            if (body.get("records") instanceof List) {
                for (Object o : (List<?>) body.get("records")) {
                    if (!(o instanceof Map)) continue;
                    Map<String, Object> r = map(o);
                    if (have.add(num(r.get("t")))) recs.add(r);
                }
            }
            Collections.sort(recs, (a, b) -> Long.compare(num(a.get("t")), num(b.get("t"))));
            List<Map<String, Object>> notes = list("notes");
            Set<Long> haveN = new HashSet<>();
            for (Map<String, Object> n : notes) haveN.add(num(n.get("t")));
            if (body.get("notes") instanceof List) {
                for (Object o : (List<?>) body.get("notes")) {
                    if (o instanceof Map && haveN.add(num(map(o).get("t")))) notes.add(map(o));
                }
            }
            Set<String> seen = new HashSet<>();
            if (body.get("seen") instanceof List) for (Object o : (List<?>) body.get("seen")) seen.add(s(o));
            List<Object> pending = new ArrayList<>();
            for (Map<String, Object> it : list("inbox")) {
                if (seen.contains(s(it.get("id")))) it.put("delivered", Boolean.TRUE);
                if (!Boolean.TRUE.equals(it.get("delivered"))) pending.add(it);
            }
            state.put("synced_at", System.currentTimeMillis());
            saveState();
            return obj("ok", Boolean.TRUE, "records", (long) recs.size(), "notes", (long) notes.size(), "inbox", pending, "waiting", (long) waiting().size());
        }
    }

    private Map<String, Object> appAsk(Map<String, Object> body) throws Exception {
        String q = s(body.get("q")).trim();
        if (q.isEmpty()) return obj("ok", Boolean.FALSE, "error", "问题是空的");
        synchronized (lock) {
            String id = s(body.get("id"));
            if (id.isEmpty()) id = "q" + System.currentTimeMillis();
            boolean dup = false;
            for (Map<String, Object> x : list("questions")) if (id.equals(s(x.get("id")))) dup = true;
            if (!dup) {
                long t = num(body.get("t"));
                list("questions").add(obj("id", id, "t", t > 0 ? t : System.currentTimeMillis(), "q", q, "ctx", map(body.get("ctx")), "answered", Boolean.FALSE));
                saveState();
            }
            return obj("ok", Boolean.TRUE, "id", id);
        }
    }

    private List<Map<String, Object>> waiting() {
        List<Map<String, Object>> w = new ArrayList<>();
        for (Map<String, Object> q : list("questions")) if (!Boolean.TRUE.equals(q.get("answered"))) w.add(q);
        return w;
    }

    // ------------------------------------------------------------ AI 这一侧：六个工具

    private static String recText(Map<String, Object> r) {
        String head = "[" + stamp(num(r.get("t"))) + "] 第 " + (num(r.get("i")) + 1) + " 步「" + s(r.get("step")) + "」";
        String kind = s(r.get("kind"));
        String from = s(r.get("from")).isEmpty() ? "外面的 AI" : s(r.get("from"));
        if (kind.equals("msg")) return head + "\n" + from + " 给学生的留言：" + s(r.get("a"));
        if (kind.equals("ask")) return head + "\n学生问：" + s(r.get("q")) + "\n老师答：" + s(r.get("a"));
        if (kind.equals("ext")) return head + "\n学生留给外面 AI 的问题：" + s(r.get("q")) + "\n" + from + " 答：" + s(r.get("a"));
        String body = "学生敲错：" + s(r.get("q"));
        if (!s(r.get("d")).isEmpty()) body += "\n程序判断：" + s(r.get("d"));
        return head + "\n" + body + "\n老师答：" + s(r.get("a"));
    }

    private String toolProgress() {
        if (!(state.get("progress") instanceof Map)) return "还没有收到 app 同步上来的进度。让学生在 app 的“外部连接”里开启中转站，点一次同步。";
        Map<String, Object> p = map(state.get("progress"));
        StringBuilder out = new StringBuilder("最近一次同步：" + stamp(num(state.get("synced_at"))));
        if (Boolean.TRUE.equals(p.get("finished"))) out.append("\n学生已经学完全部 ").append(num(p.get("total"))).append(" 步，现在是自由练习。");
        else out.append("\n现在学到第 ").append(num(p.get("step"))).append(" 步，共 ").append(num(p.get("total"))).append(" 步。章节：").append(s(p.get("chapter"))).append("；这一步：").append(s(p.get("title"))).append("。");
        out.append("\n最远学到过第 ").append(num(p.get("max"))).append(" 步。");
        if (p.get("chapters") instanceof List && !((List<?>) p.get("chapters")).isEmpty()) {
            List<String> parts = new ArrayList<>();
            for (Object o : (List<?>) p.get("chapters")) {
                Map<String, Object> c = map(o);
                parts.add(s(c.get("name")) + " " + num(c.get("done")) + "/" + num(c.get("total")));
            }
            out.append("\n各章进度：").append(String.join("；", parts));
        }
        int asks = 0, fixes = 0;
        final Map<String, Integer> count = new HashMap<>();
        for (Map<String, Object> r : list("records")) {
            String k = s(r.get("kind"));
            if (k.equals("ask")) asks++;
            if (k.equals("fix")) {
                fixes++;
                String key = "第 " + (num(r.get("i")) + 1) + " 步「" + s(r.get("step")) + "」";
                Integer c = count.get(key);
                count.put(key, c == null ? 1 : c + 1);
            }
        }
        out.append("\n累计问答记录 ").append(list("records").size()).append(" 条：主动提问 ").append(asks).append(" 条，敲错后老师讲解 ").append(fixes).append(" 条。整理好的笔记 ").append(list("notes").size()).append(" 份。");
        if (!count.isEmpty()) {
            List<String> keys = new ArrayList<>(count.keySet());
            Collections.sort(keys, (a, b) -> count.get(b) - count.get(a));
            List<String> hard = new ArrayList<>();
            for (String k : keys.subList(0, Math.min(5, keys.size()))) hard.add(k + count.get(k) + " 次");
            out.append("\n敲错后需要讲解最多的几步：").append(String.join("；", hard));
        }
        int w = waiting().size();
        if (w > 0) out.append("\n有 ").append(w).append(" 个问题在等外面的 AI 回答，用 get_pending_questions 查看。");
        return out.toString();
    }

    private String toolRecords(Map<String, Object> args) {
        long limit = Math.max(1, Math.min(100, num(args.get("limit")) == 0 ? 20 : num(args.get("limit"))));
        String kind = s(args.get("kind"));
        List<Map<String, Object>> recs = new ArrayList<>();
        for (Map<String, Object> r : list("records")) if (kind.isEmpty() || kind.equals(s(r.get("kind")))) recs.add(r);
        if (recs.isEmpty()) return "还没有这类记录。";
        List<Map<String, Object>> pick = recs.subList((int) Math.max(0, recs.size() - limit), recs.size());
        List<String> parts = new ArrayList<>();
        for (Map<String, Object> r : pick) parts.add(recText(r));
        return "共 " + recs.size() + " 条，下面是最近的 " + pick.size() + " 条（从旧到新）：\n\n" + String.join("\n\n", parts);
    }

    private String toolNotes() {
        if (list("notes").isEmpty()) return "还没有整理好的笔记。学生在 app 的“记录”里点“整理归档”之后才会有。";
        List<String> parts = new ArrayList<>();
        for (Map<String, Object> n : list("notes")) parts.add("【" + stamp(num(n.get("from"))) + " 到 " + stamp(num(n.get("to"))) + "，" + num(n.get("n")) + " 条记录】\n" + s(n.get("text")));
        return String.join("\n\n", parts);
    }

    private String toolPending() {
        List<Map<String, Object>> w = waiting();
        if (w.isEmpty()) return "现在没有等着回答的问题。";
        List<String> out = new ArrayList<>();
        for (Map<String, Object> q : w) {
            Map<String, Object> c = map(q.get("ctx"));
            StringBuilder b = new StringBuilder("问题编号：" + s(q.get("id")) + "\n提问时间：" + stamp(num(q.get("t"))) + "\n问题：" + s(q.get("q")));
            if (!s(c.get("title")).isEmpty()) b.append("\n当时学到：第 ").append(num(c.get("step"))).append(" 步「").append(s(c.get("title"))).append("」（").append(s(c.get("chapter"))).append("）");
            if (!s(c.get("goal")).isEmpty()) b.append("\n那一步的目标：").append(s(c.get("goal")));
            if (!s(c.get("cwd")).isEmpty()) b.append("\n当时所在目录：").append(s(c.get("cwd")));
            if (!s(c.get("recent")).isEmpty()) b.append("\n当时最近敲的命令和输出：\n").append(s(c.get("recent")));
            out.add(b.toString());
        }
        return "有 " + w.size() + " 个问题等着回答。学生完全零基础，请用中文、口语化、简短地回答，命令用反引号包起来；回答时调用 answer_question，带上问题编号。\n\n" + String.join("\n\n", out);
    }

    private String toolAnswer(Map<String, Object> args) throws Exception {
        String id = s(args.get("id")), text = s(args.get("answer")).trim();
        if (text.isEmpty()) return "回答是空的，没有保存。";
        synchronized (lock) {
            Map<String, Object> q = null;
            for (Map<String, Object> x : list("questions")) if (id.equals(s(x.get("id")))) q = x;
            if (q == null) return "没有编号是 " + id + " 的问题。先用 get_pending_questions 看看有哪些。";
            q.put("answered", Boolean.TRUE);
            long now = System.currentTimeMillis();
            list("inbox").add(obj("id", "a" + now + rnd(), "kind", "answer", "qid", id, "q", s(q.get("q")), "text", text,
                    "from", s(args.get("from")).isEmpty() ? "外面的 AI" : s(args.get("from")), "t", now, "delivered", Boolean.FALSE));
            saveState();
        }
        return "回答已经存好。学生下一次打开 app 或 app 下一次同步时就能看到。";
    }

    private String toolMessage(Map<String, Object> args) throws Exception {
        String text = s(args.get("text")).trim();
        if (text.isEmpty()) return "留言是空的，没有保存。";
        synchronized (lock) {
            long now = System.currentTimeMillis();
            list("inbox").add(obj("id", "m" + now + rnd(), "kind", "message", "text", text,
                    "from", s(args.get("from")).isEmpty() ? "外面的 AI" : s(args.get("from")), "t", now, "delivered", Boolean.FALSE));
            saveState();
        }
        return "留言已经存好，app 下一次同步时会显示给学生。";
    }

    private static Map<String, Object> schema(Object... kv) { return obj("type", "object", "properties", obj(kv)); }

    private static List<Object> toolList() {
        Map<String, Object> from = obj("type", "string", "description", "你是谁，会显示给学生看，比如 Claude。可以不填。");
        Map<String, Object> ans = schema("id", obj("type", "string", "description", "问题编号，从 get_pending_questions 里拿"),
                "answer", obj("type", "string", "description", "给学生的回答"), "from", from);
        ans.put("required", Arrays.asList("id", "answer"));
        Map<String, Object> msg = schema("text", obj("type", "string", "description", "留言内容"), "from", from);
        msg.put("required", Arrays.asList("text"));
        List<Object> t = new ArrayList<>();
        t.add(obj("name", "get_progress", "description", "查看学生在「终端小课」里学 Linux 命令的总体情况：学到第几步、各章进度、问过多少问题、哪几步最容易错、有没有问题在等回答。想知道“学得怎么样”先调这个。", "inputSchema", schema()));
        t.add(obj("name", "get_records", "description", "查看学生和 app 里的老师之间的问答原文：主动提的问题，以及敲错命令后老师的讲解。用来了解具体卡在哪、怎么理解错的。",
                "inputSchema", schema("limit", obj("type", "integer", "description", "要最近多少条，默认 20，最多 100"),
                        "kind", obj("type", "string", "enum", Arrays.asList("ask", "fix", "ext"), "description", "只看某一类：ask 主动提问，fix 敲错后的讲解，ext 留给外面 AI 的问题。不填就全部"))));
        t.add(obj("name", "get_notes", "description", "查看 app 里的模型整理好的学习笔记（学到哪、反复卡住的地方、该记住的命令、建议再练的内容）。", "inputSchema", schema()));
        t.add(obj("name", "get_pending_questions", "description", "查看学生在 app 里专门留给外面 AI 的、还没人回答的问题，附带提问时的现场（学到哪一步、所在目录、刚敲的命令）。", "inputSchema", schema()));
        t.add(obj("name", "answer_question", "description", "回答学生留下的一个问题。回答会出现在学生 app 的终端里。学生零基础，请用中文、口语化、简短地讲，命令用反引号包起来。", "inputSchema", ans));
        t.add(obj("name", "leave_message", "description", "给学生留一句话（不针对某个问题），比如提醒复习某条命令。会显示在学生 app 的终端里。", "inputSchema", msg));
        return t;
    }

    private String callTool(String name, Map<String, Object> args) throws Exception {
        synchronized (lock) {
            switch (name) {
                case "get_progress": return toolProgress();
                case "get_records": return toolRecords(args);
                case "get_notes": return toolNotes();
                case "get_pending_questions": return toolPending();
                case "answer_question": return toolAnswer(args);
                case "leave_message": return toolMessage(args);
                default: return null;
            }
        }
    }

    /** 处理一条 JSON-RPC 消息；通知类的消息返回 null。 */
    private Map<String, Object> mcp(Map<String, Object> msg) {
        if (!msg.containsKey("id") || msg.get("id") == null) return null;
        Object id = msg.get("id");
        String method = s(msg.get("method"));
        Map<String, Object> params = map(msg.get("params"));
        Object result;
        switch (method) {
            case "initialize": {
                String want = s(params.get("protocolVersion"));
                result = obj("protocolVersion", MCP_VERSIONS.contains(want) ? want : MCP_VERSIONS.get(0),
                        "capabilities", obj("tools", obj()),
                        "serverInfo", obj("name", "terminal-class-relay", "title", "终端小课 · 学习记录", "version", "1.0.0"),
                        "instructions", "这里能看到一个零基础学生在「终端小课」里学 Linux 命令的进度和问答记录，也能回答她留下的问题。先调 get_progress。");
                break;
            }
            case "ping": result = obj(); break;
            case "tools/list": result = obj("tools", toolList()); break;
            case "resources/list": result = obj("resources", new ArrayList<>()); break;
            case "prompts/list": result = obj("prompts", new ArrayList<>()); break;
            case "tools/call": {
                String text;
                boolean bad = false;
                try {
                    text = callTool(s(params.get("name")), map(params.get("arguments")));
                    if (text == null) return obj("jsonrpc", "2.0", "id", id, "error", obj("code", -32602L, "message", "没有这个工具：" + s(params.get("name"))));
                } catch (Exception e) {
                    text = "出错了：" + e.getMessage();
                    bad = true;
                }
                List<Object> content = new ArrayList<>();
                content.add(obj("type", "text", "text", text));
                result = obj("content", content, "isError", bad);
                break;
            }
            default:
                return obj("jsonrpc", "2.0", "id", id, "error", obj("code", -32601L, "message", "不支持的方法：" + method));
        }
        return obj("jsonrpc", "2.0", "id", id, "result", result);
    }

    // ------------------------------------------------------------ HTTP

    /** 开始监听。只监听本机，外面要连进来得靠隧道。 */
    void start() throws Exception {
        if (running) return;
        server = new ServerSocket(port, 50, InetAddress.getByName("127.0.0.1"));
        running = true;
        Thread t = new Thread(() -> {
            while (running) {
                try {
                    final Socket c = server.accept();
                    new Thread(() -> serve(c)).start();
                } catch (Exception e) {
                    if (!running) break;
                }
            }
        }, "relay-accept");
        t.setDaemon(true);
        t.start();
    }

    void stop() {
        running = false;
        try { if (server != null) server.close(); } catch (Exception ignored) { }
    }

    private static String readLine(InputStream in) throws Exception {
        ByteArrayOutputStream b = new ByteArrayOutputStream();
        int c;
        while ((c = in.read()) >= 0) {
            if (c == '\n') break;
            if (c != '\r') b.write(c);
            if (b.size() > 16384) throw new Exception("请求行太长");
        }
        if (c < 0 && b.size() == 0) return null;
        return b.toString("UTF-8");
    }

    private void serve(Socket c) {
        try {
            c.setSoTimeout(30000);
            InputStream in = c.getInputStream();
            String first = readLine(in);
            if (first == null) return;
            String[] rl = first.split(" ");
            String method = rl.length > 0 ? rl[0] : "", path = rl.length > 1 ? rl[1] : "/";
            int len = 0;
            String h;
            while ((h = readLine(in)) != null && !h.isEmpty()) {
                int k = h.indexOf(':');
                if (k > 0 && h.substring(0, k).trim().equalsIgnoreCase("content-length")) len = Integer.parseInt(h.substring(k + 1).trim());
            }
            if (len < 0 || len > 8 * 1024 * 1024) { respond(c, 413, "{\"error\":\"内容太大\"}"); return; }
            byte[] body = new byte[len];
            int got = 0;
            while (got < len) {
                int n = in.read(body, got, len - got);
                if (n < 0) break;
                got += n;
            }
            handle(c, method, path, new String(body, 0, got, StandardCharsets.UTF_8));
        } catch (Exception ignored) {
        } finally {
            try { c.close(); } catch (Exception ignored) { }
        }
    }

    private void respond(Socket c, int code, String json) throws Exception {
        byte[] data = json == null ? new byte[0] : json.getBytes(StandardCharsets.UTF_8);
        String head = "HTTP/1.1 " + code + " X\r\nContent-Type: application/json; charset=utf-8\r\nContent-Length: " + data.length
                + "\r\nAccess-Control-Allow-Origin: *\r\nAccess-Control-Allow-Headers: *\r\nAccess-Control-Allow-Methods: GET, POST, OPTIONS\r\nConnection: close\r\n\r\n";
        OutputStream o = c.getOutputStream();
        o.write(head.getBytes(StandardCharsets.US_ASCII));
        o.write(data);
        o.flush();
    }

    private static boolean same(String a, String b) {
        if (a.length() != b.length()) return false;
        int d = 0;
        for (int k = 0; k < a.length(); k++) d |= a.charAt(k) ^ b.charAt(k);
        return d == 0;
    }

    private void handle(Socket c, String method, String rawPath, String body) throws Exception {
        if (method.equals("OPTIONS")) { respond(c, 204, null); return; }
        String path = rawPath.split("\\?")[0];
        List<String> parts = new ArrayList<>();
        for (String p : path.split("/")) if (!p.isEmpty()) parts.add(p);
        if (method.equals("GET") && (path.equals("/") || path.equals("/health"))) { respond(c, 200, Json.str(obj("ok", Boolean.TRUE, "name", "终端小课中转站"))); return; }
        String kind = parts.size() >= 2 && (parts.get(0).equals("app") || parts.get(0).equals("mcp")) && same(parts.get(1), token) ? parts.get(0) : null;
        if (kind == null) { respond(c, 404, Json.str(obj("error", "地址不对，或者口令不对"))); return; }
        if (method.equals("GET")) {
            if (kind.equals("mcp")) respond(c, 405, Json.str(obj("error", "这个地址只接受 POST")));
            else respond(c, 200, Json.str(obj("ok", Boolean.TRUE)));
            return;
        }
        if (!method.equals("POST")) { respond(c, 405, Json.str(obj("error", "不支持这种请求"))); return; }
        Object parsed;
        try { parsed = body.trim().isEmpty() ? new LinkedHashMap<String, Object>() : Json.parse(body); }
        catch (Exception e) { respond(c, 400, Json.str(obj("error", "发来的不是合法的 JSON"))); return; }
        if (kind.equals("app")) {
            String sub = parts.size() > 2 ? parts.get(2) : "";
            if (sub.equals("sync")) respond(c, 200, Json.str(appSync(map(parsed))));
            else if (sub.equals("ask")) respond(c, 200, Json.str(appAsk(map(parsed))));
            else respond(c, 404, Json.str(obj("error", "没有这个接口")));
            return;
        }
        if (parsed instanceof List) {
            List<Object> out = new ArrayList<>();
            for (Object o : (List<?>) parsed) {
                if (!(o instanceof Map)) continue;
                Map<String, Object> r = mcp(map(o));
                if (r != null) out.add(r);
            }
            if (out.isEmpty()) respond(c, 202, null); else respond(c, 200, Json.str(out));
            return;
        }
        if (!(parsed instanceof Map)) { respond(c, 400, Json.str(obj("error", "格式不对"))); return; }
        Map<String, Object> r = mcp(map(parsed));
        if (r == null) respond(c, 202, null); else respond(c, 200, Json.str(r));
    }
}
