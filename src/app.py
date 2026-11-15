p='index.html';s=open(p,encoding='utf8').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:70],s.count(a))
    s=s.replace(a,b)
def cut(a,b,new):
    global s
    i=s.index(a);j=s.index(b,i);s=s[:i]+new+s[j:]
cut('async function callCustom(','async function ask(','''/* 装成 app 以后，外壳会提供 NativeBridge：请求由手机系统直接发出去，不受网页跨域限制 */
const NB=window.NativeBridge||null;let nbSeq=0;const nbWait={};
window.__nativeResp=(id,status,text)=>{const f=nbWait[id];if(f){delete nbWait[id];f(status,text);}};
function nativePost(url,key,body,signal){return new Promise((res,rej)=>{const id='r'+(++nbSeq);
  nbWait[id]=(status,text)=>res({status,text});
  if(signal)signal.addEventListener('abort',()=>{delete nbWait[id];const e=new Error('aborted');e.name='AbortError';rej(e);});
  NB.post(id,url,key,body);});}
async function callCustom(promptText,signal){
  const base=cfg.base.trim().replace(/\\/+$/,'').replace(/\\/chat\\/completions$/,'');
  const body=JSON.stringify({model:cfg.model.trim(),messages:[{role:'user',content:promptText}],temperature:0.4});
  let status,raw;
  if(NB){const r=await nativePost(base+'/chat/completions',cfg.key.trim(),body,signal);status=r.status;raw=r.text;
    if(status<0)throw new Error('连不上这个地址。检查接口地址有没有写对，现在有没有网。（'+String(raw).slice(0,80)+'）');}
  else{let res;
    try{res=await fetch(base+'/chat/completions',{method:'POST',signal,headers:{'Content-Type':'application/json','Authorization':'Bearer '+cfg.key.trim()},body});}
    catch(e){if(e&&e.name==='AbortError')throw e;throw new Error('连不上这个地址。现在这个网页预览会拦住外部接口，装成 app 之后才能用自己的接口。');}
    status=res.status;try{raw=await res.text();}catch(e){raw='';}}
  if(status<200||status>=300)throw new Error(`接口返回了错误 ${status}。${status===401?'多半是密钥不对。':status===404?'多半是地址或模型名不对。':status===402?'多半是账户余额不够。':''}${String(raw).slice(0,160)}`);
  let j=null;try{j=JSON.parse(raw);}catch(e){}
  const text=j&&j.choices&&j.choices[0]&&j.choices[0].message&&j.choices[0].message.content;
  if(!text)throw new Error('接口有回应，但格式不是通用的那种，读不出内容。');return text;}
''')
rep('''function loadCfg(){''','''function loadCfg(){if(NB){$('modeBuiltin').closest('label').hidden=true;$('noteWeb').hidden=true;$('noteApp').hidden=false;}
  ''')
rep('''const cfg=Object.assign({mode:'builtin',auto:true,base:'',key:'',model:''},store.get('cfg',{}));''','''const cfg=Object.assign({mode:'builtin',auto:true,base:'',key:'',model:''},store.get('cfg',{}));
if(window.NativeBridge&&cfg.mode==='builtin')cfg.mode='custom';''')
i=s.index('<p class="note">接口用的是通用格式');j=s.index('</p>',i)+4
s=s[:i]+'''<p class="note" id="noteWeb">接口用的是通用格式（地址后面接 /chat/completions），大多数厂商都认。密钥只存在这台手机的浏览器里。注意：现在这个网页预览会拦住外部接口，自己的接口要装成 app 之后才连得上；连不上时会自动换回内置老师。</p>
  <p class="note" id="noteApp" hidden>接口用的是通用格式（地址后面接 /chat/completions），大多数厂商都认，比如 DeepSeek 填 https://api.deepseek.com/v1。密钥只存在这台手机里，不会传到别处。教程和终端完全离线可用，只有问老师的时候才需要联网。</p>'''+s[j:]
rep('''/* ---------- 启动 ---------- */''','''/* 安卓的返回键：有弹出来的东西就先关掉它，没有才退出 */
window.__back=()=>{if(ED){edExit();return true;}for(const id of ['settings','drawer','help'])if(!$(id).hidden){$(id).hidden=true;return true;}return false;};
/* ---------- 启动 ---------- */''')
open(p,'w',encoding='utf8').write(s)
open('/tmp/all.js','w',encoding='utf8').write(s.split('<script>')[1].split('</script>')[0])
