p='index.html';s=open(p,encoding='utf8').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:70],s.count(a))
    s=s.replace(a,b)
def cut(a,b,new):
    global s
    i=s.index(a);j=s.index(b,i);s=s[:i]+new+s[j:]
cut('function judge(r,cmdEl){','/* ---------- 模型老师 ---------- */','''function judge(r,cmdEl){
  if(!r.edited){
    if(r.clear){TW.q.length=0;$('out').innerHTML='';fbEl=null;}
    if(r.out)print(renderOut(r.out.replace(/\\n$/,'')));
    if(r.err)print(esc(r.err.replace(/\\n$/,'')),'err');
    $('ps1').textContent=prompt();
    if(r.blank)return;
    S.recent.push({line:r.line,out:(r.out+r.err).replace(/[\\x01\\x02]/g,'').slice(0,400)});if(S.recent.length>5)S.recent.shift();
    if(r.edit){openEditor(r,cmdEl);return;}
  }
  if(S.i>=FREE)return;
  const L=LESSONS[S.i];
  const zh=trans(r.err).map(t=>`<div class="zh">译：${esc(t)}</div>`).join('');
  if(L.check(r,sh)){stopAI();
    setFb('ok',`${zh}<div><span class="lead">对了。</span>${L.pass}</div>`);
    enter(S.i+1,false,cmdEl);return;}
  if(L.needs&&L.needs.some(p=>!get(sh.fs,p))){S.fails++;
    setFb('warn','<div><span class="lead">这一步要用的东西不见了。</span>可能是刚才被删掉或挪走了。点右上角“帮助”里的“重来这一步”，我把现场恢复成这一步刚开始的样子。</div>');return;}
  let prog=false;if(L.parts){const n=L.parts(sh).filter(p=>p[1]).length;prog=n>S.pdone;S.pdone=n;}
  const d=diagnose(r,L,sh);$('ps1').textContent=prompt();
  /* 要做好几件事的步骤里，一条命令成功了但整步还没完，不算错 */
  if(d.count&&L.parts&&r.code===0&&!r.notFound&&!d.custom){d.count=false;d.msg=prog?'这一件做好了，接着做下一件。':'';}
  if(!d.count){if(d.msg)setFb('info',`<div>${d.msg}</div>${L.parts?partsHtml(L):''}`);else renderParts(true);return;}
  S.fails++;const level=Math.max(S.hintShown,S.fails-1);S.hintShown=Math.min(level,3);
  const tip=!S.told&&level<1?'<div class="dim">（忘了命令或者看不懂，敲 <code>#</code> 加上你的问题就能问老师，比如 <code># 怎么回上一层</code>。）</div>':'';S.told=true;
  setFb('warn',`${zh}<div>${d.msg}</div>${hintHtml(L,Math.min(level,3))}${L.parts?partsHtml(L):''}${tip}`);
  if(cfg.auto&&aiUsable()&&!d.simple)teacher(buildPrompt('fix',r,d.msg));
}

/* ---------- nano 编辑器 ---------- */
let ED=null;
function edMsg(t){$('edMsg').textContent=t;}
function openEditor(r,cmdEl){const abs=r.edit,n=get(sh.fs,abs);
  ED={abs,r,cmdEl,orig:n&&n.t==='f'?n.s:'',saved:false,sure:false,root:r.segs.some(s=>s.cmd==='nano'&&s.sudo)};
  $('edName').textContent=basename(abs);$('edText').value=ED.orig;$('edExit').textContent='^X 退出';
  edMsg(n?`读入了 ${lines(ED.orig).length} 行`:'新文件');$('editor').hidden=false;
  try{$('edText').focus({preventScroll:true});$('edText').setSelectionRange(ED.orig.length,ED.orig.length);}catch(e){}}
function edSave(){if(!ED)return;let t=$('edText').value;const body=t&&!t.endsWith('\\n')?t+'\\n':t;
  sh.root=ED.root;const e=sh.writeFile(ED.abs,body,false);sh.root=false;
  if(e){edMsg(`[ 写入出错：${e==='Permission denied'?'Permission denied（权限不够，要用 sudo nano 打开才能改）':e} ]`);return;}
  ED.saved=true;ED.orig=t;ED.sure=false;$('edExit').textContent='^X 退出';edMsg(`[ 已写入 ${lines(body).length} 行 ]`);}
function edExit(){if(!ED)return;
  if($('edText').value!==ED.orig&&!ED.sure){ED.sure=true;$('edExit').textContent='^X 不保存就退出';edMsg('改动还没保存。先点“^O 保存”；真不想要这些改动，就再点一次退出。');return;}
  const {r,cmdEl,saved}=ED;ED=null;$('editor').hidden=true;
  r.edit=null;r.edited=true;r.saved=saved;S.hold=true;
  try{judge(r,cmdEl);}finally{S.hold=false;}
  settle(cmdEl.isConnected?cmdEl:$('line'));focusCmd();}
$('edSave').addEventListener('click',edSave);$('edExit').addEventListener('click',edExit);
$('edText').addEventListener('keydown',e=>{if(e.ctrlKey&&(e.key==='o'||e.key==='s')){e.preventDefault();edSave();}else if(e.ctrlKey&&e.key==='x'){e.preventDefault();edExit();}});
$('edText').addEventListener('input',()=>{if(ED&&ED.sure){ED.sure=false;$('edExit').textContent='^X 退出';}});

''')
rep('''  return `<div class="hintline">照着敲：${L.sol.map(s=>`<code>${esc(s)}</code>`).join('，然后 ')}</div>`;}''',
'''  return `<div class="hintline">照着做：${L.solText||L.sol.filter(s=>typeof s==='string').map(s=>`<code>${esc(s)}</code>`).join('，然后 ')}</div>`;}''')
rep('''【参考做法（学生看不到）】${L.sol.join(' ; ')}''','''【参考做法（学生看不到）】${L.sol.filter(s=>typeof s==='string').join(' ; ')}''')
rep('''  S.snap=clone(sh.fs);S.snapCwd=sh.cwd;renderHead();''','''  S.snap=clone(sh.fs);S.snapCwd=sh.cwd;S.pdone=L.parts?L.parts(sh).filter(p=>p[1]).length:0;renderHead();''')
cut("    :print('<h2>全部学完了</h2>","','card lesson');","""    :print('<h2>全部学完了</h2><p>所有课程都走完了。现在终端归你，想敲什么敲什么，搞乱了也没关系。</p><table><tr><td><code>ls</code> <code>cd</code> <code>cat</code></td><td>看和走</td></tr><tr><td><code>mkdir</code> <code>cp</code> <code>mv</code> <code>rm</code> <code>nano</code></td><td>改东西</td></tr><tr><td><code>grep</code> <code>find</code> <code>|</code></td><td>找东西、接管道</td></tr><tr><td><code>chmod</code> <code>sudo</code></td><td>权限</td></tr><tr><td><code>ps</code> <code>top</code> <code>kill</code></td><td>进程</td></tr><tr><td><code>tar</code> <code>df</code> <code>du</code> <code>free</code></td><td>打包、看系统状况</td></tr><tr><td><code>apt</code> <code>ping</code> <code>curl</code></td><td>装软件、查网络</td></tr></table><p>敲 <code>help</code> 能看到全部命令，敲 <code>#</code> 加问题随时问老师。这里学的每一条，在真的 Linux 上都是同样的敲法。回 Termux 里照着再敲一遍，才算真的会了。</p>""")
rep('''function doReset(){if(S.i>=FREE||!S.snap)return;stopAI();sh.fs=clone(S.snap);sh.cwd=S.snapCwd;S.fails=0;''','''function doReset(){if(S.i>=FREE||!S.snap)return;stopAI();sh.fs=clone(S.snap);sh.cwd=S.snapCwd;S.fails=0;const L=LESSONS[S.i];S.pdone=L.parts?L.parts(sh).filter(p=>p[1]).length:0;''')
rep('''<div class="sheet" id="help" hidden>''','''<div id="editor" hidden>
  <div class="ed-top"><span>GNU nano</span><span id="edName"></span></div>
  <textarea id="edText" spellcheck="false" autocapitalize="off" autocorrect="off" autocomplete="off" aria-label="文件内容"></textarea>
  <div class="ed-msg" id="edMsg" role="status"></div>
  <div class="ed-bar"><button type="button" id="edSave">^O 保存</button><button type="button" id="edExit">^X 退出</button></div>
</div>

<div class="sheet" id="help" hidden>''')
rep('''\n.sheet{position:fixed''','''
#editor{position:fixed;top:0;left:0;right:0;height:var(--vh,100%);z-index:20;background:var(--term);display:flex;flex-direction:column;font-family:var(--mono);font-size:var(--fs);
  padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}
.ed-top{display:flex;justify-content:space-between;gap:12px;padding:3px clamp(10px,4vw,16px);background:var(--ink);color:var(--term)}
#edText{flex:1;min-height:0;resize:none;border:0;outline:0;background:none;color:var(--ink);font:inherit;line-height:1.55;padding:8px clamp(10px,4vw,16px);caret-color:var(--accent)}
.ed-msg{min-height:1.6em;padding:2px clamp(10px,4vw,16px);color:var(--warn);text-align:center}
.ed-bar{display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:4px clamp(8px,3vw,12px) 6px;border-top:1px solid var(--line)}
.ed-bar button{height:calc(var(--fs)*2.2);border:1px solid var(--line);border-radius:6px;background:none;color:var(--ink);font:inherit}
.ed-bar button:active{background:var(--line)}

.sheet{position:fixed''')
rep('''const S={i:0,max:0,fails:0,told:false,''','''const S={i:0,max:0,fails:0,pdone:0,told:false,''')
open(p,'w',encoding='utf8').write(s)
open('/tmp/all.js','w',encoding='utf8').write(s.split('<script>')[1].split('</script>')[0])
