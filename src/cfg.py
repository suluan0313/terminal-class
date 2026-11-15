p='index.html';s=open(p,encoding='utf8').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:70],s.count(a))
    s=s.replace(a,b)
def cut(a,b,new):
    global s
    i=s.index(a);j=s.index(b,i);s=s[:i]+new+s[j:]
# ---- 设置页：服务商直接选，连接后从服务商那里取回真实的模型清单再选 ----
cut('  <div class="field"><label for="apiBase">接口地址</label>','  <div class="row"><button class="ghost danger" type="button" id="btnWipe">','''  <div id="cfgCustom">
    <div class="field"><label for="provider">服务商</label><select id="provider"></select></div>
    <div class="field" id="baseField" hidden><label for="apiBase">接口地址（到 /v1 这一层为止）</label><input type="text" id="apiBase" placeholder="https://你的地址/v1" autocapitalize="off" autocorrect="off" spellcheck="false"></div>
    <div class="field"><label for="apiKey">密钥</label><input type="password" id="apiKey" placeholder="在服务商的网站上申请，粘贴到这里" autocomplete="off"></div>
    <div class="row"><button class="ghost" type="button" id="btnConn">连接</button><span id="connOut" class="note"></span></div>
    <div class="field" id="modelField" hidden><label for="modelFilter">这家现在能用的模型，点一个</label>
      <input type="text" id="modelFilter" placeholder="模型太多的话，在这里打字筛选" autocapitalize="off" autocorrect="off" spellcheck="false" hidden>
      <div id="modelList"></div></div>
    <div class="field" id="manualField" hidden><label for="apiModel">模型名（这家不给清单，只能手动填）</label>
      <div class="row"><input type="text" id="apiModel" autocapitalize="off" autocorrect="off" spellcheck="false" style="flex:1;width:auto"><button class="ghost" type="button" id="btnManual">用这个</button></div></div>
    <p class="note">现在用的模型：<span id="curModel"></span></p>
    <p class="note" id="noteWeb">密钥只存在这台手机的浏览器里。注意：现在这个网页预览会拦住外部接口，要装成 app 之后才连得上；连不上时会自动换回内置老师。</p>
    <p class="note" id="noteApp" hidden>密钥只存在这台手机里，不会传到别处。教程和终端完全离线可用，只有问老师的时候才需要联网。</p>
  </div>
  <div class="row" id="testRow"><button class="ghost" type="button" id="btnTest">试一下内置老师</button><span id="testOut" class="note"></span></div>
''')
rep('''.note{color:var(--dim);margin:0}''','''.note{color:var(--dim);margin:0}
#cfgCustom{display:flex;flex-direction:column;gap:12px}
select{background:var(--bg);color:var(--fg);border:1px solid #3a3a3a;border-radius:0;padding:7px 1ch;font:inherit;width:100%;outline:0}
#modelList{display:flex;flex-direction:column;max-height:42vh;overflow-y:auto;border:1px solid var(--rule)}
.mdl{text-align:left;padding:7px 1ch;border-bottom:1px solid var(--rule);color:var(--fg);word-break:break-all}
.mdl:last-child{border-bottom:0}
.mdl:active{background:#242424}
.mdl.on{color:var(--ok)}
.mdl.on::before{content:"> "}
#curModel{color:var(--fg);word-break:break-all}''')
# ---- 联网通道：除了发问，还能向服务商要模型清单 ----
rep('''function nativePost(url,key,body,signal){return new Promise((res,rej)=>{const id='r'+(++nbSeq);
  nbWait[id]=(status,text)=>res({status,text});
  if(signal)signal.addEventListener('abort',()=>{delete nbWait[id];const e=new Error('aborted');e.name='AbortError';rej(e);});
  NB.post(id,url,key,body);});}''','''function nativePost(url,key,body,signal){return new Promise((res,rej)=>{const id='r'+(++nbSeq);
  nbWait[id]=(status,text)=>res({status,text});
  if(signal)signal.addEventListener('abort',()=>{delete nbWait[id];const e=new Error('aborted');e.name='AbortError';rej(e);});
  if(body===null)NB.get(id,url,key);else NB.post(id,url,key,body);});}
const PROVIDERS=[['deepseek','DeepSeek','https://api.deepseek.com/v1'],['siliconflow','硅基流动','https://api.siliconflow.cn/v1'],
  ['zhipu','智谱 GLM','https://open.bigmodel.cn/api/paas/v4'],['bailian','阿里云百炼（千问）','https://dashscope.aliyuncs.com/compatible-mode/v1'],
  ['moonshot','月之暗面 Kimi','https://api.moonshot.cn/v1'],['ark','火山方舟（豆包）','https://ark.cn-beijing.volces.com/api/v3'],
  ['openrouter','OpenRouter','https://openrouter.ai/api/v1'],['openai','OpenAI','https://api.openai.com/v1'],
  ['gemini','Google Gemini','https://generativelanguage.googleapis.com/v1beta/openai'],['custom','别的，我自己填地址','']];
const cleanBase=b=>String(b||'').trim().replace(/\\/+$/,'').replace(/\\/(chat\\/completions|models)$/,'');
/* 把“选了哪家”换算成实际要用的地址、密钥、模型 */
function applyProvider(){const p=PROVIDERS.find(x=>x[0]===cfg.provider)||PROVIDERS[0];cfg.provider=p[0];
  cfg.base=p[2]||cfg.customBase||'';cfg.key=cfg.keys[p[0]]||'';cfg.model=cfg.models[p[0]]||'';}
(function migrate(){cfg.keys=cfg.keys||{};cfg.models=cfg.models||{};
  if(!cfg.provider){const old=cleanBase(cfg.base),hit=PROVIDERS.find(x=>x[2]&&x[2]===old);
    cfg.provider=hit?hit[0]:(old?'custom':'deepseek');if(!hit&&old)cfg.customBase=old;
    if(cfg.key)cfg.keys[cfg.provider]=cfg.key;if(cfg.model)cfg.models[cfg.provider]=cfg.model;}
  applyProvider();})();
/* 向服务商要它现在真有的模型清单。拿不到就老实说拿不到，不自己编 */
async function listModels(){const base=cleanBase(cfg.base),key=cfg.key.trim();
  if(!base)throw new Error('还没填接口地址。');if(!key)throw new Error('还没填密钥。');
  let status,raw;
  if(NB){if(!NB.get)throw new Error('这个版本的 app 还取不了模型清单，装一下最新的安装包。');
    const r=await nativePost(base+'/models',key,null);status=r.status;raw=r.text;
    if(status<0)throw new Error('连不上这家的服务器。检查现在有没有网；国外的服务商可能要开着代理。（'+String(raw).slice(0,80)+'）');}
  else{let res;try{res=await fetch(base+'/models',{headers:{'Authorization':'Bearer '+key}});}
    catch(e){throw new Error('连不上。现在这个网页预览会拦住外部接口，要装成 app 之后才能连。');}
    status=res.status;try{raw=await res.text();}catch(e){raw='';}}
  if(status===401||status===403)throw new Error(`服务器拒绝了这把密钥（错误 ${status}）。检查密钥有没有复制完整，是不是这一家的。`);
  if(status===404||status===405){const e=new Error('连上了，但这家不提供模型清单。');e.nolist=true;throw e;}
  if(status<200||status>=300)throw new Error(`服务器返回了错误 ${status}。${String(raw).slice(0,120)}`);
  let j=null;try{j=JSON.parse(raw);}catch(e){}
  const arr=j&&(Array.isArray(j.data)?j.data:Array.isArray(j.models)?j.models:Array.isArray(j)?j:null);
  const ids=arr?[...new Set(arr.map(x=>typeof x==='string'?x:String((x&&(x.id||x.name))||'')).filter(Boolean).map(x=>x.replace(/^models\\//,'')))].sort():[];
  if(!ids.length){const e=new Error('连上了，但这家没有给出模型清单。');e.nolist=true;throw e;}
  return ids;}''')
rep('''  const base=cfg.base.trim().replace(/\\/+$/,'').replace(/\\/chat\\/completions$/,'');
  const body=JSON.stringify(''','''  const base=cleanBase(cfg.base);
  const body=JSON.stringify(''')
rep('''    if(cfg.base.trim()&&cfg.key.trim()&&cfg.model.trim()){try{''','''    if(cfg.base.trim()&&cfg.key.trim()&&cfg.model.trim()){try{''')
rep('''else if(!sampleFn)throw new Error('自己的接口还没填完整，去设置里把地址、密钥、模型名都填上。');''','''else if(!sampleFn)throw new Error('老师还没接上。去设置里选一家服务商，填上密钥，点“连接”，再选一个模型。');''')
cut('function loadCfg(){','let wipeArmed=false;','''let MODELS=[];
function showCur(){$('curModel').textContent=cfg.model?cfg.model:'还没选';}
function renderModels(){const q=$('modelFilter').value.trim().toLowerCase(),box=$('modelList');box.innerHTML='';
  const hit=MODELS.filter(m=>!q||m.toLowerCase().includes(q));
  for(const m of hit){const b=document.createElement('button');b.type='button';b.className='mdl'+(m===cfg.model?' on':'');b.textContent=m;b.dataset.m=m;box.appendChild(b);}
  if(!hit.length){const d=document.createElement('div');d.className='note';d.style.padding='7px 1ch';d.textContent='没有名字里带这几个字的模型。';box.appendChild(d);}}
function syncCfgView(){const custom=cfg.mode==='custom';$('cfgCustom').hidden=!custom;$('testRow').hidden=cfg.mode!=='builtin';
  $('baseField').hidden=cfg.provider!=='custom';}
function loadCfg(){if(NB){$('modeBuiltin').closest('label').hidden=true;$('noteWeb').hidden=true;$('noteApp').hidden=false;}
  const sel=$('provider');if(!sel.options.length)for(const [id,name] of PROVIDERS){const o=document.createElement('option');o.value=id;o.textContent=name;sel.appendChild(o);}
  $('mode'+cfg.mode[0].toUpperCase()+cfg.mode.slice(1)).checked=true;$('autoAI').checked=cfg.auto;
  sel.value=cfg.provider;$('apiBase').value=cfg.customBase||'';$('apiKey').value=cfg.key;$('apiModel').value=cfg.model;
  MODELS=[];$('modelField').hidden=true;$('manualField').hidden=true;$('modelFilter').value='';
  $('connOut').textContent='';$('testOut').textContent='';$('wipeOut').textContent='';showCur();syncCfgView();}
function saveCfg(){const m=document.querySelector('input[name=mode]:checked');cfg.mode=m?m.value:'builtin';cfg.auto=$('autoAI').checked;
  cfg.customBase=cleanBase($('apiBase').value);cfg.keys[cfg.provider]=$('apiKey').value.trim();
  applyProvider();store.set('cfg',cfg);syncCfgView();}
$('btnSet').addEventListener('click',()=>{loadCfg();openSheet('settings');});
/* 换一家服务商：把那一家之前存的密钥和模型拿出来，清掉上一家的模型清单 */
$('provider').addEventListener('change',e=>{e.stopPropagation();cfg.provider=$('provider').value;applyProvider();store.set('cfg',cfg);
  $('apiKey').value=cfg.key;$('apiModel').value=cfg.model;MODELS=[];$('modelField').hidden=true;$('manualField').hidden=true;$('connOut').textContent='';showCur();syncCfgView();});
$('modelFilter').addEventListener('input',e=>{e.stopPropagation();renderModels();});
$('apiModel').addEventListener('input',e=>e.stopPropagation());
$('settings').addEventListener('input',saveCfg);$('settings').addEventListener('change',saveCfg);
async function tryModel(m){cfg.models[cfg.provider]=m;applyProvider();store.set('cfg',cfg);showCur();renderModels();
  const o=$('connOut');o.textContent=`选好了 ${m}，正在用它试着问一句……`;
  try{await callCustom('请只回复两个字：收到');if(cfg.model===m)o.textContent='这个模型能用，已经设好了。';}
  catch(e){if(cfg.model===m)o.textContent='选是选上了，但试着问的时候出错了：'+((e&&e.message)||'没有回应')+' 可能它不是用来聊天的模型，换一个试试。';}}
$('btnConn').addEventListener('click',async()=>{saveCfg();const o=$('connOut');o.textContent='正在连接，向服务商要模型清单……';
  $('modelField').hidden=true;$('manualField').hidden=true;
  try{MODELS=await listModels();$('modelFilter').value='';$('modelFilter').hidden=MODELS.length<=12;renderModels();$('modelField').hidden=false;
    o.textContent=`连上了。这把密钥现在能用 ${MODELS.length} 个模型，点一个。`;}
  catch(e){MODELS=[];o.textContent=(e&&e.message)||'没连上。';if(e&&e.nolist){$('manualField').hidden=false;o.textContent+=' 只能手动填模型名，名字去服务商的网站上查。';}}});
$('modelList').addEventListener('click',e=>{const b=e.target.closest('.mdl');if(b)tryModel(b.dataset.m);});
$('btnManual').addEventListener('click',()=>{const m=$('apiModel').value.trim();if(m)tryModel(m);else $('connOut').textContent='先把模型名填上。';});
$('btnTest').addEventListener('click',async()=>{saveCfg();const o=$('testOut');o.textContent='正在试……';
  try{const {note}=await ask('请只回复两个字：收到',()=>{},new AbortController().signal);o.textContent=note?note:'连上了，老师在。';}
  catch(e){o.textContent=e&&e.code==='not_granted'?'内置老师没有获得许可。':(e&&e.message)||'没连上。';}});
''')
rep('''const cfg=Object.assign({mode:'builtin',auto:true,base:'',key:'',model:''},store.get('cfg',{}));''','''const cfg=Object.assign({mode:'builtin',auto:true,base:'',key:'',model:'',provider:'',customBase:'',keys:null,models:null},store.get('cfg',{}));''')
open(p,'w',encoding='utf8').write(s)
open('/tmp/all.js','w',encoding='utf8').write(s.split('<script>')[1].split('</script>')[0])
