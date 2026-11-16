# 界面这边为 Python 做的改动。由 python.py 调用，用 rep(旧, 新) 改 index.html

# ---- 提示符：进了 Python 就是 >>> ----
rep("function prompt(){return `you@xiaowo:${showPath(sh.cwd)}$`;}",
    "function prompt(){const p=sh.ps();return p===null?`you@xiaowo:${showPath(sh.cwd)}$`:p;}")

# ---- 课程分成 Linux 和 Python 两门，各记各的进度 ----
rep("const FREE=LESSONS.length;",
    """const FREE=LESSONS.length;
const NL=(()=>{const k=LESSONS.findIndex(l=>l.course==='Python');return k<0?LESSONS.length:k;})();
const cOf=i=>i>=NL?1:0,cRange=c=>c?[NL,LESSONS.length]:[0,NL],doneAt=i=>i<NL?i<S.max:i<S.pmax;
const VER='__VER__';""")
rep("const S={i:0,max:0,","const S={i:0,max:0,pmax:0,")

# ---- 启动引擎 ----
rep("/* ---------- nano 编辑器 ---------- */", r"""/* ---------- Python 引擎 ---------- */
let pyBooting=null;
function pyBase(){return location.protocol==='file:'?'https://app.local/pyodide/':new URL('pyodide/',location.href).href;}
function pyBoot(){if(PY.ready)return Promise.resolve(true);if(pyBooting)return pyBooting;
  const el=print('正在启动 Python，第一次要等几秒……','sys',true);
  pyBooting=(async()=>{try{const base=pyBase();
      if(!window.loadPyodide)await new Promise((ok,no)=>{const s=document.createElement('script');s.src=base+'pyodide.js';s.onload=ok;
        s.onerror=()=>{s.remove();no(new Error('引擎文件读不到（'+base+'pyodide.js）'));};document.head.appendChild(s);});
      const api=await window.loadPyodide({indexURL:base});PY.attach(api);el.textContent='Python 启动好了。';return true;
    }catch(e){el.className='err';el.textContent='Python 没能启动：'+(e&&e.message||e)+'。'+(window.NativeBridge?'把这一行截图留着，方便查原因。':'网页版里 Python 不一定能用，装到手机上的软件里是带着引擎的。');return false;}
    finally{pyBooting=null;}})();
  return pyBooting;}
const KEYS_SH=$('keys').innerHTML;
const KEYS_PY='<button type="button" data-act="tab">TAB</button><button type="button" data-act="up">↑</button><button type="button" data-ins="(">(</button><button type="button" data-ins=")">)</button><button type="button" data-ins="[">[</button><button type="button" data-ins="]">]</button><button type="button" data-act="run" class="run">回车</button><button type="button" data-ins="&quot;">&quot;</button><button type="button" data-ins="\'">\'</button><button type="button" data-ins=":">:</button><button type="button" data-ins="=">=</button><button type="button" data-ins="# ">#</button><button type="button" data-act="int">^C</button>';
function syncKeys(){const py=!!sh.py,k=$('keys');if(k.classList.contains('py')!==py){k.classList.toggle('py',py);k.innerHTML=py?KEYS_PY:KEYS_SH;}}
function afterLine(){$('ps1').textContent=prompt();syncKeys();if(sh.py&&sh.py.more&&!$('cmd').value){$('cmd').value=sh.py.indent;}}
function pyInt(){if(!sh.py)return;flushType();const line=$('cmd').value;$('cmd').value='';
  const cmdEl=print(`<span class="ps">${esc(prompt())}</span> ${esc(line)}^C`,'',true);const r=sh.pyCancel();
  S.hold=true;try{judge(r,cmdEl);}finally{S.hold=false;}afterLine();settle(cmdEl);focusCmd();}

/* ---------- nano 编辑器 ---------- */""")

# ---- 敲回车 ----
rep("""function submit(){const line=$('cmd').value;$('cmd').value='';S.hpos=-1;S.draft='';""",
    """function submit(){if(pyBooting)return;const line=$('cmd').value;$('cmd').value='';S.hpos=-1;S.draft='';""")
rep("""  const q=line.trim().match(/^[#＃]\\s*([\\s\\S]*)$/);
  try{if(q)askLine(line,q[1].trim());else judge(sh.run(line),cmdEl);}finally{S.hold=false;}
  settle($('out').contains(cmdEl)?cmdEl:($('out').firstElementChild||$('line')));}""",
    """  const q=sh.py&&sh.py.wait?null:line.trim().match(/^[#＃]\\s*([\\s\\S]*)$/);
  const done=()=>{afterLine();settle($('out').contains(cmdEl)?cmdEl:($('out').firstElementChild||$('line')));};
  if(!q&&!PY.ready&&/(^|[\\s;|&])python3?(\\s|$)/.test(line)){S.hold=false;
    pyBoot().then(ok=>{if(ok){S.hold=true;try{judge(sh.feed(line),cmdEl);}finally{S.hold=false;}}done();});return;}
  try{if(q)askLine(line,q[1].trim());else judge(sh.feed(line),cmdEl);}finally{S.hold=false;}
  done();}""")
rep("""    $('ps1').textContent=prompt();
    if(r.blank)return;""",
    """    $('ps1').textContent=prompt();
    if(r.needPy){pyBoot().then(ok=>{if(ok)print('Python 刚启动好，把刚才那条命令再敲一遍。','sys');});return;}
    if(r.blank||r.pending)return;""")

# ---- 进到某一步 ----
rep("S.i=i;S.max=Math.max(S.max,i);S.fails=0;", "S.i=i;if(i<=NL)S.max=Math.max(S.max,i);if(i>=NL)S.pmax=Math.max(S.pmax,i);S.fails=0;")
rep("store.set('prog',{i:S.i,max:S.max});", "store.set('prog',{i:S.i,max:S.max,pmax:S.pmax});")
rep("""  if(i>=FREE){renderHead();const c=lessonCard();toCard(anchor||c);return;}
  const L=LESSONS[i];const before=sh.cwd;if(L.pre)L.pre(sh);sh.fix();""",
    """  if(i>=FREE){sh.stage(null);renderHead();syncKeys();const c=lessonCard();toCard(anchor||c);return;}
  const L=LESSONS[i];
  if(L.course==='Python'&&!PY.ready){sh.stage(null);renderHead();syncKeys();
    pyBoot().then(ok=>{if(S.i!==i)return;if(ok)enter(i,quiet,anchor);else{const c=lessonCard();toCard(anchor||c);}});return;}
  const before=sh.cwd;if(L.pre)L.pre(sh);sh.fix();const pm=sh.stage(L);syncKeys();""")
rep("""  if(!quiet&&before!==sh.cwd)print(`（已经把你送到 ${esc(showPath(sh.cwd))}）`,'sys');""",
    """  if(!quiet&&before!==sh.cwd)print(`（已经把你送到 ${esc(showPath(sh.cwd))}）`,'sys');
  if(pm==='opened')print('（已经帮你进到 Python 里了，看到 >>> 就可以直接写 Python。）','sys');
  if(pm==='closed')print('（已经帮你退出 Python，回到终端了。）','sys');
  $('ps1').textContent=prompt();""")
rep("function doReset(){if(S.i>=FREE||!S.snap)return;stopAI();sh.fs=clone(S.snap);sh.cwd=S.snapCwd;S.fails=0;const L=LESSONS[S.i];",
    "function doReset(){if(S.i>=FREE||!S.snap)return;stopAI();sh.fs=clone(S.snap);sh.cwd=S.snapCwd;S.fails=0;const L=LESSONS[S.i];sh.stage(L,true);syncKeys();")

# ---- 顶栏和课程卡片上的进度按各自那门课算 ----
rep("""function renderHead(){const n=LESSONS.length,free=S.i>=FREE;
  $('chap').textContent=free?'自由练习':LESSONS[S.i].ch;
  $('count').textContent=free?`[${n}/${n}]`:`[${S.i+1}/${n}]`;
  $('barfill').style.width=(free?100:Math.round(S.i/n*100))+'%';""",
    """function renderHead(){const free=S.i>=FREE,[a,b]=cRange(free?1:cOf(S.i)),n=b-a;
  $('chap').textContent=free?'自由练习':LESSONS[S.i].ch;
  $('count').textContent=free?`[${n}/${n}]`:`[${S.i-a+1}/${n}]`;
  $('barfill').style.width=(free?100:Math.round((S.i-a)/n*100))+'%';""")
rep("""print(`<span class="step">${S.i+1}/${LESSONS.length}  ${esc(L.ch)}</span>""",
    """print(`<span class="step">${cOf(S.i)?'Python':'Linux'} ${S.i-cRange(cOf(S.i))[0]+1}/${cRange(cOf(S.i))[1]-cRange(cOf(S.i))[0]}  ${esc(L.ch)}</span>""")
rep("print('<h2>全部学完了</h2><p>所有课程都走完了。现在终端归你，想敲什么敲什么，搞乱了也没关系。</p>",
    "print('<h2>全部学完了</h2><p>Linux 和 Python 两门课都走完了。现在终端归你，想敲什么敲什么，搞乱了也没关系。想写 Python 就敲 <code>python3</code>。</p>")

# ---- TAB：Python 里是缩进 ----
rep("function complete(){const el=$('cmd'),", "function complete(){if(sh.py){insert('    ');return;}const el=$('cmd'),")
rep("else if(b.dataset.act==='run'){submit();focusCmd();}", "else if(b.dataset.act==='int')pyInt();else if(b.dataset.act==='run'){submit();focusCmd();}")

# ---- 目录：两门课各自折叠 ----
rep("""  groups.forEach((g,gi)=>{const done=g.items.filter(i=>i<S.max).length,cur=g.items.includes(S.i);
    const d=document.createElement('details');d.className='chap';d.open=cur;""",
    """  const boxes=[0,1].map(c=>{const [a,b]=cRange(c);if(b<=a)return null;const box=document.createElement('details');box.className='course';box.open=cOf(Math.min(S.i,FREE-1))===c;
    let dn=0;for(let i=a;i<b;i++)if(doneAt(i))dn++;
    const sm=document.createElement('summary');sm.innerHTML=`<span class="cn">${c?'Python 课':'Linux 课'}</span><span class="cc">${dn}/${b-a}</span>`;box.appendChild(sm);t.appendChild(box);return box;});
  const seq=[0,0];
  groups.forEach(g=>{const done=g.items.filter(doneAt).length,cur=g.items.includes(S.i),c=cOf(g.items[0]),gi=seq[c]++;
    const d=document.createElement('details');d.className='chap';d.open=cur;""")
rep("b.className=(i===S.i?'cur ':'')+(i<S.max?'done':'');", "b.className=(i===S.i?'cur ':'')+(doneAt(i)?'done':'');")
rep("""b.innerHTML=`<span class="n">${String(i+1).padStart(2,'0')}</span>""", """b.innerHTML=`<span class="n">${String(i-cRange(c)[0]+1).padStart(2,'0')}</span>""")
rep("    d.appendChild(wrap);t.appendChild(d);});", "    d.appendChild(wrap);boxes[c].appendChild(d);});")
rep(".chap{border-bottom:1px solid var(--rule)}",
    """.course>summary{display:flex;align-items:baseline;gap:1ch;padding:11px 0;cursor:pointer;list-style:none;color:var(--hi);border-bottom:1px solid var(--rule);-webkit-tap-highlight-color:transparent}
.course>summary::-webkit-details-marker{display:none}
.course>summary::before{content:">";color:var(--ok);flex:none;width:1ch}
.course[open]>summary::before{content:"v"}
.course>summary .cn{flex:1}.course>summary .cc{color:var(--dim);font-variant-numeric:tabular-nums}
.course .chap{margin-left:2ch}
#out pre{margin:.5em 0 .7em;color:var(--hi);white-space:pre-wrap;word-break:break-all;font:inherit}
#keys.py{grid-template-columns:repeat(6,1fr) 1.25fr}#keys.py .run{grid-column:7}
.ed-bar.py{grid-template-columns:1fr 1fr 1fr 1fr}
.chap{border-bottom:1px solid var(--rule)}""")
rep("@media (min-width:600px){#keys{grid-template-columns:repeat(10,1fr) 1.4fr}",
    "@media (min-width:600px){#keys.py{grid-template-columns:repeat(12,1fr) 1.4fr}#keys.py .run{grid-column:auto}#keys{grid-template-columns:repeat(10,1fr) 1.4fr}")

# ---- 进度同步给外面的 AI 时也分两门课 ----
rep("c.total++;if(i<S.max)c.done++;});\n  return {step:fin?n:S.i+1,total:n,title:L?L.title:'',chapter:L?L.ch:'自由练习',max:Math.min(S.max+1,n),finished:fin,chapters:chs};}",
    "c.total++;if(doneAt(i))c.done++;});\n  chs.forEach((c,k)=>{c.course=LESSONS.findIndex(l=>l.ch===c.name)>=NL?'Python':'Linux';});\n  const cnt=c=>{const [a,b]=cRange(c);let d=0;for(let i=a;i<b;i++)if(doneAt(i))d++;return {done:d,total:b-a};};\n  return {step:fin?n:S.i+1,total:n,title:L?L.title:'',chapter:L?L.ch:'自由练习',course:fin?'':(cOf(S.i)?'Python':'Linux'),linux:cnt(0),python:cnt(1),max:Math.min(S.max+1,n),finished:fin,chapters:chs};}")

# ---- 开机、清空 ----
rep("S.max=Math.min(p.max||0,FREE);enter(Math.min(p.i||0,FREE),true);S.live=true;}",
    "S.max=Math.min(p.max||0,NL);S.pmax=Math.min(Math.max(p.pmax||NL,NL),FREE);enter(Math.min(p.i||0,FREE),true);S.live=true;}")
rep("sh.fs=newFS();sh.cwd=HOME;sh.hist=[];S.max=0;S.recent=[];", "sh.fs=newFS();sh.cwd=HOME;sh.hist=[];S.max=0;S.pmax=NL;S.recent=[];")
rep("try{window.claude?.hot?.snapshot?.(()=>({i:S.i,max:S.max}));}catch(e){}", "try{window.claude?.hot?.snapshot?.(()=>({i:S.i,max:S.max,pmax:S.pmax}));}catch(e){}")

# ---- 设置最底下写上版本 ----
rep("""<span id="wipeOut" class="note"></span></div>""", """<span id="wipeOut" class="note"></span></div>
  <p class="note" id="verLine"></p>""")
rep("function start(saved){", """$('verLine').textContent=(window.NativeBridge?'安装版':'网页版')+(/^__/.test(VER)?'':' v'+VER)+' · Linux '+NL+' 步 · Python '+(LESSONS.length-NL)+' 步';
function start(saved){""")

# ---- nano 里写 Python：回车自动缩进，再给两个缩进键 ----
rep("""<div class="ed-bar"><button type="button" id="edSave">^O 保存</button><button type="button" id="edExit">^X 退出</button></div>""",
    """<div class="ed-bar" id="edBar"><button type="button" id="edIn" hidden>缩进 →</button><button type="button" id="edOut" hidden>← 减缩进</button><button type="button" id="edSave">^O 保存</button><button type="button" id="edExit">^X 退出</button></div>""")
rep("$('edName').textContent=basename(abs);$('edText').value=ED.orig;",
    "ED.py=/\\.py$/.test(abs);ED.len=ED.orig.length;$('edIn').hidden=$('edOut').hidden=!ED.py;$('edBar').classList.toggle('py',ED.py);$('edName').textContent=basename(abs);$('edText').value=ED.orig;")
rep("$('edSave').addEventListener('click',edSave);", r"""function edPut(a,b,s){const el=$('edText'),v=el.value;el.value=v.slice(0,a)+s+v.slice(b);const p=a+s.length;el.setSelectionRange(p,p);if(ED)ED.len=el.value.length;try{el.focus({preventScroll:true});}catch(e){}}
function edIndent(d){const el=$('edText'),v=el.value,pos=el.selectionStart,ls=v.lastIndexOf('\n',pos-1)+1;
  if(d>0){edPut(ls,ls,'    ');el.setSelectionRange(pos+4,pos+4);}
  else{const m=v.slice(ls).match(/^ {1,4}/);if(m){edPut(ls,ls+m[0].length,'');const p=Math.max(ls,pos-m[0].length);el.setSelectionRange(p,p);}}}
for(const id of ['edIn','edOut'])$(id).addEventListener('pointerdown',e=>e.preventDefault());
$('edIn').addEventListener('click',()=>edIndent(1));$('edOut').addEventListener('click',()=>edIndent(-1));
/* 写 .py 时按回车，新的一行自动跟上一行对齐；上一行以冒号结尾就多缩 4 格 */
$('edText').addEventListener('input',()=>{if(!ED||!ED.py)return;const el=$('edText'),v=el.value,pos=el.selectionStart;
  if(v.length===ED.len+1&&pos===el.selectionEnd&&v[pos-1]==='\n'){const ps=v.lastIndexOf('\n',pos-2)+1,prev=v.slice(ps,pos-1);
    const ind=(prev.match(/^ */)||[''])[0]+(/:\s*(#.*)?$/.test(prev)?'    ':'');if(ind){edPut(pos,pos,ind);return;}}
  ED.len=v.length;});
$('edSave').addEventListener('click',edSave);""")

# ---- 老师要知道现在是 Python 课 ----
rep("学 Linux 命令的练习软件", "学 Linux 命令和 Python 的练习软件")
rep("  let p='【这个模拟终端支持的命令】'+KNOWN.join(' ')+'\\n';",
    "  let p='【这个模拟终端支持的命令】'+KNOWN.join(' ')+'\\n';\n  if(L&&L.course==='Python'||sh.py)p+='【现在是 Python 课】软件里装的是真的 Python '+PY_VER+'（标准库都在，但断网，pip 装不了包）。学生有两种写法：敲 python3 进交互模式（提示符 >>>，敲一句运行一句，exit() 退出）；或者用 nano 把代码写进 .py 文件，再 python3 文件名 运行。学生现在'+(sh.py?'在 Python 交互模式里（>>>）':'在终端里（$）')+'。讲 Python 报错时照样先把英文报错翻成中文，再说原因和怎么改。在这个软件里，一行开头的 # 是用来向你提问的，所以别让学生在 >>> 里单独敲一行 # 注释。\\n';")
