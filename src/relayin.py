p='index.html';s=open(p,encoding='utf8').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:70],s.count(a))
    s=s.replace(a,b)
rep('''  <p class="note">手机上的 app 从外面连不到，所以要靠一个一直开着的“中转站”。把中转站的地址填在这里，app 会把进度、问答记录和笔记同步过去；别的 AI 连中转站，就能知道你学得怎么样。你在终端里敲两个井号（## 加问题），问题会留给外面的 AI，它回答后答案会出现在终端里。</p>
  <div class="field"><label for="relayUrl">中转站地址</label>''','''  <p class="note">别的 AI 要知道你学得怎么样，得有一个“中转站”：app 把进度、问答记录和笔记交给它，别的 AI 通过 MCP 连它。你在终端里敲两个井号（## 加问题），问题会留给外面的 AI，它回答后答案会出现在终端里。</p>
  <div id="innerRelay" hidden>
    <div class="row"><button class="ghost" type="button" id="relayOn">开启内置中转站</button><button class="ghost danger" type="button" id="relayOff" hidden>关掉内置中转站</button></div>
    <p class="note" id="relayInfo"></p>
    <div class="field" id="mcpAddrField" hidden><label for="mcpAddr">给别的 AI 的 MCP 地址（把前面换成你隧道给的网址）</label>
      <input type="text" id="mcpAddr" readonly><div class="row"><button class="ghost" type="button" id="mcpCopy">复制这个地址</button><span id="copyOut" class="note"></span></div></div>
  </div>
  <div class="field"><label for="relayUrl">中转站地址（开了内置的会自动填好；用别处的中转站才要自己填）</label>''')
rep('''/* 两个井号：把问题留给外面连进来的 AI */''','''/* 内置中转站：软件自己当中转站，不用另外装东西。开着的时候通知栏会有一条常驻提示 */
const hasInner=!!(NB&&NB.relayStart);
function innerView(info){$('innerRelay').hidden=!hasInner;if(!hasInner)return;const on=!!(info&&info.running);
  $('relayOn').hidden=on;$('relayOff').hidden=!on;$('mcpAddrField').hidden=!on;
  if(on){$('mcpAddr').value=`https://你的对外网址/mcp/${info.token}`;
    $('relayInfo').textContent=`内置中转站开着，在本机的 ${info.port} 端口。通知栏那条提示别划掉，它是软件能在后台常驻的条件。外面的 AI 要连进来，还需要用隧道把 ${info.port} 端口露出去。`;}
  else $('relayInfo').textContent=info&&info.error?'没开起来：'+info.error+(/BindException|in use/i.test(info.error)?'（8765 端口被别的程序占着，比如之前跑的那个 Python 中转站，先把它停掉。）':''):'还没开。开启后软件自己就是中转站，不用另外装 Python。';}
function innerInfo(){try{return JSON.parse(NB.relayInfo());}catch(e){return {running:false};}}
function innerStart(){let info;try{info=JSON.parse(NB.relayStart());}catch(e){info={running:false,error:String(e&&e.message||e)};}
  if(info.running){const url=`http://127.0.0.1:${info.port}/app/${info.token}`;if(cfg.relay!==url){cfg.relay=url;cfg.relaySent=0;cfg.relayNote=0;}cfg.relayLocal=true;store.set('cfg',cfg);}
  return info;}
if(hasInner){
  $('relayOn').addEventListener('click',async()=>{const info=innerStart();innerView(info);$('relayUrl').value=cfg.relay;linkState();if(!info.running)return;
    $('relayOut').textContent='正在同步……';try{const j=await relaySync();$('relayOut').textContent=j?`同步好了。中转站里现在有 ${j.records} 条记录、${j.notes} 份笔记。`:'';}catch(e){$('relayOut').textContent='开是开了，但同步没成：'+((e&&e.message)||'');}});
  $('relayOff').addEventListener('click',async()=>{if(!await confirmBox('确定关掉内置中转站吗？关掉后别的 AI 就连不进来了。已经存下的记录不会丢，重新开启还在。','关掉'))return;
    try{NB.relayStop();}catch(e){}cfg.relayLocal=false;cfg.relay='';store.set('cfg',cfg);$('relayUrl').value='';$('relayOut').textContent='已经关掉。';innerView({running:false});linkState();});
  $('mcpCopy').addEventListener('click',()=>{try{NB.copy($('mcpAddr').value);$('copyOut').textContent='复制好了。记得把“你的对外网址”换成隧道给的网址。';}catch(e){$('copyOut').textContent='复制没成功，长按上面的地址手动复制。';}});
  if(cfg.relayLocal)innerStart();
}
/* 两个井号：把问题留给外面连进来的 AI */''')
rep('''$('btnLink').addEventListener('click',()=>{$('mcpOn').checked=cfg.mcpOn;$('relayUrl').value=cfg.relay;''','''$('btnLink').addEventListener('click',()=>{innerView(hasInner?innerInfo():null);$('copyOut').textContent='';$('mcpOn').checked=cfg.mcpOn;$('relayUrl').value=cfg.relay;''')
rep('''  if(v!==cfg.relay){cfg.relay=v;cfg.relaySent=0;cfg.relayNote=0;}store.set('cfg',cfg);linkState();''','''  if(v!==cfg.relay){cfg.relay=v;cfg.relaySent=0;cfg.relayNote=0;cfg.relayLocal=false;}store.set('cfg',cfg);linkState();''')
rep('''去“设置”里点“外部连接”填上。只用一个''','''去“设置”里点“外部连接”，开启内置中转站。只用一个''')
open(p,'w',encoding='utf8').write(s)
open('/tmp/all.js','w',encoding='utf8').write(s.split('<script>')[1].split('</script>')[0])
