p='index.html';s=open(p,encoding='utf8').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:70],s.count(a))
    s=s.replace(a,b)
rep('''      <input type="text" id="mcpAddr" readonly><div class="row"><button class="ghost" type="button" id="mcpCopy">复制这个地址</button><span id="copyOut" class="note"></span></div></div>
  </div>''','''      <input type="text" id="mcpAddr" readonly><div class="row"><button class="ghost" type="button" id="mcpCopy">复制这个地址</button><span id="copyOut" class="note"></span></div></div>
    <div id="bgBox" hidden>
      <div class="sec">后台常驻</div>
      <p class="note">中转站要一直开着，就得让系统别把这个软件关掉。下面是检测到的状态。</p>
      <ul id="bgList"></ul>
      <div class="row"><button class="ghost" type="button" id="bgBtn">一键开启后台常驻</button><button class="ghost" type="button" id="bgApp">打开系统里这个软件的设置页</button></div>
      <p class="note" id="bgOut" role="status"></p>
      <p class="note">有些手机（小米、红米、OPPO、一加、vivo、华为、荣耀等）另外还有自己的“自启动”“后台运行”“省电策略”开关。那些开关系统不让软件检测，也不让软件代开，要点“打开系统里这个软件的设置页”进去手动打开。</p>
    </div>
  </div>''')
rep('''.mrow{border-bottom:1px solid var(--rule);padding:8px 0;''','''#bgBox{display:flex;flex-direction:column;gap:10px}
#bgList{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:2px}
#bgList li{color:var(--warn)}
#bgList li::before{content:"[ ] "}
#bgList li.done{color:var(--ok)}
#bgList li.done::before{content:"[x] "}
.mrow{border-bottom:1px solid var(--rule);padding:8px 0;''')
rep('''/* 两个井号：把问题留给外面连进来的 AI */''','''/* 后台常驻：检测两个条件，能一键开就一键开，不能就跳到对应的系统设置页 */
const hasBg=!!(NB&&NB.bgStatus&&NB.bgRequest);
function bgRead(){try{return JSON.parse(NB.bgStatus());}catch(e){return {};}}
function bgView(){$('bgBox').hidden=!hasBg;if(!hasBg)return null;const st=bgRead(),ul=$('bgList');ul.innerHTML='';
  const add=(ok,yes,no)=>{const li=document.createElement('li');li.textContent=ok?yes:no;if(ok)li.className='done';ul.appendChild(li);};
  add(!!st.battery,'电池优化：已经放行，系统不会为了省电把它关掉','电池优化：还在限制，放到后台一阵子可能被关掉');
  add(!!st.notify,'通知：已经允许，常驻提示能显示','通知：还没允许，常驻提示显示不出来，后台更容易被关');
  $('bgBtn').textContent=st.battery&&st.notify?'再检测一次':'一键开启后台常驻';return st;}
if(hasBg){
  const BG_MSG={'battery-dialog':'系统弹出了一个确认窗口，点“允许”就行。回来后这里会自动更新。',
    'battery-list':'这台手机不支持直接弹窗，已经打开电池优化的列表：找到“终端小课”，改成“不优化”或“不限制”。',
    'details':'这台手机不支持一键开启，已经打开这个软件的设置页：在“电池”或“耗电”里改成不限制，通知也在这里开。',
    'notify-settings':'电池那一项已经好了。现在打开的是通知设置，把“允许通知”打开。',
    'fail':'这台手机打不开对应的设置页。只能手动去系统设置里找到“终端小课”，把后台和电池的限制关掉。'};
  $('bgBtn').addEventListener('click',()=>{const before=bgRead();
    if(before.battery&&before.notify){bgView();$('bgOut').textContent='两项都开好了，不用再点。';return;}
    let r='fail';try{r=NB.bgRequest();}catch(e){}
    $('bgOut').textContent=r==='done'?'两项都开好了。':(BG_MSG[r]||BG_MSG.fail);});
  $('bgApp').addEventListener('click',()=>{let ok=false;try{ok=NB.openAppSettings();}catch(e){}
    $('bgOut').textContent=ok?'已经打开这个软件的设置页。找“自启动”“后台运行”“电池”这几项，都改成允许或不限制。':'打不开设置页，只能手动去系统设置里找。';});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!$('linkSheet').hidden){const st=bgView();if(st&&st.battery&&st.notify)$('bgOut').textContent='两项都开好了。';}});
}
/* 两个井号：把问题留给外面连进来的 AI */''')
rep('''$('btnLink').addEventListener('click',()=>{innerView(hasInner?innerInfo():null);''','''$('btnLink').addEventListener('click',()=>{innerView(hasInner?innerInfo():null);bgView();$('bgOut').textContent='';''')
open(p,'w',encoding='utf8').write(s)
open('/tmp/all.js','w',encoding='utf8').write(s.split('<script>')[1].split('</script>')[0])
