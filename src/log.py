p='index.html';s=open(p,encoding='utf8').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:70],s.count(a))
    s=s.replace(a,b)
rep('''    <button id="btnHelp" type="button">帮助</button>''','''    <button id="btnLog" type="button">记录</button>
    <button id="btnHelp" type="button">帮助</button>''')
rep('''<div class="sheet" id="sysSheet" hidden>''','''<div class="sheet" id="logSheet" hidden><div class="box">
  <h3>聊过的记录 <button class="ghost" type="button" data-close>关闭</button></h3>
  <p class="note" id="logSum"></p>
  <div class="row"><button class="ghost" type="button" id="logArch">整理归档</button><button class="ghost" type="button" id="logExport">导出全部</button></div>
  <p class="note" id="logOut" role="status"></p>
  <textarea id="logDump" readonly hidden aria-label="导出的全部记录"></textarea>
  <div id="archList"></div>
  <div id="logList"></div>
</div></div>

<div class="sheet" id="sysSheet" hidden>''')
rep('''#cfgCustom{display:flex;flex-direction:column;gap:12px}''','''#cfgCustom{display:flex;flex-direction:column;gap:12px}
#logDump{width:100%;height:30vh;resize:none;background:var(--bg);color:var(--tutor);border:1px solid #3a3a3a;border-radius:0;outline:0;padding:8px 1ch}
#archList,#logList{display:flex;flex-direction:column}
.sec{color:var(--dim);padding:10px 0 2px}
.rec{border-bottom:1px solid var(--rule)}
.rec summary{display:flex;gap:1ch;padding:7px 0;cursor:pointer;list-style:none;-webkit-tap-highlight-color:transparent}
.rec summary::-webkit-details-marker{display:none}
.rec .rt{color:var(--dim);white-space:nowrap;font-variant-numeric:tabular-nums}
.rec .rq{flex:1;min-width:0;color:var(--fg);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rec[open] .rq{white-space:normal;word-break:break-all}
.rec .rb{padding:0 0 9px;color:var(--tutor);white-space:pre-wrap;word-break:break-word}
.rec .rb .ghost{margin-top:6px}''')
# 每一次老师的回答都记下来，只增不删
rep('''async function teacher(promptText,question){''','''async function teacher(promptText,question,meta){''')
rep('''    if(question){S.qa.push({q:question,a:text.slice(0,600)});if(S.qa.length>3)S.qa.shift();}''','''    if(question){S.qa.push({q:question,a:text.slice(0,600)});if(S.qa.length>3)S.qa.shift();}
    logAdd(question?{kind:'ask',q:question,a:text}:{kind:'fix',q:(meta&&meta.line)||'',d:(meta&&meta.diag)||'',a:text});''')
rep('''teacher(buildPrompt('fix',r,d.msg));''','''teacher(buildPrompt('fix',r,d.msg),null,{line:r.line,diag:plain(d.msg)});''')
rep('''/* 一个小窗口：做不能随手撤销的事之前，先问一句 */''','''/* ---------- 聊过的记录：只增不删；可以让模型整理成学习笔记，原始记录照样留着 ---------- */
function loadArr(k){try{const v=JSON.parse(localStorage.getItem('tc.'+k)||'[]');return Array.isArray(v)?v:[];}catch(e){return [];}}
let QLOG=loadArr('log'),QARCH=loadArr('arch'),logFull=false;
function saveArr(k,v){try{localStorage.setItem('tc.'+k,JSON.stringify(v));return true;}catch(e){logFull=true;return false;}}
function logAdd(e){const L=LESSONS[S.i];QLOG.push(Object.assign({t:Date.now(),i:S.i,step:L?L.title:'自由练习'},e));saveArr('log',QLOG);}
const pad2=n=>String(n).padStart(2,'0');
const stamp=t=>{const d=new Date(t);return `${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;};
const recText=e=>`[${stamp(e.t)}] 第 ${e.i+1} 步「${e.step}」\\n`+(e.kind==='ask'?`学生问：${e.q}`:`学生敲错：${e.q}`+(e.d?`\\n程序判断：${e.d}`:''))+`\\n老师答：${e.a}`;
function recEl(sum,time,body,extra){const d=document.createElement('details');d.className='rec';
  const s=document.createElement('summary');s.innerHTML=`<span class="rt">${esc(time)}</span><span class="rq">${esc(sum)}</span>`;d.appendChild(s);
  const b=document.createElement('div');b.className='rb';b.textContent=body;if(extra)b.appendChild(extra);d.appendChild(b);return d;}
function renderLog(){const done=QARCH.length?QARCH[QARCH.length-1].to:0,todo=QLOG.filter(e=>e.t>done).length;
  $('logSum').textContent=QLOG.length?`一共 ${QLOG.length} 条，从 ${stamp(QLOG[0].t)} 开始。其中 ${todo} 条还没整理过。记录只增不删，整理之后原文也都留着。`:'还没有记录。问过老师、或者敲错后老师讲解过，这里就会有。';
  if(logFull)$('logSum').textContent+=' 注意：手机留给这个 app 的存储空间满了，最新的记录暂时只在内存里，请先“导出全部”，在那之前别关掉 app。';
  const a=$('archList');a.innerHTML='';
  if(QARCH.length){const h=document.createElement('div');h.className='sec';h.textContent='整理好的笔记';a.appendChild(h);
    for(const x of [...QARCH].reverse()){const btn=document.createElement('button');btn.type='button';btn.className='ghost';btn.textContent='分享这份笔记';
      btn.addEventListener('click',()=>shareText(x.text,'这份笔记'));a.appendChild(recEl(`${stamp(x.from).slice(5)} 到 ${stamp(x.to).slice(5)}，${x.n} 条`,stamp(x.t).slice(5,10),x.text+'\\n',btn));}}
  const l=$('logList');l.innerHTML='';
  if(QLOG.length){const h=document.createElement('div');h.className='sec';h.textContent='原始记录（新的在上面）';l.appendChild(h);
    const show=QLOG.slice(-200).reverse();
    for(const e of show)l.appendChild(recEl((e.kind==='ask'?'问：':'敲错：')+e.q,stamp(e.t).slice(5),(e.kind==='fix'&&e.d?'程序判断：'+e.d+'\\n':'')+'老师：'+e.a+`\\n（第 ${e.i+1} 步「${e.step}」）`));
    if(QLOG.length>200){const n=document.createElement('p');n.className='note';n.textContent=`更早的 ${QLOG.length-200} 条没有列在这里，“导出全部”里有。`;l.appendChild(n);}}}
function nbCall(run){return new Promise(res=>{const id='r'+(++nbSeq);nbWait[id]=(status,text)=>res({status,text});run(id);});}
async function shareText(text,what){const o=$('logOut');
  if(NB&&NB.share){NB.share(text.slice(0,180000));o.textContent=`已经把${what}交给系统的分享菜单，选一个地方发过去。`;return;}
  try{await navigator.clipboard.writeText(text);o.textContent=`${what}已经复制，去别处粘贴就行。`;}
  catch(e){$('logDump').value=text;$('logDump').hidden=false;o.textContent='这里没法直接复制，内容放在下面的框里了，长按全选再复制。';}}
$('btnLog').addEventListener('click',()=>{$('logOut').textContent='';$('logDump').hidden=true;renderLog();openSheet('logSheet');});
$('logExport').addEventListener('click',async()=>{const o=$('logOut');if(!QLOG.length){o.textContent='还没有记录可以导出。';return;}
  const text='终端小课 · 全部记录（导出于 '+stamp(Date.now())+'）\\n\\n'+(QARCH.length?'======== 整理好的笔记 ========\\n\\n'+QARCH.map(x=>`【${stamp(x.from)} 到 ${stamp(x.to)}，${x.n} 条】\\n${x.text}`).join('\\n\\n')+'\\n\\n':'')+'======== 原始记录 ========\\n\\n'+QLOG.map(recText).join('\\n\\n')+'\\n';
  if(NB&&NB.saveText){o.textContent='正在保存……';const name='终端小课记录-'+stamp(Date.now()).replace(/[: ]/g,'-')+'.txt';
    const r=await nbCall(id=>NB.saveText(id,name,text));
    if(r.status===200){o.textContent='存好了。文件在手机的 '+r.text+'，用文件管理器能找到。';return;}
    o.textContent='存成文件没成功（'+String(r.text).slice(0,60)+'），改用分享。';}
  await shareText(text,'全部记录');});
const ARCH_ASK='下面是一个零基础学生在「终端小课」里学 Linux 命令时，和老师的问答记录，按时间从旧到新。请把它整理成一份给学生自己看的学习笔记。用中文，分成四段，每段开头写上小标题：一、这段时间学到了哪里、问了哪些事（两三句话概括）；二、反复卡住或容易错的地方（一条一行，说清楚错在哪、正确的理解是什么）；三、值得记住的命令（一条一行：命令，一句话说明它是干什么的）；四、建议回头再练的内容。只根据记录来写，记录里没有的不要补充，拿不准的不写。不要用表情符号。\\n\\n======== 记录 ========\\n\\n';
async function modelOnce(text){
  if(cfg.mode==='custom'&&cfg.base.trim()&&cfg.key.trim()&&cfg.model.trim())return callCustom(text,undefined,true);
  if(cfg.mode!=='off'&&sampleFn){const r=await sampleFn(text,{modelTier:'default',cache:false});return r.text;}
  throw new Error('老师还没接上，没法整理。去设置里选一家服务商，填上密钥，点“连接”，再选一个模型。');}
let archBusy=false;
$('logArch').addEventListener('click',async()=>{const o=$('logOut');if(archBusy)return;
  const done=QARCH.length?QARCH[QARCH.length-1].to:0,todo=QLOG.filter(e=>e.t>done);
  if(!todo.length){o.textContent=QLOG.length?'所有记录都整理过了，没有新的。':'还没有记录可以整理。';return;}
  const batch=todo.slice(0,60);archBusy=true;o.textContent=`正在请模型整理 ${batch.length} 条记录，要等一会儿……`;
  try{const text=await modelOnce(ARCH_ASK+batch.map(recText).join('\\n\\n'));
    if(!text||!text.trim())throw new Error('模型回了空的内容。');
    QARCH.push({t:Date.now(),from:batch[0].t,to:batch[batch.length-1].t,n:batch.length,text:text.trim()});saveArr('arch',QARCH);renderLog();
    o.textContent=`整理好了 ${batch.length} 条，笔记在下面，原始记录都还在。`+(todo.length>batch.length?`还有 ${todo.length-batch.length} 条没整理，再点一次接着来。`:'');}
  catch(e){o.textContent='没整理成：'+((e&&e.message)||'模型没有回应')+' 原始记录没有受影响。';}
  finally{archBusy=false;}});
/* 一个小窗口：做不能随手撤销的事之前，先问一句 */''')
rep('''for(const id of ['sysSheet','settings','drawer','help'])''','''for(const id of ['sysSheet','logSheet','settings','drawer','help'])''')
open(p,'w',encoding='utf8').write(s)
open('/tmp/all.js','w',encoding='utf8').write(s.split('<script>')[1].split('</script>')[0])
