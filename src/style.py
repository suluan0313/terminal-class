import re
p='index.html';s=open(p,encoding='utf8').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:70],s.count(a))
    s=s.replace(a,b)
def cut(a,b,new):
    global s
    i=s.index(a);j=s.index(b,i);s=s[:i]+new+s[j:]
CSS='''<style>
:root{
  /* 布局：整页就是一个黑底终端，没有卡片、色块和圆角。讲解和纠错都是终端里的文字，以 # 开头，像脚本里的注释；
     只用三种颜色表意：绿是提示符和“对了”，黄是报错的译文，蓝是目录。底下固定一排平铺的按键。 */
  color-scheme:dark;
  --bg:#0c0c0c;
  --fg:#d0d0d0;
  --tutor:#9c9c9c;
  --dim:#6e6e6e;
  --hi:#ffffff;
  --ok:#87c38a;
  --warn:#d9b872;
  --dir:#6fa8dc;
  --rule:#262626;
  --key:#161616;
  /* 字号跟着屏幕宽度走：390 宽的手机上正好是 13.5px，小屏不低于 12px，大屏不超过 15px */
  --fs:clamp(12px,3.46vw,15px);
  --pad:clamp(10px,4vw,16px);
  --mono:"JetBrains Mono","Cascadia Mono","Menlo","Consolas","Noto Sans Mono CJK SC","PingFang SC","HarmonyOS Sans SC","MiSans","Microsoft YaHei",monospace;
}
*{box-sizing:border-box}
html,body{height:100%;margin:0}
body{background:var(--bg);color:var(--fg);font-family:var(--mono);font-size:var(--fs);line-height:1.6;-webkit-text-size-adjust:100%}
button,input,textarea{font:inherit;color:inherit}
button{cursor:pointer;-webkit-tap-highlight-color:transparent;background:none;border:0;border-radius:0;padding:0}
:focus-visible{outline:1px solid var(--fg);outline-offset:2px}
code{font:inherit;color:var(--hi);white-space:nowrap}
[hidden]{display:none!important}
.pend{display:none!important}

#app{height:var(--vh,100%);display:flex;flex-direction:column;max-width:760px;margin:0 auto;
  padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}

header{display:flex;align-items:baseline;gap:1.4ch;padding:5px var(--pad) 4px;color:var(--dim)}
#count{color:var(--fg);font-variant-numeric:tabular-nums;white-space:nowrap}
#chap{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
header button{color:var(--dim);padding:3px 0;white-space:nowrap}
header button:active{color:var(--hi)}
.bar{height:1px;background:var(--rule)}
.bar i{display:block;height:100%;width:0;background:var(--dim);transition:width .3s}

#term{flex:1 1 0;min-height:110px;overflow-y:auto;position:relative}
#out{padding:6px var(--pad) 0;white-space:pre-wrap;word-break:break-all}
#out .ps{color:var(--ok)}
#out .err{color:var(--fg)}
#out .d{color:var(--dir)}
#out .sys{color:var(--dim)}
#out .card{white-space:normal;word-break:normal;margin:1.1em 0 .9em;display:flex;flex-direction:column;gap:.3em;color:var(--tutor)}
.card>p,.card>div,.card>h2,.card>.step{display:block;margin:0;padding-left:2ch;text-indent:-2ch}
.card>p::before,.card>div::before,.card>h2::before,.card>.step::before{content:"# ";color:var(--dim)}
.card>.step{color:var(--dim)}
.card>h2{font:inherit;font-weight:600;color:var(--hi)}
.card b{color:var(--fg);font-weight:600}
.card>.todo{color:var(--fg)}
.card>.todo::before{content:"\\2192  ";color:var(--ok)}
.card table{border-collapse:collapse;margin-left:2ch}
.card td{padding:1px 2ch 1px 0;vertical-align:top}
.card td:first-child{white-space:nowrap}
.card .lead{color:var(--ok)}
.card.warn .lead{color:var(--warn)}
.card>.zh{color:var(--warn)}
.card .dim{color:var(--dim)}
.card>.hintline{color:var(--fg)}
.card ul{list-style:none;margin:0;padding:0 0 0 2ch}
.card li{color:var(--dim)}
.card li::before{content:"[ ] "}
.card li.done{color:var(--ok)}
.card li.done::before{content:"[x] "}
.ai .who{color:var(--fg)}
.ai.wait .aitext{color:var(--dim)}

#line{display:flex;flex-wrap:wrap;align-items:center;column-gap:1ch;padding:0 var(--pad) 40px}
#line.busy{opacity:0}
#ps1{color:var(--ok);white-space:nowrap}
#cmd{flex:1;min-width:120px;background:none;border:0;border-radius:0;outline:0;padding:0;line-height:1.6;caret-color:var(--fg)}

#keys{display:grid;grid-template-columns:repeat(5,1fr) 1.25fr;gap:1px;background:var(--rule);border-top:1px solid var(--rule)}
#keys button{height:calc(var(--fs)*2);min-width:0;background:var(--key);color:#a6a6a6;font-size:calc(var(--fs) - 1px)}
#keys button:active{background:#2c2c2c;color:var(--hi)}
#keys .run{grid-column:6;grid-row:1/3;height:auto;color:var(--fg)}

/* 很窄的屏幕：顶栏不显示章节名 */
@media (max-width:345px){#chap{visibility:hidden}}
/* 横屏或平板：按键排成一行，少占高度 */
@media (min-width:600px){#keys{grid-template-columns:repeat(10,1fr) 1.4fr}#keys .run{order:1;grid-column:auto;grid-row:auto}}
/* 屏幕很矮（横屏手机）：留白再收一点 */
@media (max-height:420px){header{padding-top:2px;padding-bottom:2px}#line{padding-bottom:16px}}

#editor{position:fixed;top:0;left:0;right:0;height:var(--vh,100%);z-index:20;background:var(--bg);display:flex;flex-direction:column;
  padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}
.ed-top{display:flex;justify-content:space-between;gap:12px;padding:2px var(--pad);background:var(--fg);color:var(--bg)}
#edText{flex:1;min-height:0;resize:none;border:0;border-radius:0;outline:0;background:none;color:var(--fg);line-height:1.6;padding:8px var(--pad);caret-color:var(--fg)}
.ed-msg{min-height:1.7em;padding:2px var(--pad);color:var(--warn);text-align:center}
.ed-bar{display:grid;grid-template-columns:1fr 1fr;gap:1px;background:var(--rule);border-top:1px solid var(--rule)}
.ed-bar button{height:calc(var(--fs)*2.6);background:var(--key);color:var(--fg)}
.ed-bar button:active{background:#2c2c2c}

.sheet{position:fixed;inset:0;background:rgba(0,0,0,.62);display:flex;justify-content:center;align-items:flex-end;z-index:10}
.sheet .box{background:#121212;border-top:1px solid #3a3a3a;width:100%;max-width:760px;max-height:86%;overflow-y:auto;padding:10px var(--pad) 18px;display:flex;flex-direction:column;gap:12px}
.sheet h3{margin:0;font:inherit;font-weight:600;color:var(--hi);display:flex;justify-content:space-between;align-items:baseline}
.ghost{color:var(--fg);border:1px solid #3a3a3a;padding:5px 1.5ch}
.ghost:active{background:#242424}
.sheet h3 .ghost{border:0;color:var(--dim);padding:3px 0}
.acts{display:flex;flex-wrap:wrap;gap:8px}
#askForm{display:flex;gap:8px}
#askInput{flex:1;min-width:0}
#toc{display:flex;flex-direction:column}
.chap{border-bottom:1px solid var(--rule)}
.chap summary{display:flex;align-items:baseline;gap:1ch;padding:9px 0;cursor:pointer;list-style:none;-webkit-tap-highlight-color:transparent}
.chap summary::-webkit-details-marker{display:none}
.chap summary::before{content:"+";color:var(--dim);flex:none;width:1ch}
.chap[open] summary::before{content:"-"}
.chap .cn{flex:1;color:var(--fg)}
.chap .cc{color:var(--dim);font-variant-numeric:tabular-nums;white-space:nowrap}
.steps{display:flex;flex-direction:column;padding:0 0 8px 2ch}
.steps button{display:flex;gap:1ch;text-align:left;padding:5px 0;color:var(--tutor)}
.steps button .n{color:var(--dim);font-variant-numeric:tabular-nums}
.steps button.done{color:var(--dim)}
.steps button.cur{color:var(--hi)}
.steps button.cur .n{color:var(--ok)}
.field{display:flex;flex-direction:column;gap:4px}
.field label{color:var(--dim)}
input[type=text],input[type=password]{background:var(--bg);border:1px solid #3a3a3a;border-radius:0;padding:7px 1ch;width:100%;outline:0}
input[type=text]:focus,input[type=password]:focus{border-color:var(--fg)}
.radio{display:flex;flex-direction:column;gap:6px}
.radio label,.check{display:flex;gap:1ch;align-items:flex-start;color:var(--fg)}
input[type=radio],input[type=checkbox]{accent-color:#bdbdbd;margin:.35em 0 0}
.note{color:var(--dim);margin:0}
.row{display:flex;gap:1.5ch;flex-wrap:wrap;align-items:center}
#testOut{color:var(--dim)}
.danger{color:var(--warn);border-color:#5a4d2c}
@media (prefers-reduced-motion:reduce){.bar i{transition:none}}
</style>'''
i=s.index('<style>');j=s.index('</style>')+8
s=s[:i]+CSS+s[j:]
rep('''<link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600&family=ZCOOL+XiaoWei&display=swap" rel="stylesheet">''','''<link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600&display=swap" rel="stylesheet">''')
cut('  <header>','  <section id="term"','''  <header>
    <span id="count"></span><span id="chap"></span>
    <button id="btnHelp" type="button">帮助</button>
    <button id="btnList" type="button">目录</button>
    <button id="btnSet" type="button">设置</button>
  </header>
  <div class="bar"><i id="barfill"></i></div>

''')
rep('''<button type="button" data-act="tab">Tab</button>''','''<button type="button" data-act="tab">TAB</button>''')
# 顶栏的写法
rep('''  $('chap').textContent=free?'自由练习':LESSONS[S.i].ch;
  $('count').textContent=free?`${n}/${n}`:`${S.i+1}/${n}`;''','''  $('chap').textContent=free?'自由练习':LESSONS[S.i].ch;
  $('count').textContent=free?`[${n}/${n}]`:`[${S.i+1}/${n}]`;''')
rep('''`<span class="step">[${S.i+1}/${LESSONS.length}] ${esc(L.ch)}</span><h2>''','''`<span class="step">${S.i+1}/${LESSONS.length}  ${esc(L.ch)}</span><h2>''')
# 手指按在屏幕上：字照常往外冒，但页面不再自己往下滑
rep('''function follow(){const o=$('term'),a=S.anchor;if(!a||!a.isConnected)return;''','''function follow(){const o=$('term'),a=S.anchor;if(S.noFollow||!a||!a.isConnected)return;''')
rep('''  if(TW.q.length)return;if(target>o.scrollTop+1)''','''  if(TW.q.length||S.noFollow)return;if(target>o.scrollTop+1)''')
rep('''$('term').addEventListener('click',e=>{if(TW.q.length){flushType();return;}if(!window.getSelection().toString())focusCmd();});''',
'''$('term').addEventListener('click',()=>{if(!window.getSelection().toString())focusCmd();});
for(const ev of ['touchstart','pointerdown','wheel'])$('term').addEventListener(ev,()=>{S.noFollow=true;},{passive:true});''')
rep('''  flushType();S.hold=true;const cmdEl=''','''  flushType();S.noFollow=false;S.hold=true;const cmdEl=''')
rep('''const S={i:0,max:0,fails:0,pdone:0,told:false,''','''const S={i:0,max:0,fails:0,pdone:0,noFollow:false,told:false,''')
rep('''function enter(i,quiet,anchor){''','''function enter(i,quiet,anchor){if(!S.hold)S.noFollow=false;''')
# 老师的回答也一个字一个字往外冒，和讲解一样
cut('async function teacher(','/* ---------- 输入、补全、快捷键 ---------- */','''async function teacher(promptText){stopAI();const ctl=new AbortController();aiCtl=ctl;
  const f=fbEl&&fbEl.isConnected?fbEl:setFb('info','');
  const old=f.querySelector('.ai');if(old)old.remove();
  const box=document.createElement('div');box.className='ai wait';box.innerHTML='<span class="who">老师：</span><span class="aitext">想一下……</span>';f.appendChild(box);
  const body=box.querySelector('.aitext');follow();
  const tw={full:'',shown:0,done:false,tail:''};
  const paint=()=>{body.innerHTML=mdLite(tw.full.slice(0,tw.shown))+(tw.done&&tw.shown>=tw.full.length?tw.tail:'');follow();};
  const timer=setInterval(()=>{if(ctl.signal.aborted){clearInterval(timer);return;}
    const back=tw.full.length-tw.shown;
    if(back>0){box.classList.remove('wait');tw.shown+=calm?back:Math.max(1,Math.ceil(back/90));paint();}
    else if(tw.done){clearInterval(timer);paint();}},16);
  try{const {text,note}=await ask(promptText,t=>{if(t.length>=tw.shown)tw.full=t;},ctl.signal);
    if(ctl.signal.aborted)return;
    if(!text.startsWith(tw.full.slice(0,tw.shown)))tw.shown=0;
    tw.full=text;tw.tail=note?`<br><span class="dim">（${esc(note)}）</span>`:'';tw.done=true;}
  catch(e){clearInterval(timer);if(ctl.signal.aborted||(e&&e.name==='AbortError'))return;
    const code=e&&e.code;if(code==='not_granted')aiDenied=true;box.classList.remove('wait');
    body.textContent=code==='not_granted'?'内置老师没有获得许可，所以这次没法讲。程序提示照常能用。':code==='rate_limited'?'问得太勤了，歇一会儿再问。':(e&&e.message)||'老师这次没连上。';follow();}
  finally{if(aiCtl===ctl)aiCtl=null;}}

''')
rep('''  r.edit=null;r.edited=true;r.saved=saved;S.hold=true;
  try{judge(r,cmdEl);}''','''  r.edit=null;r.edited=true;r.saved=saved;S.hold=true;
  try{if(saved&&r.segs.some(x=>x.cmd==='crontab'))print('crontab: installing new crontab','',true);judge(r,cmdEl);}''')
rep('''`<span class="n">${String(i+1).padStart(2,'0')}</span><span>${esc(LESSONS[i].title)}${i<S.max?'（学过）':''}</span>`''','''`<span class="n">${String(i+1).padStart(2,'0')}</span><span>${esc(LESSONS[i].title)}</span>`''')
rep('''<span class="cc">${cur?'正在学 · ':''}${done}/${g.items.length}</span>''','''<span class="cc">${done}/${g.items.length}</span>''')
open(p,'w',encoding='utf8').write(s)
open('/tmp/all.js','w',encoding='utf8').write(s.split('<script>')[1].split('</script>')[0])
left=[k for k in ['--accent','--panel','--term','--line)','--ink','--mute','--display','--body','.brand','ZCOOL'] if k in s]
print('leftover',left)
