p='index.html';s=open(p,encoding='utf8').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:70],s.count(a))
    s=s.replace(a,b)
rep('''const TEACHER_SYS=`''','''const TEACHER_SYS_DEFAULT=`''')
rep('''- 不要用“很好的问题”“别担心”“加油”这类客套话开头或结尾。`;''','''- 不要用“很好的问题”“别担心”“加油”这类客套话开头或结尾。`;
/* 实际用的那一份：你改过就用你改的，没改过就用上面这份默认的 */
let TEACHER_SYS=(()=>{const v=store.get('sys',null);return typeof v==='string'&&v.trim()?v:TEACHER_SYS_DEFAULT;})();''')
rep('''  <div class="row" id="testRow">''','''  <div class="row" id="sysRow"><button class="ghost" type="button" id="btnSys">查看给老师的提示词</button><span id="sysState" class="note"></span></div>
  <div class="row" id="testRow">''')
rep('''<script>
/*CORE-START*/''','''<div class="sheet" id="sysSheet" hidden><div class="box">
  <h3>给老师的提示词 <button class="ghost" type="button" data-close>关闭</button></h3>
  <p class="note">每次问老师，这段话都会先交给模型，决定它怎么教你。现在只能看，想改要先点“修改”。</p>
  <textarea id="sysText" readonly spellcheck="false" autocapitalize="off" autocorrect="off" aria-label="提示词内容"></textarea>
  <div class="row"><button class="ghost" type="button" id="sysEdit">修改</button><button class="ghost" type="button" id="sysSave" hidden>保存</button><button class="ghost" type="button" id="sysCancel" hidden>不改了</button><button class="ghost danger" type="button" id="sysReset">恢复默认</button></div>
  <p class="note" id="sysOut" role="status"></p>
</div></div>

<div class="sheet center" id="confirm" hidden><div class="box small" role="alertdialog" aria-labelledby="confirmMsg">
  <p id="confirmMsg"></p>
  <div class="row"><button class="ghost" type="button" id="confirmYes">确定</button><button class="ghost" type="button" id="confirmNo">取消</button></div>
</div></div>

<script>
/*CORE-START*/''')
rep('''#cfgCustom{display:flex;flex-direction:column;gap:12px}''','''#cfgCustom{display:flex;flex-direction:column;gap:12px}
#sysText{width:100%;height:46vh;resize:none;background:var(--bg);color:var(--tutor);border:1px solid #3a3a3a;border-radius:0;outline:0;padding:8px 1ch;line-height:1.6}
#sysText:not([readonly]){color:var(--fg);border-color:var(--fg)}
.sheet.center{align-items:center;z-index:30}
.sheet .box.small{width:86%;max-width:340px;border:1px solid #4a4a4a;padding:16px var(--pad)}
.box.small p{margin:0;color:var(--fg)}
.box.small .row{justify-content:flex-end}''')
rep('''let wipeArmed=false;''','''/* 一个小窗口：做不能随手撤销的事之前，先问一句 */
let confirmDone=null;
function confirmBox(msg,yes){$('confirmMsg').textContent=msg;$('confirmYes').textContent=yes||'确定';$('confirm').hidden=false;
  return new Promise(res=>{confirmDone=v=>{confirmDone=null;$('confirm').hidden=true;res(v);};});}
$('confirmYes').addEventListener('click',()=>confirmDone&&confirmDone(true));
$('confirmNo').addEventListener('click',()=>confirmDone&&confirmDone(false));
$('confirm').addEventListener('click',e=>{if(e.target===$('confirm')&&confirmDone)confirmDone(false);});
/* 提示词：默认只读；修改、保存、恢复默认都要先在小窗口里确认 */
const sysIsCustom=()=>TEACHER_SYS!==TEACHER_SYS_DEFAULT;
function sysMode(editing){$('sysText').readOnly=!editing;$('sysEdit').hidden=editing;$('sysSave').hidden=!editing;$('sysCancel').hidden=!editing;$('sysReset').hidden=editing||!sysIsCustom();}
function sysShow(msg){$('sysText').value=TEACHER_SYS;sysMode(false);$('sysOut').textContent=msg||(sysIsCustom()?'现在用的是你改过的版本。':'现在用的是默认版本。');
  $('sysState').textContent=sysIsCustom()?'（你改过）':'';}
$('btnSys').addEventListener('click',()=>{sysShow();openSheet('sysSheet');$('sysText').scrollTop=0;});
$('sysEdit').addEventListener('click',async()=>{
  if(!await confirmBox('要修改给老师的提示词吗？这段话决定老师怎么教你，改得不合适它可能讲不好。改坏了可以随时恢复默认。','开始修改'))return;
  sysMode(true);$('sysOut').textContent='可以改了。改完点“保存”才会生效。';try{$('sysText').focus({preventScroll:true});}catch(e){}});
$('sysCancel').addEventListener('click',()=>sysShow('没有改动。'));
$('sysSave').addEventListener('click',async()=>{const v=$('sysText').value;
  if(!v.trim()){$('sysOut').textContent='提示词不能是空的。想回到原样，点“不改了”，或者保存后再恢复默认。';return;}
  if(v===TEACHER_SYS){sysShow('内容没有变化，不用保存。');return;}
  if(!await confirmBox('确定用你改的这一版替换现在的提示词吗？从下一次问老师开始生效。','保存'))return;
  TEACHER_SYS=v;if(v===TEACHER_SYS_DEFAULT)store.set('sys',null);else store.set('sys',v);S.qa=[];sysShow('保存好了，下一次问老师就按这一版来。');});
$('sysReset').addEventListener('click',async()=>{
  if(!await confirmBox('确定恢复成默认的提示词吗？你改过的那一版会被丢掉，找不回来。','恢复默认'))return;
  TEACHER_SYS=TEACHER_SYS_DEFAULT;store.set('sys',null);S.qa=[];sysShow('已经恢复成默认的提示词。');});
let wipeArmed=false;''')
rep('''window.__back=()=>{if(ED){edExit();return true;}for(const id of ['settings','drawer','help'])''','''window.__back=()=>{if(confirmDone){confirmDone(false);return true;}if(ED){edExit();return true;}for(const id of ['sysSheet','settings','drawer','help'])''')
rep('''function syncCfgView(){const custom=cfg.mode==='custom';$('cfgCustom').hidden=!custom;$('testRow').hidden=cfg.mode!=='builtin';''','''function syncCfgView(){const custom=cfg.mode==='custom';$('cfgCustom').hidden=!custom;$('testRow').hidden=cfg.mode!=='builtin';$('sysRow').hidden=cfg.mode==='off';$('sysState').textContent=sysIsCustom()?'（你改过）':'';''')
# 小窗口和提示词页不要被“点空白处关闭”的通用规则直接关掉而丢了状态
rep('''document.querySelectorAll('.sheet').forEach(s=>s.addEventListener('click',e=>{if(e.target===s||e.target.closest('[data-close]'))s.hidden=true;}));''','''document.querySelectorAll('.sheet').forEach(s=>{if(s.id==='confirm')return;s.addEventListener('click',e=>{if(e.target===s||e.target.closest('[data-close]'))s.hidden=true;});});''')
open(p,'w',encoding='utf8').write(s)
open('/tmp/all.js','w',encoding='utf8').write(s.split('<script>')[1].split('</script>')[0])
