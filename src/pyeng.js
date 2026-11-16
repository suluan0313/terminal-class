
/* ================= Python：把真的 Python 引擎（Pyodide）接到这个终端上 ================= */
const PY_HELPER=String.raw`
import sys, io, os, json, codeop, traceback, linecache, builtins, time, random, copy, types, importlib

_real_time = time.time
_real_sleep = time.sleep
_real_input = builtins.input
ROOTS = ('/home/you', '/tmp')
ME = '<tc>'

class _Need(BaseException): pass
class _TooMuch(BaseException): pass

class _Out(io.StringIO):
    def __init__(self):
        super().__init__()
        self.n = 0
    def write(self, s):
        self.n += len(s)
        if self.n > 200000: raise _TooMuch()
        return super().write(s)

class _Run:
    def __init__(self, inputs, eof, limit):
        self.out = _Out(); self.inputs = list(inputs); self.eof = eof; self.i = 0; self.vt = 0.0; self.limit = limit
    def input(self, prompt=''):
        self.out.write(str(prompt))
        if self.i < len(self.inputs):
            s = self.inputs[self.i]; self.i += 1
            return s
        if self.eof: raise EOFError('EOF when reading a line')
        raise _Need()
    def sleep(self, s):
        self.vt += float(s)
    def time(self):
        return _real_time() + self.vt
    def tracer(self):
        t0 = _real_time(); n = [0]; limit = self.limit
        def tr(frame, ev, arg):
            n[0] += 1
            if n[0] % 2000 == 0 and _real_time() - t0 > limit: raise KeyboardInterrupt()
            return tr
        return tr
    def __enter__(self):
        self.saved = (sys.stdout, sys.stderr, list(sys.argv), list(sys.path), builtins.input, time.sleep, time.time, os.getcwd())
        sys.stdout = sys.stderr = self.out
        builtins.input = self.input; time.sleep = self.sleep; time.time = self.time
        importlib.invalidate_caches(); linecache.clearcache()
        return self
    def __exit__(self, *a):
        sys.settrace(None)
        sys.stdout, sys.stderr, sys.argv, sys.path[:], builtins.input, time.sleep, time.time, cwd = self.saved
        try: os.chdir(cwd)
        except Exception: pass
        for k, m in list(sys.modules.items()):
            f = getattr(m, '__file__', None) or ''
            if f.startswith(ROOTS): del sys.modules[k]
        return False

def _fmt(e):
    tb = e.__traceback__
    while tb is not None and tb.tb_frame.f_code.co_filename == ME: tb = tb.tb_next
    t = tb
    while t is not None and t.tb_next is not None:
        if t.tb_next.tb_frame.f_code.co_filename == ME: t.tb_next = None
        else: t = t.tb_next
    e.__traceback__ = tb
    return ''.join(traceback.format_exception(type(e), e, tb))

def _go(R, code, g, res):
    """运行一段编译好的代码，把各种结局记到 res 里"""
    try:
        sys.settrace(R.tracer())
        try: exec(code, g)
        finally: sys.settrace(None)
    except _Need: res['need'] = True
    except _TooMuch:
        res['err'] = '（输出太多了，已经替你停下。多半是循环停不下来。）\n'; res['exc'] = 'TooMuch'; res['code'] = 1
    except SystemExit as e:
        res['exit'] = True
        c = e.code
        if c is None: res['code'] = 0
        elif isinstance(c, int): res['code'] = c
        else: res['err'] = str(c) + '\n'; res['code'] = 1
    except KeyboardInterrupt as e:
        res['err'] = _fmt(e) + '（跑了好几秒还没停，像是死循环，已经替你按了 Ctrl+C。）\n'; res['exc'] = 'KeyboardInterrupt'; res['code'] = 130
    except BaseException as e:
        res['err'] = _fmt(e); res['exc'] = type(e).__name__; res['code'] = 1
        res['msg'] = str(e)

_last = {'g': None}

def run_src(src, path, argv, inputs, eof, seed, limit, cwd):
    res = {'out': '', 'err': '', 'need': False, 'exc': '', 'code': 0, 'exit': False, 'msg': ''}
    g = {'__name__': '__main__', '__builtins__': builtins}
    if path[0] == '/': g['__file__'] = path
    with _Run(json.loads(inputs), eof, limit) as R:
        try: os.chdir(cwd)
        except Exception: pass
        sys.argv = json.loads(argv)
        sys.path.insert(0, os.path.dirname(path) if path[0] == '/' else '')
        random.seed(seed)
        linecache.cache[path] = (len(src), None, src.splitlines(True), path)
        try:
            code = compile(src, path, 'exec')
        except BaseException as e:
            e.__traceback__ = None
            res['err'] = _fmt(e); res['exc'] = type(e).__name__; res['code'] = 1; res['msg'] = str(e)
        else:
            _go(R, code, g, res)
        res['out'] = R.out.getvalue()
    _last['g'] = g
    return json.dumps(res)

_repl = {'g': None, 'buf': [], 'cur': None}

def repl_open():
    _repl['g'] = {'__name__': '__main__', '__builtins__': builtins}
    _repl['buf'] = []; _repl['cur'] = None

def repl_cancel():
    _repl['buf'] = []; _repl['cur'] = None

def _snap(g):
    s = {}
    for k, v in g.items():
        if k == '__builtins__' or isinstance(v, (types.ModuleType, types.FunctionType, type)): s[k] = v
        else:
            try: s[k] = copy.deepcopy(v)
            except Exception: s[k] = v
    return s

def repl_push(line, seed, limit, cwd):
    res = {'out': '', 'err': '', 'need': False, 'more': False, 'exc': '', 'exit': False, 'src': '', 'code': 0, 'msg': ''}
    cur = _repl['cur']
    if cur is None:
        buf = _repl['buf']
        if not line.strip(): line = ''
        if not buf and not line: return json.dumps(res)
        buf.append(line); src = '\n'.join(buf); res['src'] = src
        try:
            code = codeop.compile_command(src, '<stdin>', 'single')
        except (SyntaxError, OverflowError, ValueError) as e:
            buf.clear(); e.__traceback__ = None; res['err'] = _fmt(e); res['exc'] = type(e).__name__; res['msg'] = str(e); res['code'] = 1
            return json.dumps(res)
        if code is None:
            res['more'] = True
            return json.dumps(res)
        buf.clear()
        cur = _repl['cur'] = {'code': code, 'src': src, 'inputs': [], 'printed': 0, 'seed': seed,
                              'snap': _snap(_repl['g']) if 'input' in src else None}
    else:
        cur['inputs'].append(line)
    g = _repl['g']; res['src'] = cur['src']
    if cur['snap'] is not None and cur['inputs']:
        g.clear(); g.update(_snap(cur['snap']))
    with _Run(cur['inputs'], False, limit) as R:
        try: os.chdir(cwd)
        except Exception: pass
        sys.argv = ['']; sys.path.insert(0, '')
        random.seed(cur['seed'])
        _go(R, cur['code'], g, res)
        out = R.out.getvalue()
    res['out'] = out[cur['printed']:]
    if res['need']: cur['printed'] = len(out)
    else: _repl['cur'] = None
    return json.dumps(res)

def quiet(src, cwd):
    """悄悄在交互环境里运行一段准备用的代码"""
    with _Run([], True, 5) as R:
        try: os.chdir(cwd)
        except Exception: pass
        try: exec(compile(src, ME + 'setup', 'exec'), _repl['g'])
        except BaseException as e: return type(e).__name__ + ': ' + str(e)
    return ''

def peek(expr, where, cwd):
    g = _repl['g'] if where == 'repl' else _last['g']
    if g is None: return json.dumps({'ok': False})
    with _Run([], True, 3) as R:
        try: os.chdir(cwd)
        except Exception: pass
        try:
            v = eval(compile(expr, ME + 'peek', 'eval'), dict(g))
            return json.dumps({'ok': True, 'v': v, 't': type(v).__name__, 'out': R.out.getvalue()}, default=repr)
        except BaseException as e:
            return json.dumps({'ok': False, 'exc': type(e).__name__})
`;

const pyEsc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const PY_ROOTS=[HOME,'/tmp'];
const PY_VER='3.12.7';
const PY={api:null,m:null,ready:false,limit:4,
  attach(api){this.api=api;api.globals.set('_tc_src',PY_HELPER);
    api.runPython("import sys,types\n_m=types.ModuleType('_tc')\nexec(compile(_tc_src,'<tc>','exec'),_m.__dict__)\nsys.modules['_tc']=_m\ndel _m,_tc_src");
    this.m=api.pyimport('_tc');for(const r of PY_ROOTS)api.FS.mkdirTree(r);this.ready=true;},
  /* 终端里的文件 -> Python 看得到 */
  toPy(sh){const FS=this.api.FS;
    const rm=p=>{for(const n of FS.readdir(p)){if(n==='.'||n==='..')continue;const q=p+'/'+n;if(FS.isDir(FS.lstat(q).mode)){rm(q);FS.rmdir(q);}else FS.unlink(q);}};
    const wr=(node,p)=>{for(const k of Object.keys(node.c)){const c=node.c[k],q=p+'/'+k;if(c.t==='d'){FS.mkdir(q);wr(c,q);}else FS.writeFile(q,c.s);}};
    for(const root of PY_ROOTS){rm(root);const n=get(sh.fs,root);if(n&&n.t==='d')wr(n,root);}
    let cwd=sh.cwd;if(!FS.analyzePath(cwd).exists)FS.mkdirTree(cwd);return cwd;},
  /* Python 写出来的文件 -> 终端里也看得到 */
  fromPy(sh){const FS=this.api.FS;
    const walk=(p,node)=>{const names=FS.readdir(p).filter(n=>n!=='.'&&n!=='..'&&n!=='__pycache__');
      for(const k of Object.keys(node.c))if(!names.includes(k))delete node.c[k];
      for(const n of names){const q=p+'/'+n,o=own(node.c,n)?node.c[n]:null;
        if(FS.isDir(FS.lstat(q).mode)){if(!o||o.t!=='d')node.c[n]=D();walk(q,node.c[n]);}
        else{let s='';try{s=FS.readFile(q,{encoding:'utf8'});}catch(e){}
          if(o&&o.t==='f'){if(o.s!==s){o.s=s;delete o.tar;}}else node.c[n]=F(s);}}};
    for(const root of PY_ROOTS){const n=get(sh.fs,root);if(n&&n.t==='d')walk(root,n);}},
  seed(){return Math.floor(Math.random()*2147483647);},
  run(sh,o){const cwd=this.toPy(sh);
    const res=JSON.parse(this.m.run_src(o.src,o.path,JSON.stringify(o.argv),JSON.stringify(o.inputs||[]),!!o.eof,o.seed,this.limit,cwd));
    if(!res.need&&!o.dry)this.fromPy(sh);return res;},
  replOpen(sh){this.m.repl_open();if(sh&&sh.setup)this.quiet(sh,sh.setup);},
  push(sh,line,seed){const cwd=this.toPy(sh);const res=JSON.parse(this.m.repl_push(line,seed,this.limit,cwd));
    if(!res.need&&!res.more)this.fromPy(sh);return res;},
  quiet(sh,src){const cwd=this.toPy(sh);const e=this.m.quiet(src,cwd);this.fromPy(sh);return e;},
  /* 看一眼某个表达式现在的值；看不了就是 undefined */
  peek(sh,expr,where){if(!this.ready)return undefined;const cwd=this.toPy(sh);
    let res;try{res=JSON.parse(this.m.peek(expr,where||'repl',cwd));}catch(e){return undefined;}
    return res.ok?res.v:undefined;},
  /* 算这个表达式时会不会出错：出错返回错误种类的名字，不出错返回 '' */
  exc(sh,expr,where){if(!this.ready)return 'NotReady';const cwd=this.toPy(sh);
    try{const res=JSON.parse(this.m.peek(expr,where||'repl',cwd));return res.ok?'':(res.exc||'Error');}catch(e){return 'Error';}},
  typeOf(sh,expr,where){if(!this.ready)return '';const cwd=this.toPy(sh);
    try{const res=JSON.parse(this.m.peek(expr,where||'repl',cwd));return res.ok?res.t:'';}catch(e){return '';}},
  /* 悄悄把一个文件跑一遍（不动终端里的文件），拿输出来判题 */
  dry(sh,abs,inputs){const src=rd(sh,abs);if(src===null||!this.ready)return {out:'',exc:'NoFile',code:1,err:''};
    return this.run(sh,{src,path:abs,argv:[abs],inputs:inputs||[],eof:true,seed:1,dry:true});},
};

const pyBanner=()=>`Python ${PY_VER} (main, May 15 2025, 18:47:24) [GCC 13.2.0] on linux\nType "help", "copyright", "credits" or "license" for more information.\n`;
function pyTail(sh,out){/* 最后没换行的那一截当成输入提示留在光标前面 */const i=out.lastIndexOf('\n');return {body:out.slice(0,i+1),tail:out.slice(i+1)};}
function pyFile(sh,o,stdin,tty){const piped=stdin!=='';
  const seed=PY.seed(),inputs=piped?lines(stdin):[];
  const res=PY.run(sh,{src:o.src,path:o.path,argv:o.argv,inputs,eof:piped||!tty,seed});
  if(res.need){const t=pyTail(sh,res.out);
    sh.pyNew={kind:'run',src:o.src,path:o.path,argv:o.argv,inputs:[],printed:res.out.length,seed,acc:res.out,partial:t.tail,wait:true,cmd:o.cmd};
    return {out:t.body,err:'',code:0};}
  sh.pyLast={mode:o.mode||'file',path:o.path,argv:o.argv,src:o.src,out:res.out,exc:res.exc,msg:res.msg,ok:res.code===0&&!res.exc,done:true,inputs,code:res.code};
  return {out:res.out,err:res.err,code:res.code};}
function pyCmd(sh,a,stdin,tty){
  if(a[0]==='--version'||a[0]==='-V')return OK(`Python ${PY_VER}\n`);
  if(a[0]==='--help'||a[0]==='-h')return OK('用法：python3 [文件.py]\n不带文件名：进入交互模式（>>>），敲一句运行一句，exit() 退出\n带文件名：运行这个文件里的程序\n-c "代码"：直接运行引号里的这句代码\n');
  if(!PY.ready){sh.needPy=true;return OK();}
  if(!a.length){if(stdin!=='')return pyFile(sh,{src:stdin,path:'<stdin>',argv:[''],mode:'c'},'',false);
    if(!tty)return E('python3: 交互模式不能接在管道或 > 的前面');
    sh.pyOpen=true;return OK(pyBanner());}
  if(a[0]==='-c'){if(a.length<2)return E('Argument expected for the -c option\nusage: python3 [option] ... [-c cmd | -m mod | file | -] [arg] ...',2);
    return pyFile(sh,{src:a[1]+'\n',path:'<string>',argv:['-c',...a.slice(2)],mode:'c'},stdin,tty);}
  if(a[0]==='-m')return E(`/usr/bin/python3: No module named ${a[1]||''}\n（这个练习终端里不支持 -m 这种用法。）`);
  if(a[0][0]==='-'&&a[0]!=='-')return E(`Unknown option: ${a[0]}\nusage: python3 [option] ... [-c cmd | -m mod | file | -] [arg] ...\nTry \`python -h' for more information.`,2);
  const abs=norm(sh.cwd,a[0]),n=get(sh.fs,abs);
  if(!n)return E(`python3: can't open file '${abs}': [Errno 2] No such file or directory`,2);
  if(n.t==='d')return E(`/usr/bin/python3: can't find '__main__' module in '${abs}'`,1);
  if(!can(sh,n,4))return E(`python3: can't open file '${abs}': [Errno 13] Permission denied`,2);
  return pyFile(sh,{src:n.s,path:abs,argv:[a[0],...a.slice(1)],cmd:a[0]},stdin,tty);}
CMDS.python3=pyCmd;CMDS.python=pyCmd;
const PIPS=[['pip','24.0'],['setuptools','69.5.1'],['wheel','0.43.0']];
CMDS.pip=CMDS.pip3=(sh,a)=>{
  if(!a.length||a[0]==='--help'||a[0]==='help')return OK('\nUsage:\n  pip <command> [options]\n\nCommands:\n  install                     Install packages.\n  uninstall                   Uninstall packages.\n  list                        List installed packages.\n  show                        Show information about installed packages.\n\n');
  if(a[0]==='--version'||a[0]==='-V')return OK(`pip 24.0 from /usr/lib/python3/dist-packages/pip (python 3.12)\n`);
  if(a[0]==='list')return OK('Package    Version\n---------- -------\n'+PIPS.map(p=>p[0].padEnd(10)+' '+p[1]).join('\n')+'\n');
  if(a[0]==='install'){const pk=a.slice(1).filter(x=>x[0]!=='-');if(!pk.length)return E('ERROR: You must give at least one requirement to install (see "pip help install")');
    return E(`ERROR: Could not find a version that satisfies the requirement ${pk[0]} (from versions: none)\nERROR: No matching distribution found for ${pk[0]}\n（这个练习软件是断网也能用的，所以连不上网上的软件仓库，装不了新的包。在真的电脑或 Termux 上，这条命令会把 ${pk[0]} 下载并装好。）`);}
  if(a[0]==='show'){const p=PIPS.find(x=>x[0]===a[1]);return p?OK(`Name: ${p[0]}\nVersion: ${p[1]}\nLocation: /usr/lib/python3/dist-packages\n`):E(`WARNING: Package(s) not found: ${a[1]||''}`);}
  if(a[0]==='uninstall')return E(`WARNING: Skipping ${a[1]||''} as it is not installed.`);
  return E(`ERROR: unknown command "${a[0]}"`);};
MAN.python3='运行 Python。不带文件名进入交互模式，带文件名就运行那个文件';MAN.python=MAN.python3;MAN.pip='给 Python 装别人写好的包（这个练习软件里装不了，只能看）';MAN.pip3=MAN.pip;
KNOWN.push('python3','python','pip','pip3');
for(const k of ['python3','python','pip','pip3'])NEUTRAL.add(k);

const pyR=(sh,line)=>({line,out:'',err:'',code:0,segs:[],cwdBefore:sh.cwd,cwdAfter:sh.cwd,clear:false,notFound:null,syntax:false,blank:false,edit:null});
/* 所有敲进来的一行都从这里进：平时交给终端，进了 Python 就交给 Python */
Shell.prototype.feed=function(line){
  if(this.py)return pyFeed(this,line);
  this.needPy=false;this.pyLast=null;this.pyOpen=false;this.pyNew=null;
  const r=this.run(line);
  if(this.needPy){r.needPy=true;return r;}
  if(this.pyOpen){this.py={kind:'repl',more:false,wait:false,partial:'',acc:'',indent:''};PY.replOpen(this);r.py={mode:'open'};}
  else if(this.pyNew){this.py=this.pyNew;r.pending=true;}
  else if(this.pyLast)r.py=this.pyLast;
  this.pyNew=null;this.pyLast=null;return r;};
function pyFeed(sh,line){const st=sh.py,r=pyR(sh,line);
  if(st.kind==='run'){st.inputs.push(line);
    const res=PY.run(sh,{src:st.src,path:st.path,argv:st.argv,inputs:st.inputs,seed:st.seed});
    const fresh=res.out.slice(st.printed);
    if(res.need){const t=pyTail(sh,fresh);st.printed=res.out.length;st.partial=t.tail;r.out=t.body;r.pending=true;return r;}
    sh.py=null;r.out=fresh;r.err=res.err;r.code=res.code;r.cwdAfter=sh.cwd;
    r.py={mode:'file',path:st.path,argv:st.argv,src:st.src,out:res.out,exc:res.exc,msg:res.msg,ok:res.code===0&&!res.exc,done:true,inputs:st.inputs,code:res.code};return r;}
  /* 交互模式 */
  const t=line.trim();
  if(!st.wait&&!st.more){
    if(!t){r.blank=true;return r;}
    sh.hist.push(line);
    if(t==='exit()'||t==='quit()'){sh.py=null;r.py={mode:'repl',exit:true,src:t,out:'',exc:'',ok:true,done:true};return r;}
    if(t==='exit'||t==='quit'){r.out=`Use ${t}() or Ctrl-D (i.e. EOF) to exit\n`;r.py={mode:'repl',src:t,out:r.out,exc:'',ok:true,done:true,hintExit:true};return r;}
  }else if(!st.wait)sh.hist.push(line);
  const first=!st.wait;
  const res=PY.push(sh,line,PY.seed());
  if(first&&!res.more)st.acc='';
  if(res.more){st.more=true;const ind=(line.match(/^[ \t]*/)||[''])[0];st.indent=ind+(/:\s*(#.*)?$/.test(line)?'    ':'');r.pending=true;return r;}
  st.more=false;st.indent='';
  if(res.need){const tl=pyTail(sh,res.out);st.wait=true;st.partial=tl.tail;st.acc+=res.out;r.out=tl.body;r.pending=true;return r;}
  st.wait=false;st.partial='';st.acc+=res.out;r.out=res.out;r.err=res.err;r.code=res.code;
  r.py={mode:'repl',src:res.src,out:st.acc,exc:res.exc,msg:res.msg,ok:!res.exc,done:true};
  if(res.exit){sh.py=null;r.py.exit=true;r.err='';}
  return r;}
/* 相当于按 Ctrl+C：丢掉没敲完的那几行，或者停掉正在等输入的程序 */
Shell.prototype.pyCancel=function(){const st=this.py;if(!st)return null;const r=pyR(this,'^C');
  if(st.kind==='run'){this.py=null;r.err='Traceback (most recent call last):\n  File "'+st.path+'", in <module>\nKeyboardInterrupt\n';r.code=130;r.pending=true;return r;}
  PY.m.repl_cancel();st.more=false;st.wait=false;st.partial='';st.indent='';r.err='KeyboardInterrupt\n';r.pending=true;return r;};
/* 进到某一步时把 Python 摆成这一步需要的样子。返回 'opened' / 'closed' / '' */
Shell.prototype.stage=function(L,fresh){this.setup=L&&L.py==='repl'?(L.setup||''):'';
  if(!L||L.py!=='repl'){if(this.py){if(PY.ready)PY.m.repl_cancel();this.py=null;return 'closed';}return '';}
  if(!PY.ready)return '';
  if(this.py&&this.py.kind==='repl'&&!fresh){PY.m.repl_cancel();Object.assign(this.py,{more:false,wait:false,partial:'',indent:''});if(this.setup)PY.quiet(this,this.setup);return '';}
  this.py={kind:'repl',more:false,wait:false,partial:'',acc:'',indent:''};PY.replOpen(this);return 'opened';};
Shell.prototype.ps=function(){const st=this.py;if(!st)return null;if(st.wait)return st.partial||'';return st.more?'...':'>>>';};

/* ---- 判题时用的小工具 ---- */
const rp=r=>r.py&&r.py.mode==='repl'&&r.py.ok&&r.py.done&&!r.py.exit&&!r.py.hintExit?r.py:null;
const fp=(r,name)=>r.py&&r.py.mode==='file'&&r.py.ok&&(!name||basename(r.py.path)===name)?r.py:null;
const pv=(sh,expr)=>PY.peek(sh,expr,'repl');
const fv=(sh,expr)=>PY.peek(sh,expr,'file');
const outIs=(p,s)=>p.out.trim()===s;
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const noStr=s=>s.replace(/("""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')/g,'""').replace(/#.*/g,'');

/* ---- Python 的纠错 ---- */
function pyWhy(p,inFile){const m=p.msg||'',c=s=>`<code>${pyEsc(s)}</code>`;let g;
  switch(p.exc){
    case 'NameError':g=m.match(/name '(.+?)' is not defined/);
      return `<code>NameError</code> 是“名字错误”：Python 不认识 ${g?c(g[1]):'这个名字'}。常见的原因有三个：名字打错了（大小写也算）；还没给它赋过值就拿来用；本来想写一段文字，却忘了加引号，Python 就把它当成变量名去找了。`;
    case 'SyntaxError':
      if(/invalid character/.test(m)){g=m.match(/invalid character '(.+?)'/);return `<code>SyntaxError: invalid character</code>：代码里混进了 Python 不认的字符${g?' '+c(g[1]):''}，多半是中文输入法下打出来的括号、引号、冒号或逗号。引号里面的文字可以是中文，但<b>引号本身和括号、冒号必须是英文的</b>。切回英文输入法重打那个符号。`;}
      if(/was never closed/.test(m)){g=m.match(/'(.)' was never closed/);return `<code>SyntaxError</code>：${g?c(g[1]):'括号'} 开了头却没有关上。括号、方括号、花括号都要成对。`;}
      if(/unterminated string/.test(m))return '<code>SyntaxError: unterminated string literal</code>：字符串的引号没关上。文字前面有一个引号，后面也要有一个一样的引号。';
      if(/expected ':'/.test(m))return '<code>SyntaxError: expected \':\'</code>：这一行的末尾少了一个英文冒号。<code>if</code>、<code>else</code>、<code>for</code>、<code>while</code>、<code>def</code>、<code>class</code> 这些行，最后都要有一个 <code>:</code>。';
      if(/Missing parentheses/.test(m))return '<code>print</code> 后面要跟一对括号，要说的东西放在括号里：<code>print("...")</code>。';
      if(/unmatched/.test(m))return '<code>SyntaxError: unmatched</code>：多了一个右括号，前面没有和它配对的左括号。';
      if(/cannot assign|Maybe you meant '=='/.test(m))return '<code>SyntaxError</code>：这里把“赋值”和“比较”弄混了。<code>=</code> 是把右边的值存进左边的名字；判断两边是否相等要用两个等号 <code>==</code>。';
      if(/f-string/.test(m))return '<code>SyntaxError</code>：f-string 里的花括号 <code>{ }</code> 没写对。每个 <code>{</code> 都要有对应的 <code>}</code>，里面放变量名或算式。';
      return '<code>SyntaxError: invalid syntax</code> 是“语法错误”：这句话不符合 Python 的写法，它读不懂。报错里 <code>^</code> 指的位置是它读不下去的地方，问题一般就在那里或者它前面一点：少了括号、引号、逗号、冒号，或者单词拼错了。';
    case 'IndentationError':case 'TabError':
      if(/expected an indented block/.test(m))return '<code>IndentationError: expected an indented block</code>：带冒号的那一行下面，必须有至少一行<b>缩进</b>的代码（前面空 4 格），表示“这些是属于它的”。';
      if(/unexpected indent/.test(m))return '<code>IndentationError: unexpected indent</code>：这一行前面多了空格。不属于 <code>if</code>、<code>for</code> 这些结构里面的代码，要顶格写，前面一个空格都不能有。';
      return '<code>IndentationError</code> 是“缩进错误”：同一层的代码，前面的空格数要一模一样。统一用 4 个空格。';
    case 'TypeError':
      if(/can only concatenate str/.test(m))return '<code>TypeError</code> 是“类型错误”：文字（字符串）只能和文字相加。想把数字接到文字后面，先用 <code>str(数字)</code> 把它变成文字，或者改用 f-string。';
      if(/unsupported operand/.test(m))return '<code>TypeError</code>：这两种类型的东西不能这样运算，最常见的是拿数字去加文字。<code>input()</code> 拿到的永远是文字，要算数得先用 <code>int()</code> 转一下。';
      if(/missing \d+ required positional argument/.test(m))return '<code>TypeError</code>：调用函数时给的参数少了。定义里写了几个参数，调用时就要给几个。';
      if(/takes \d+ positional arguments? but/.test(m))return '<code>TypeError</code>：调用时给的参数个数和定义的对不上。如果是类里的方法，检查定义时第一个参数是不是写了 <code>self</code>。';
      if(/not callable/.test(m))return '<code>TypeError: ... is not callable</code>：你在一个不是函数的东西后面加了括号。检查是不是把某个变量起了和函数一样的名字，或者少了一个运算符。';
      if(/not subscriptable/.test(m))return '<code>TypeError: ... is not subscriptable</code>：这个东西不能用方括号取里面的内容。只有字符串、列表、元组、字典这些才行。';
      if(/not supported between/.test(m))return '<code>TypeError</code>：这两种类型的东西没法比大小，比如数字和文字。先把它们转成同一种类型。';
      return '<code>TypeError</code> 是“类型错误”：这个操作用在了不合适的类型上。用 <code>type(...)</code> 可以看一个东西是什么类型。';
    case 'ValueError':
      if(/invalid literal for int/.test(m))return '<code>ValueError</code> 是“值错误”：<code>int()</code> 只能转换看起来像整数的文字，比如 <code>"12"</code>；里面有字母、小数点、空着都不行。';
      return '<code>ValueError</code> 是“值错误”：类型是对的，但这个值本身不合适。';
    case 'ZeroDivisionError':return '<code>ZeroDivisionError</code>：除数不能是 0。';
    case 'IndexError':return '<code>IndexError</code> 是“下标错误”：下标超出范围了。下标从 0 开始数，所以有 3 个东西的列表，下标只有 0、1、2。';
    case 'KeyError':return '<code>KeyError</code> 是“键错误”：字典里没有这个键。检查拼写和引号；不确定有没有的时候，用 <code>.get(键)</code> 取就不会报错。';
    case 'AttributeError':g=m.match(/'(\w+)' object has no attribute '(\w+)'/);
      return `<code>AttributeError</code> 是“属性错误”：${g?c(g[1])+' 类型的东西没有 '+c(g[2])+' 这个功能':'这个东西没有点号后面的那个功能'}。检查点号后面的名字有没有拼错，或者这个变量是不是你以为的那种类型。`;
    case 'ModuleNotFoundError':case 'ImportError':return '<code>ModuleNotFoundError</code>：没有叫这个名字的模块。检查拼写；如果是自己写的模块，文件要和运行的程序放在同一个目录里，而且 <code>import</code> 后面不带 <code>.py</code>。';
    case 'FileNotFoundError':return '<code>FileNotFoundError</code>：要打开的文件不存在。Python 是从你现在所在的目录找的，检查文件名和所在目录。';
    case 'UnboundLocalError':return '<code>UnboundLocalError</code>：函数里用到了一个还没赋值的局部变量。函数里只要给某个名字赋过值，它在这个函数里就是局部的。';
    case 'RecursionError':return '<code>RecursionError</code>：函数自己调自己，一直停不下来。';
    case 'EOFError':return '<code>EOFError</code>：程序里的 <code>input()</code> 在等人输入，但已经没有内容可读了。';
    case 'KeyboardInterrupt':return '程序一直在跑、停不下来，被中断了。检查循环的条件：<code>while</code> 后面的条件得有变成假的时候，或者循环里要有 <code>break</code>。';
    case 'TooMuch':return '输出太多，被停下了。多半是循环停不下来。';
    case 'AssertionError':return '<code>AssertionError</code>：<code>assert</code> 后面的条件不成立。';
    default:return `程序出错了，最后一行 <code>${pyEsc(p.exc)}</code> 是错误的种类，冒号后面是具体原因。${inFile?'上面的 <code>line 几</code> 告诉你错在文件的第几行。':''}`;}
}
function pyDiag(r,L,sh){const p=r.py,T=(msg,count,simple)=>({msg,simple:!!simple,count:count!==false,custom:false});
  const cw=()=>{const w=L.wrong?L.wrong(r,sh):null;if(!w)return null;return w[0]==='+'?{msg:w.slice(1),simple:true,count:false,custom:true}:{msg:w,simple:false,count:true,custom:true};};
  if(!p)return null;
  if(p.mode==='open')return cw()||(L.py==='repl'?T('进到 Python 了。现在可以做这一步了。',false):T('你进了 Python 的交互模式（<code>&gt;&gt;&gt;</code>）。这一步要在外面的终端里做：先敲 <code>exit()</code> 退出来。',false));
  if(p.exit)return cw()||(L.py==='repl'?T('你退出了 Python，回到终端了。这一步要在 Python 里做：敲 <code>python3</code> 再进去。',false):T('退出 Python 了，回到了终端。',false));
  if(p.hintExit)return T('退出要带上一对括号：<code>exit()</code>。',false,true);
  if(p.exc){const w=cw();if(w)return w;
    const where=p.mode==='file'?'程序运行到一半出错停下了。':'';return T(where+pyWhy(p,p.mode==='file'),true);}
  const w=cw();if(w)return w;
  if(p.mode==='file'&&L.py==='repl')return T('文件运行成功了。不过这一步是在 Python 的交互模式里做的：敲 <code>python3</code> 进去。');
  if(p.mode==='file'&&L.file&&basename(p.path)!==L.file)return T(`你运行的是 <code>${pyEsc(basename(p.path))}</code>，这一步要运行的是 <code>${pyEsc(L.file)}</code>。`);
  if(p.mode==='file')return T('程序跑完了，没有报错。不过结果和这一步要的还对不上，对照上面的目标，再检查一下代码。');
  return T('这句运行了，没有报错。不过和这一步要做的还对不上，再看一眼上面的目标。');}
const _diag0=diagnose;
diagnose=function(r,L,sh){
  if(r.py){const d=pyDiag(r,L,sh);if(d)return d;}
  if(L.course==='Python'){
    if(r.edited){const w=L.wrong?L.wrong(r,sh):null;if(w)return w[0]==='+'?{msg:w.slice(1),simple:true,count:false,custom:true}:{msg:w,simple:false,count:true,custom:true};
      const f=r.segs[0]&&r.segs[0].args[0]||'';return {msg:r.saved?`存好了。现在运行它看看：<code>python3 ${pyEsc(f)}</code>`:'你没有保存就退出了，文件没变。重新打开，改完先点“^O 保存”再退出。',simple:true,count:false};}
    if(r.notFound&&/^(print|input|len|type|int|str|float|import|from|def|for|while|if|class)\b|^[A-Za-z_]\w*\s*=[^=]|^\d+\s*[-+*\/%]/.test(r.line.trim()))
      return {msg:L.py==='repl'?'这是一句 Python，但你现在在外面的终端里（看提示符，是 <code>$</code> 结尾）。先敲 <code>python3</code> 进到 <code>&gt;&gt;&gt;</code> 再说这句。':'这是一句 Python，终端听不懂。Python 的代码要写进 <code>.py</code> 文件里，再用 <code>python3 文件名</code> 运行。',simple:true,count:true};
    if(/[^\x00-\x7f]/.test(r.line)&&!r.syntax&&!r.notFound&&r.code===0){const d=_diag0({...r,line:r.line.replace(/[^\x00-\x7f]/g,'x')},L,sh);return d;}
  }
  return _diag0(r,L,sh);};
TR.push(
  [/Traceback \(most recent call last\):/,'出错经过（越往下越接近出错的地方）：'],
  [/^\s*File "(.+)", line (\d+), in (.+)$/,'在 $1 的第 $2 行'],[/^\s*File "(.+)", line (\d+)$/,'在 $1 的第 $2 行'],
  [/NameError: name '(.+)' is not defined(\. Did you mean: '(.+)'\?)?/,'名字错误：$1 这个名字还没有定义'],
  [/SyntaxError: invalid character '(.+)' \(U\+\w+\)/,'语法错误：出现了不能用的字符 $1'],
  [/SyntaxError: '(.)' was never closed/,'语法错误：$1 没有关上'],[/SyntaxError: unterminated string literal.*/,'语法错误：字符串的引号没有关上'],
  [/SyntaxError: expected ':'/,'语法错误：这里少了一个冒号'],[/SyntaxError: unmatched '(.)'/,'语法错误：多了一个 $1'],
  [/SyntaxError: Missing parentheses in call to 'print'.*/,'语法错误：print 后面少了括号'],
  [/SyntaxError: invalid syntax\. Maybe you meant '==' or ':=' instead of '='\?/,'语法错误：这里是不是该用 == 而不是 ='],
  [/SyntaxError: cannot assign to .*/,'语法错误：等号左边不是一个能存东西的名字'],
  [/SyntaxError: invalid syntax.*/,'语法错误：这句话不符合 Python 的写法'],[/SyntaxError: (.+)/,'语法错误：$1'],
  [/IndentationError: expected an indented block.*/,'缩进错误：这里下面该有一段缩进的代码'],[/IndentationError: unexpected indent/,'缩进错误：这一行不该缩进'],
  [/IndentationError: unindent does not match any outer indentation level/,'缩进错误：缩进的空格数和前面对不上'],[/TabError: .*/,'缩进错误：Tab 和空格混着用了'],
  [/TypeError: can only concatenate str \(not "(\w+)"\) to str/,'类型错误：字符串只能和字符串相加，不能加 $1'],
  [/TypeError: unsupported operand type\(s\) for (\S+): '(\w+)' and '(\w+)'/,'类型错误：$2 和 $3 之间不能做 $1 运算'],
  [/TypeError: (\S+)\(\) missing (\d+) required positional arguments?: (.+)/,'类型错误：调用 $1() 时少给了 $2 个参数：$3'],
  [/TypeError: (\S+)\(\) takes (\d+) positional arguments? but (\d+) (?:was|were) given/,'类型错误：$1() 只收 $2 个参数，却给了 $3 个'],
  [/TypeError: '(\w+)' object is not callable/,'类型错误：$1 类型的东西不能当函数调用'],[/TypeError: '(\w+)' object is not subscriptable/,'类型错误：$1 类型的东西不能用方括号取值'],
  [/TypeError: '(\w+)' object is not iterable/,'类型错误：$1 类型的东西不能拿来循环'],
  [/TypeError: '(\S+)' not supported between instances of '(\w+)' and '(\w+)'/,'类型错误：$2 和 $3 之间不能用 $1 比较'],
  [/ValueError: invalid literal for int\(\) with base 10: (.+)/,'值错误：$1 没法转成整数'],[/ValueError: could not convert string to float: (.+)/,'值错误：$1 没法转成小数'],
  [/ValueError: (.+) is not in list/,'值错误：列表里没有 $1'],
  [/ZeroDivisionError: .*/,'除零错误：除数不能是 0'],[/IndexError: (\w+) index out of range/,'下标错误：下标超出了范围'],[/IndexError: pop from empty list/,'下标错误：列表已经空了，没东西可取'],
  [/KeyError: (.+)/,'键错误：字典里没有 $1 这个键'],[/AttributeError: '(\w+)' object has no attribute '(\w+)'.*/,'属性错误：$1 类型的东西没有 $2 这个功能'],
  [/AttributeError: module '(\w+)' has no attribute '(\w+)'.*/,'属性错误：$1 模块里没有 $2'],
  [/ModuleNotFoundError: No module named '(.+)'/,'找不到模块：没有叫 $1 的模块'],[/ImportError: cannot import name '(.+)' from '(.+?)'.*/,'导入错误：$2 里没有 $1'],
  [/FileNotFoundError: \[Errno 2\] No such file or directory: (.+)/,'找不到文件：$1 不存在'],
  [/UnboundLocalError: .*'(.+)'.*/,'局部变量错误：$1 还没赋值就被用了'],[/RecursionError: .*/,'递归错误：函数自己调自己的层数太多了'],
  [/EOFError: EOF when reading a line/,'输入结束错误：input() 没读到内容'],[/^KeyboardInterrupt$/,'被中断了（相当于按了 Ctrl+C）'],
  [/python3: can't open file '(.+)': \[Errno 2\] No such file or directory/,'python3：打不开文件 $1：没有这个文件'],
  [/Use (\w+)\(\) or Ctrl-D \(i\.e\. EOF\) to exit/,'要退出请敲 $1() 或按 Ctrl-D'],
  [/ERROR: Could not find a version that satisfies the requirement (\S+).*/,'错误：找不到能装的 $1'],[/ERROR: No matching distribution found for (\S+)/,'错误：没有找到 $1 这个包'],
  [/(\w+Error): (.+)/,'$1：$2']);
