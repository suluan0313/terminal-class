p='index.html';s=open(p,encoding='utf8').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:70],s.count(a))
    s=s.replace(a,b)
# ---- 字号可以用两根手指缩放 ----
# 缩放只作用在终端窗口（和 nano 编辑区）里的字，顶栏和底部按键保持不变
rep('''#term{flex:1 1 0;min-height:110px;overflow-y:auto;position:relative}''','''#term{flex:1 1 0;min-height:110px;overflow-y:auto;position:relative;font-size:calc(var(--fs)*var(--zoom,1))}''')
rep('''#edText{flex:1;min-height:0;resize:none;''','''#edText{font-size:calc(var(--fs)*var(--zoom,1));flex:1;min-height:0;resize:none;''')
rep('''html,body{height:100%;margin:0}''','''html,body{height:100%;margin:0;touch-action:pan-x pan-y}''')
# ---- 输入行：平时跟在内容后面；内容往上翻走了，它就贴在屏幕底边，不用为了看见它把页面拽回去 ----
rep('''#line{display:flex;flex-wrap:wrap;align-items:center;column-gap:1ch;padding:0 var(--pad) 40px}''','''#line{display:flex;flex-wrap:wrap;align-items:center;column-gap:1ch;padding:0 var(--pad);position:sticky;bottom:0;background:var(--bg)}
#line.stuck{padding-top:3px;padding-bottom:3px;box-shadow:0 -1px 0 var(--rule)}
#term::after{content:"";display:block;height:40px}''')
rep('''@media (max-height:420px){header{padding-top:2px;padding-bottom:2px}#line{padding-bottom:16px}}''','''@media (max-height:420px){header{padding-top:2px;padding-bottom:2px}#term::after{height:16px}}''')
rep('''window.addEventListener('resize',toEnd);''','''/* 记住现在是不是停在最底下。只有本来就在底下，键盘弹出来时才跟到底；停在中间看东西的时候不动 */
let atEnd=true;
function watchEnd(){const o=$('term'),gap=o.scrollHeight-o.scrollTop-o.clientHeight;atEnd=gap<56;$('line').classList.toggle('stuck',gap>44);}
$('term').addEventListener('scroll',watchEnd,{passive:true});
window.addEventListener('resize',()=>{if(atEnd)toEnd();});
/* 两根手指捏合或张开：改字号，整个界面跟着一起变 */
let zoom=1,pinch=null;
function setZoom(z,save){zoom=Math.min(2.2,Math.max(0.7,z||1));const o=$('term'),ratio=o.scrollHeight?o.scrollTop/o.scrollHeight:0;
  document.documentElement.style.setProperty('--zoom',zoom.toFixed(3));o.scrollTop=ratio*o.scrollHeight;
  $('zoomVal').textContent=Math.round(zoom*100)+'%';if(save)store.set('zoom',zoom);watchEnd();}
const span=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
document.addEventListener('touchstart',e=>{if(e.touches.length===2)pinch={d:span(e.touches)||1,z:zoom};},{passive:true});
document.addEventListener('touchmove',e=>{if(pinch&&e.touches.length===2){e.preventDefault();setZoom(pinch.z*span(e.touches)/pinch.d);}},{passive:false});
document.addEventListener('touchend',e=>{if(pinch&&e.touches.length<2){pinch=null;store.set('zoom',zoom);}});
document.addEventListener('touchcancel',()=>{if(pinch){pinch=null;store.set('zoom',zoom);}});
$('zoomOut').addEventListener('click',()=>setZoom(zoom-0.1,true));
$('zoomIn').addEventListener('click',()=>setZoom(zoom+0.1,true));
$('zoomReset').addEventListener('click',()=>setZoom(1,true));
setZoom(+store.get('zoom',1));''')
rep('''if(!first)toEnd();first=false;''','''if(!first&&atEnd)toEnd();first=false;''')
rep('''  <label class="check"><input type="checkbox" id="autoAI">''','''  <div class="field"><label>终端里的字号（两根手指在终端上捏合、张开也能调；顶栏和按键不跟着变）</label>
    <div class="row"><button class="ghost" type="button" id="zoomOut">小一点</button><button class="ghost" type="button" id="zoomIn">大一点</button><button class="ghost" type="button" id="zoomReset">恢复默认</button><span id="zoomVal" class="note"></span></div></div>
  <label class="check"><input type="checkbox" id="autoAI">''')
open(p,'w',encoding='utf8').write(s)
open('/tmp/all.js','w',encoding='utf8').write(s.split('<script>')[1].split('</script>')[0])
