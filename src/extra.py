#!/usr/bin/env python3
"""复习、章节小测、自由练习目录、进度备份、编辑器行号"""
import os,re
here=os.path.dirname(os.path.abspath(__file__))
p=os.path.join(here,'..','index.html');t=open(p,encoding='utf8').read()
def rep(a,b,n=1):
    global t
    assert t.count(a)==n,(a[:80],t.count(a))
    t=t.replace(a,b)

# ================= 进度：过一步才算学过；复习时不动进度 =================
rep("S.i=i;if(i<=NL)S.max=Math.max(S.max,i);if(i>=NL)S.pmax=Math.max(S.pmax,i);S.fails=0;","S.i=i;if(i<FREE&&!S.rev)bump(i);S.fails=0;")
rep("store.set('prog',{i:S.i,max:S.max,pmax:S.pmax});","if(!S.rev)store.set('prog',{i:S.i,max:S.max,pmax:S.pmax});")
rep("    enter(S.i+1,false,cmdEl);return;}","    passStep(cmdEl);return;}")
rep("  S.fails++;const level=","  S.fails++;noteFail();const level=")
rep("const S={i:0,max:0,pmax:0,","const S={i:0,max:0,pmax:0,rev:null,")
rep("  if(i>=FREE){sh.stage(null);renderHead();syncKeys();const c=lessonCard();toCard(anchor||c);return;}",
    "  if(i>=FREE){sh.stage(null);base(sh,MY);renderHead();syncKeys();const c=lessonCard();toCard(anchor||c);return;}")

rep("/* ---------- Python 引擎 ---------- */", r"""/* ---------- 复习和小测 ---------- */
const MY=HOME+'/my';
const RV=store.get('rv',{});
function saveRV(){store.set('rv',RV);}
function bump(i){if(i<=NL)S.max=Math.max(S.max,i);if(i>=NL)S.pmax=Math.max(S.pmax,Math.min(i,FREE));}
function noteFail(){if(S.i>=FREE)return;const st=RV[S.i]||(RV[S.i]={f:0,n:0,t:0});st.f=Math.min(st.f+1,9);saveRV();}
const allDone=()=>S.max>=NL&&S.pmax>=FREE;
const today=()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();};
/* 能拿来复习的题：目标自己就说得清楚的（不是“照着上面的程序敲”那种），加上所有小测 */
const revOK=i=>{const L=LESSONS[i];return !!L&&(L.quiz||!/上面/.test(L.goal));};
function pickRev(n){const pool=[];for(let i=0;i<FREE;i++)if(doneAt(i)&&revOK(i))pool.push(i);const now=Date.now(),out=[];
  const w=i=>{const st=RV[i]||{f:0,t:0};const days=st.t?Math.min((now-st.t)/864e5,14):7;return 1+st.f*2+days/3+(LESSONS[i].quiz?2:0);};
  while(out.length<n&&pool.length){let sum=0;for(const i of pool)sum+=w(i);let x=Math.random()*sum,k=0;for(;k<pool.length-1;k++){x-=w(pool[k]);if(x<=0)break;}out.push(pool.splice(k,1)[0]);}
  return out.sort((a,b)=>a-b);}
function startRev(q,label){$('drawer').hidden=true;flushType();
  if(!q.length){setFb('info','<div>还没有能拿来复习的题。先往下学几步，学过的才会进复习。</div>');return;}
  S.rev={q,k:0,back:Math.min(S.i,FREE),clean:0,label};
  print(`（${esc(label)}：一共 ${q.length} 题。只给目标，不给讲解和例子。想不起来可以点“帮助”要提示，也可以敲 # 问老师。中途想退出，去目录里点任意一步。）`,'sys');
  enter(q[0]);focusCmd();}
function endRev(cmdEl){const r=S.rev;S.rev=null;store.set('revDay',today());
  print(`（${esc(r.label)}做完了：${r.q.length} 题里有 ${r.clean} 题是一次做对、没看提示的。${r.clean===r.q.length?'全都记得。':'没一次做对的那些，之后复习时会多出现几次。'}现在回到你原来学到的地方。）`,'sys');
  enter(r.back,true,cmdEl);}
function passStep(cmdEl){const i=S.i,clean=S.fails===0&&S.hintShown===0,st=RV[i]||(RV[i]={f:0,n:0,t:0});st.t=Date.now();
  if(S.rev){st.n++;if(clean){st.f=Math.max(0,st.f-1);S.rev.clean++;}saveRV();S.rev.k++;
    if(S.rev.k>=S.rev.q.length){endRev(cmdEl);return;}
    enter(S.rev.q[S.rev.k],false,cmdEl);return;}
  saveRV();bump(i+1);enter(i+1,false,cmdEl);}
/* ---------- 自己的练习目录 ~/my：里面的东西一直留着 ---------- */
let myLast='',myWarned=false;
function saveMy(){const n=get(sh.fs,MY);if(!n||n.t!=='d')return;let s;try{s=JSON.stringify(n);}catch(e){return;}if(s===myLast)return;
  if(s.length>400000){if(!myWarned){myWarned=true;print('（~/my 里的东西太多，超过了能保存的大小，新的改动暂时存不下。删掉一些大文件就好了。）','sys');}return;}
  myLast=s;myWarned=false;store.set('my',n);}
function loadMy(){const n=store.get('my',null);if(n&&n.t==='d'&&n.c){put(sh,MY,n);try{myLast=JSON.stringify(n);}catch(e){}}else if(!get(sh.fs,MY))put(sh,MY,D());}

/* ---------- Python 引擎 ---------- */""")

# 复习时的卡片只有目标；自由练习的卡片
rep("function lessonCard(){const L=LESSONS[S.i];\n  const el=L?print(",
    """function lessonCard(full){const L=LESSONS[S.i];
  if(L&&S.rev&&!full)return print(`<span class="step">${esc(S.rev.label)} ${S.rev.k+1}/${S.rev.q.length}  ${esc(L.ch)}</span><h2>${esc(L.title)}</h2><p class="todo">${L.goal}</p>${L.parts?partsHtml(L):''}`,'card lesson');
  if(!L&&!allDone())return print('<h2>自由练习</h2><p>这里没有题目，终端归你，想敲什么敲什么，搞乱了也没关系。</p><p>我把你送到了 <code>~/my</code>。这个目录是你自己的：放在里面的文件会<b>一直留着</b>，关掉软件再打开也在；别的目录每次进课都可能被重新摆过。</p><p>想写 Python：敲 <code>python3</code> 进交互模式，或者 <code>nano 名字.py</code> 写好再 <code>python3 名字.py</code> 运行。</p><p>想回去上课，点右上角“目录”。</p>','card lesson');
  const el=L?print(""")
rep("想写 Python 就敲 <code>python3</code>。</p>","想写 Python 就敲 <code>python3</code>。你自己的东西放在 <code>~/my</code> 里会一直留着。目录里的“复习”可以随时抽几题考考自己。</p>")
rep("$('btnAgain').addEventListener('click',()=>{setHelp(false);toCard(lessonCard());focusCmd();});","$('btnAgain').addEventListener('click',()=>{setHelp(false);toCard(lessonCard(true));focusCmd();});")
rep("""  $('chap').textContent=free?'自由练习':LESSONS[S.i].ch;
  $('count').textContent=free?`[${n}/${n}]`:`[${S.i-a+1}/${n}]`;
  $('barfill').style.width=(free?100:Math.round((S.i-a)/n*100))+'%';""",
    """  $('chap').textContent=free?'自由练习':S.rev?S.rev.label:LESSONS[S.i].ch;
  $('count').textContent=S.rev&&!free?`[${S.rev.k+1}/${S.rev.q.length}]`:free?(allDone()?`[${n}/${n}]`:'[~]'):`[${S.i-a+1}/${n}]`;
  $('barfill').style.width=(S.rev&&!free?Math.round(S.rev.k/S.rev.q.length*100):free?(allDone()?100:0):Math.round((S.i-a)/n*100))+'%';""")

# 目录：最上面两个入口；每章一个“考一考”
rep("$('btnList').addEventListener('click',()=>{const t=$('toc');t.innerHTML='';const groups=[];",
    """$('btnList').addEventListener('click',()=>{const t=$('toc');t.innerHTML='';const groups=[];
  {const row=document.createElement('div');row.className='tocTop';
    const b1=document.createElement('button');b1.type='button';b1.textContent=S.rev?'重新抽 5 题复习':'复习：抽 5 题';b1.addEventListener('click',()=>{S.rev=null;startRev(pickRev(5),'复习');});
    const b2=document.createElement('button');b2.type='button';b2.textContent='自由练习';b2.addEventListener('click',()=>{S.rev=null;$('drawer').hidden=true;flushType();enter(FREE);focusCmd();});
    row.appendChild(b1);row.appendChild(b2);t.appendChild(row);}""")
rep("b.addEventListener('click',()=>{$('drawer').hidden=true;flushType();enter(i);focusCmd();});wrap.appendChild(b);});",
    """b.addEventListener('click',()=>{S.rev=null;$('drawer').hidden=true;flushType();enter(i);focusCmd();});wrap.appendChild(b);});
    {const q=g.items.filter(i=>doneAt(i)&&revOK(i));if(q.length){const b=document.createElement('button');b.type='button';b.className='quizBtn';
      b.innerHTML=`<span class="n">考</span><span>考一考这一章（${q.length} 题，不给讲解）</span>`;b.addEventListener('click',()=>{S.rev=null;startRev(q,'考一考');});wrap.appendChild(b);}}""")
rep("b.innerHTML=`<span class=\"n\">${String(i-cRange(c)[0]+1).padStart(2,'0')}</span><span>${esc(LESSONS[i].title)}</span>`;",
    "b.innerHTML=`<span class=\"n\">${String(i-cRange(c)[0]+1).padStart(2,'0')}</span><span>${esc(LESSONS[i].title)}</span>`;if(LESSONS[i].quiz)b.classList.add('isQuiz');")

# ~/my 的保存和恢复
rep("  const done=()=>{afterLine();settle(","  const done=()=>{saveMy();afterLine();settle(")
rep("  settle(cmdEl.isConnected?cmdEl:$('line'));focusCmd();}","  saveMy();settle(cmdEl.isConnected?cmdEl:$('line'));focusCmd();}")
rep("sh.fs=clone(S.snap);sh.cwd=S.snapCwd;S.fails=0;const L=LESSONS[S.i];sh.stage(L,true);","sh.fs=clone(S.snap);sh.cwd=S.snapCwd;loadMy();S.fails=0;const L=LESSONS[S.i];sh.stage(L,true);")
rep("sh.fs=newFS();sh.cwd=HOME;sh.hist=[];S.max=0;S.pmax=NL;S.recent=[];","sh.fs=newFS();sh.cwd=HOME;loadMy();sh.hist=[];S.max=0;S.pmax=NL;S.rev=null;for(const k of Object.keys(RV))delete RV[k];saveRV();S.recent=[];")
rep("S.max=Math.min(p.max||0,NL);S.pmax=Math.min(Math.max(p.pmax||NL,NL),FREE);enter(Math.min(p.i||0,FREE),true);S.live=true;}",
    """S.max=Math.min(p.max||0,NL);S.pmax=Math.min(Math.max(p.pmax||NL,NL),FREE);loadMy();enter(Math.min(p.i||0,FREE),true);S.live=true;
  {let d=0;for(let i=0;i<FREE;i++)if(doneAt(i)&&revOK(i))d++;if(d>=5&&store.get('revDay','')!==today())print('（今天还没复习。右上角“目录”最上面有“复习：抽 5 题”，从学过的里面随机考你，花不了几分钟。）','sys');}}""")

# ================= 编辑器：行号、光标在第几行 =================
rep("""<div class="ed-top"><span>GNU nano</span><span id="edName"></span></div>""","""<div class="ed-top"><span>GNU nano</span><span id="edPos"></span><span id="edName"></span></div>""")
m=re.search(r'<textarea id="edText"[^>]*></textarea>',t);assert m
t=t.replace(m.group(0),'<div class="ed-body"><pre id="edNums" aria-hidden="true"></pre>'+m.group(0)+'</div>')
rep("#edText{font-size:calc(var(--fs)*var(--zoom,1));flex:1;min-height:0;resize:none;border:0;border-radius:0;outline:0;background:none;color:var(--fg);line-height:1.6;padding:8px var(--pad);caret-color:var(--fg)}",
    """.ed-body{flex:1;min-height:0;display:flex}
#edNums{margin:0;flex:none;font:inherit;font-size:calc(var(--fs)*var(--zoom,1));line-height:1.6;padding:8px .8ch 8px var(--pad);color:var(--dim);text-align:right;overflow:hidden;user-select:none;-webkit-user-select:none;border-right:1px solid var(--rule)}
#edNums[hidden]{display:none}
#edText{font-size:calc(var(--fs)*var(--zoom,1));flex:1;min-width:0;min-height:0;resize:none;border:0;border-radius:0;outline:0;background:none;color:var(--fg);line-height:1.6;padding:8px var(--pad);caret-color:var(--fg)}
#edText.code{white-space:pre;overflow-x:auto;padding-left:1ch}
#bkText{width:100%;resize:none;background:var(--bg);color:var(--fg);border:1px solid #3a3a3a;border-radius:0;outline:0;padding:6px 1ch;margin:6px 0}
.tocTop{display:grid;grid-template-columns:1fr 1fr;gap:1px;background:var(--rule);border:1px solid var(--rule);margin:4px 0 10px}
.tocTop button{padding:10px 0;background:var(--key);color:var(--fg)}
.tocTop button:active{background:#2c2c2c}
.steps button.quizBtn{color:var(--ok);margin-top:4px}.steps button.quizBtn .n{color:var(--ok)}
.steps button.isQuiz span:last-child::after{content:"  小测";color:var(--dim)}""")
rep("ED.py=/\\.py$/.test(abs);ED.len=ED.orig.length;","ED.py=/\\.py$/.test(abs);ED.len=ED.orig.length;ED.code=/\\.(py|sh|json|js|c|html|css)$/.test(abs);$('edText').classList.toggle('code',ED.code);$('edText').wrap=ED.code?'off':'soft';$('edNums').hidden=!ED.code;setTimeout(edNums,0);")
rep("$('edSave').addEventListener('click',edSave);", r"""/* 行号和“光标在第几行”：Python 报错说的是行号，有了这个不用自己数 */
function edNums(){if(!ED)return;const el=$('edText'),v=el.value,n=v.split('\n').length,cur=v.slice(0,el.selectionStart||0).split('\n').length;
  $('edPos').textContent=`第 ${cur} 行 / 共 ${n} 行`;
  if(ED.code){const g=$('edNums');if(g.dataset.n!==String(n)){g.dataset.n=String(n);let s='';for(let i=1;i<=n;i++)s+=i+'\n';g.textContent=s;}g.scrollTop=el.scrollTop;}}
for(const ev of ['input','click','keyup','focus','select'])$('edText').addEventListener(ev,edNums);
$('edText').addEventListener('scroll',()=>{$('edNums').scrollTop=$('edText').scrollTop;},{passive:true});
document.addEventListener('selectionchange',()=>{if(ED&&document.activeElement===$('edText'))edNums();});
$('edSave').addEventListener('click',edSave);""")
rep("function edPut(a,b,s){const el=$('edText'),v=el.value;el.value=v.slice(0,a)+s+v.slice(b);const p=a+s.length;el.setSelectionRange(p,p);if(ED)ED.len=el.value.length;",
    "function edPut(a,b,s){const el=$('edText'),v=el.value;el.value=v.slice(0,a)+s+v.slice(b);const p=a+s.length;el.setSelectionRange(p,p);if(ED)ED.len=el.value.length;edNums();")

# ================= 进度备份：导出 / 导入 =================
rep("""  <p class="note" id="verLine"></p>""","""  <div class="field"><label>备份</label>
  <p class="note">进度、复习记录、聊过的记录、~/my 里的文件，都只存在这台手机的这个软件里，卸载或清数据就没了。导出成一个文件留着，换手机或重装后再导入。接口密钥和外部连接的设置<b>不会</b>导出，导入后要重新填。</p>
  <div class="row"><button class="ghost" type="button" id="bkOut">导出备份</button><button class="ghost" type="button" id="bkIn">导入备份</button></div>
  <div id="bkPaste" hidden><textarea id="bkText" rows="4" spellcheck="false" placeholder="把备份文件里的全部内容粘贴到这里"></textarea><div class="row"><button class="ghost" type="button" id="bkGo">用粘贴的内容导入</button></div></div>
  <p class="note" id="bkMsg" role="status"></p></div>
  <p class="note" id="verLine"></p>""")
rep("function start(saved){", r"""/* ---------- 备份 ---------- */
const BK_SKIP=new Set(['tc.cfg']);
function bkMake(){const data={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith('tc.')&&!BK_SKIP.has(k))data[k]=localStorage.getItem(k);}
  return JSON.stringify({app:'terminal-class',kind:'backup',v:1,when:new Date().toISOString(),linux:NL,python:LESSONS.length-NL,data});}
async function bkApply(text){const o=$('bkMsg');let b;try{b=JSON.parse(String(text).trim());}catch(e){o.textContent='这不是一份备份：内容读不懂。要选“终端小课备份”开头的那个文件，或者把里面的内容完整粘贴进来。';return;}
  if(!b||b.app!=='terminal-class'||b.kind!=='backup'||!b.data||typeof b.data!=='object'){o.textContent='这个文件不是终端小课的备份。';return;}
  const keys=Object.keys(b.data).filter(k=>k.startsWith('tc.')&&!BK_SKIP.has(k)&&typeof b.data[k]==='string');
  const ok=await confirmBox('导入这份备份（'+String(b.when||'').slice(0,10)+' 导出的）？现在的进度、记录和 ~/my 里的文件会被它整个换掉。接口密钥不受影响。','导入');if(!ok){o.textContent='没有导入。';return;}
  try{for(let i=localStorage.length-1;i>=0;i--){const k=localStorage.key(i);if(k&&k.startsWith('tc.')&&!BK_SKIP.has(k))localStorage.removeItem(k);}
    for(const k of keys)localStorage.setItem(k,b.data[k]);}catch(e){o.textContent='导入时出错了：'+(e&&e.message||e);return;}
  o.textContent='导入好了，马上重新打开。';setTimeout(()=>location.reload(),600);}
$('bkOut').addEventListener('click',async()=>{const o=$('bkMsg');saveMy();const text=bkMake(),name='终端小课备份-'+today()+'.txt';
  if(NB&&NB.saveText){o.textContent='正在保存……';const r=await nbCall(id=>NB.saveText(id,name,text));
    if(r.status===200){o.textContent='存好了：'+r.text+'。用文件管理器能找到，建议再传一份到别处（网盘、聊天软件的文件传输都行）。';return;}
    o.textContent='存成文件没成功（'+String(r.text).slice(0,60)+'）。';}
  try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));a.download=name;document.body.appendChild(a);a.click();a.remove();o.textContent='已经交给浏览器下载：'+name;}
  catch(e){$('bkPaste').hidden=false;$('bkText').value=text;o.textContent='没法存成文件。备份内容放在上面的框里了，全选复制出去，自己找个地方存好。';}});
$('bkIn').addEventListener('click',async()=>{const o=$('bkMsg');
  if(NB&&NB.pickText){o.textContent='请在弹出来的界面里选备份文件……';const r=await nbCall(id=>NB.pickText(id));
    if(r.status===200){bkApply(r.text);return;}
    o.textContent=(r.text||'没有选文件')+'。也可以把备份文件的内容粘贴到下面的框里导入。';}
  else o.textContent='把备份文件里的全部内容粘贴到下面的框里，再点导入。';
  $('bkPaste').hidden=false;});
$('bkGo').addEventListener('click',()=>{const v=$('bkText').value.trim();if(!v){$('bkMsg').textContent='框里还是空的。';return;}bkApply(v);});
function start(saved){""")


# ================= 自动更新 =================
rep("""  <div class="field"><label>备份</label>""","""  <div class="field" id="upField"><label for="ghToken">自动更新</label>
  <p class="note">填上 GitHub 令牌之后，每次打开软件会自己去看有没有新版本，有就弹窗问你要不要更新。令牌只存在这台手机上，只会发给 GitHub。怎么申请令牌，看使用手册的“自动更新”一节。</p>
  <input type="password" id="ghToken" placeholder="github_pat_ 开头的那一长串" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false">
  <div class="row"><button class="ghost" type="button" id="upCheck">保存并检查更新</button><span id="upMsg" class="note"></span></div></div>
  <div class="field"><label>备份</label>""")
rep("""<div class="sheet" id="drawer" hidden>""","""<div id="upBox" hidden role="status"><span id="upText"></span><button type="button" id="upClose">关闭</button></div>
<div class="sheet" id="drawer" hidden>""")
rep(".tocTop{display:grid;","#upBox{position:fixed;left:8px;right:8px;top:calc(env(safe-area-inset-top) + 44px);z-index:40;background:#161616;border:1px solid var(--fg);padding:10px 1.5ch;display:flex;gap:1.5ch;align-items:baseline}\n#upBox[hidden]{display:none}#upText{flex:1;color:var(--fg)}#upClose{color:var(--dim)}\n.tocTop{display:grid;")
rep("/* ---------- 备份 ---------- */", r"""/* ---------- 自动更新 ---------- */
const REPO='suluan0313/terminal-class';
let upBusy=false;
function upShow(s){$('upText').textContent=s;$('upBox').hidden=false;}
$('upClose').addEventListener('click',()=>{$('upBox').hidden=true;});
window.__upProg=p=>{const n=Number(p);upShow(n>=0?`正在下载新版本……${n}%`:'正在下载新版本……');};
window.__upState=s=>{if(s==='confirm')upShow('下载好了。在系统弹出的窗口里点“更新”。');else if(s==='done')upShow('更新装好了。');
  else upShow('没装上：'+String(s).replace(/^fail:/,'')+'。也可以去 GitHub 的 Releases 页面手动下载安装包。');upBusy=false;};
async function checkUpdate(manual){const o=$('upMsg'),say=s=>{if(manual)o.textContent=s;};
  if(!NB||!NB.update){say('这个版本还不带自动更新。网页版不用更新，每次打开都是最新的。');return;}
  if(/^__/.test(VER)){say('这是开发版，没有版本号，没法比较。');return;}
  const tk=(cfg.ghToken||'').trim();if(!tk){say('先把 GitHub 令牌填上。');return;}
  if(upBusy){say('正在更新中。');return;}
  say('正在检查……');let r;
  try{r=await httpReq('GET','https://api.github.com/repos/'+REPO+'/releases/latest',{Authorization:'Bearer '+tk,Accept:'application/vnd.github+json','User-Agent':'terminal-class'},null);}
  catch(e){say('检查失败：'+(e&&e.message||e));return;}
  if(r.status===401){say('GitHub 不认这个令牌：可能填错了，或者过期了。');return;}
  if(r.status===403||r.status===404){say('这个令牌看不到存安装包的仓库（'+r.status+'）。申请令牌时要选中 terminal-class 这个仓库，并给 Contents 的只读权限。');return;}
  if(r.status!==200){say('检查失败，GitHub 回的是 '+r.status+'。');return;}
  let rel;try{rel=JSON.parse(r.body);}catch(e){say('GitHub 回的内容读不懂。');return;}
  const n=parseInt(String(rel.tag_name||'').replace(/^v/,''),10),cur=parseInt(VER.split('.')[1],10),as=(rel.assets||[]).find(a=>/\.apk$/.test(a.name||''));
  if(!(n>cur)||!as){say('已经是最新的了（v'+VER+'）。');return;}
  say('有新版本 v1.'+n+'。');
  const ok=await confirmBox('有新版本 v1.'+n+'（现在是 v'+VER+'，安装包 '+(as.size/1048576).toFixed(1)+' MB）。现在下载并更新吗？进度和记录都不会丢。','更新');
  if(!ok){say('这次先不更新。下次打开还会再问。');return;}
  if(NB.canInstall&&!NB.canInstall()){const go=await confirmBox('第一次更新，要先允许这个软件“安装应用”。点“去打开”，在系统页面里把开关打开，再回到这里，去设置里点一次“保存并检查更新”。','去打开');
    if(go&&!NB.openInstallSetting())say('没能打开那个系统页面。去手机的设置里找“安装未知应用”，给终端小课打开。');return;}
  upBusy=true;upShow('正在下载新版本……');$('settings').hidden=true;
  const d=await nbCall(id=>NB.update(id,as.url,tk));
  if(d.status!==200){upBusy=false;upShow('下载没成功：'+String(d.text).slice(0,120));}}
$('upCheck').addEventListener('click',()=>{cfg.ghToken=$('ghToken').value.trim();store.set('cfg',cfg);checkUpdate(true);});
$('ghToken').value=cfg.ghToken||'';
if(!window.NativeBridge)$('upField').hidden=true;
setTimeout(()=>{checkUpdate(false);},2500);

/* ---------- 备份 ---------- */""")


# ================= “敲 # 问老师”的提醒：只在打开时最上面说一次，不再每一步都重复 =================
m2=re.search(r"const tip=!S\.told&&level<1\?'<div class=\"dim\">[^']*</div>':'';",t);assert m2
t=t.replace(m2.group(0),"const tip='';")
rep("loadMy();enter(Math.min(p.i||0,FREE),true);S.live=true;","loadMy();print('（忘了命令或者看不懂，随时敲 # 加上你的问题问老师，比如 # 怎么回上一层）','sys',true);enter(Math.min(p.i||0,FREE),true);S.live=true;")

open(p,'w',encoding='utf8').write(t)
m=re.search(r'<script>([\s\S]*)</script>',t)
open('/tmp/all.js','w',encoding='utf8').write(m.group(1))
print('extra ok')
