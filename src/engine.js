const HOME='/home/you';
const D=(c={},m=0o755,o='you')=>({t:'d',c,m,o});
const F=(s='',m=0o644,o='you')=>({t:'f',s,m,o});
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
function chownR(n,o){n.o=o;if(n.t==='d')for(const k of Object.keys(n.c))chownR(n.c[k],o);}
function newFS(){
  const home=D({
    'hello.txt':F('你好呀，欢迎来到终端。\n这里没有图标，只有文字，但它什么都能做。\n'),
    '.secret':F('被你发现了。名字以点开头的文件，平时是藏起来的。\n'),
    '.bashrc':F('# 这个文件里的命令，每次打开终端都会自动执行一遍\n'),
    documents:D({'shopping.txt':F('牛奶\n鸡蛋\n猫粮\n'),'diary.txt':F('今天开始学 Linux。\n')}),
    pictures:D({'cat.png':F('（这是一张图片，终端里直接看不了）\n')}),
    music:D({})
  });
  const root=D({
    home:D({you:home}),
    etc:D({hostname:F('xiaowo\n'),'os-release':F('NAME="XiaoWo Linux"\nVERSION="1.0"\n'),
      passwd:F('root:x:0:0:root:/root:/bin/bash\nyou:x:1000:1000::/home/you:/bin/bash\n'),
      shadow:F('root:$6$Xk1v9:19000:0:99999:7:::\nyou:$6$a9Qm2:19000:0:99999:7:::\n',0o640)}),
    tmp:D({},0o777),
    var:D({log:D({syslog:F('Nov 15 16:00:01 xiaowo systemd: Started.\n')}),spool:D({cron:D({},0o777)})}),
    dev:D({null:F('',0o666)}),
    bin:D({}),usr:D({bin:D({})}),root:D({},0o700)
  });
  chownR(root,'root');chownR(home,'you');return root;
}
function clone(n){const c=n.t==='f'?F(n.s,n.m,n.o):D(Object.fromEntries(Object.keys(n.c).map(k=>[k,clone(n.c[k])])),n.m,n.o);
  if(n.tar)c.tar=n.tar.map(e=>({name:e.name,node:clone(e.node)}));return c;}
function norm(cwd,p){
  if(p==='~')p=HOME;else if(p.startsWith('~/'))p=HOME+p.slice(1);
  const parts=(p.startsWith('/')?p:cwd+'/'+p).split('/'),out=[];
  for(const s of parts){if(!s||s==='.')continue;if(s==='..')out.pop();else out.push(s);}
  return '/'+out.join('/');
}
function get(fs,abs){let n=fs;if(abs==='/')return n;for(const s of abs.slice(1).split('/')){if(!n||n.t!=='d'||!own(n.c,s))return null;n=n.c[s];}return n;}
const dirname=a=>{const i=a.lastIndexOf('/');return i<=0?'/':a.slice(0,i);};
const basename=a=>a.slice(a.lastIndexOf('/')+1);
const E=(m,code=1)=>({out:'',err:m+'\n',code});
const OK=(out='')=>({out,err:'',code:0});
const can=(sh,n,bit)=>sh.root||!!(((n.o==='you'?n.m>>6:n.m)&7)&bit);
function opts(args,allowed){const o={},rest=[];let bad=null,end=false;
  for(const a of args){if(!end&&a==='--'){end=true;continue;}
    if(!end&&a.length>1&&a[0]==='-'){for(const ch of a.slice(1)){if(allowed.includes(ch))o[ch]=true;else bad=bad||ch;}}
    else rest.push(a);}
  return {o,rest,bad};}
function tokenize(line,sh){const toks=[];let cur='',q=null,has=false,glob=false,qglob=false;
  const push=()=>{if(cur||has)toks.push({v:cur,glob:glob&&!qglob});cur='';has=false;glob=false;qglob=false;};
  for(let i=0;i<line.length;i++){const ch=line[i];
    if(q==="'"){if(ch==="'")q=null;else{cur+=ch;if(ch==='*'||ch==='?')qglob=true;}continue;}
    if(ch==='$'&&sh){const rest=line.slice(i+1);let m;
      if((m=rest.match(/^\{([A-Za-z_]\w*)\}/))||(m=rest.match(/^([A-Za-z_]\w*)/))){cur+=sh.getVar(m[1]);i+=m[0].length;continue;}
      if(rest[0]==='?'){cur+=String(sh.last);i++;continue;}
      cur+=ch;continue;}
    if(q==='"'){if(ch==='"')q=null;else if(ch==='\\'&&'"\\$'.includes(line[i+1]||'\n'))cur+=line[++i];else{cur+=ch;if(ch==='*'||ch==='?')qglob=true;}continue;}
    if(ch==='\\'&&i+1<line.length){const n=line[++i];cur+=n;has=true;if(n==='*'||n==='?')qglob=true;continue;}
    if(ch==='"'||ch==="'"){q=ch;has=true;continue;}
    if(ch===' '||ch==='\t'){push();continue;}
    if(ch==='#'&&!cur&&!has)break;
    if(ch==='|'){push();if(line[i+1]==='|'){toks.push({op:'||'});i++;}else toks.push({op:'|'});continue;}
    if(ch==='&'){push();if(line[i+1]==='&'){toks.push({op:'&&'});i++;}else if(line[i+1]==='>'){toks.push({op:'&>'});i++;}else toks.push({op:'&'});continue;}
    if(ch==='2'&&!cur&&!has&&line[i+1]==='>'){
      if(line.slice(i,i+4)==='2>&1'){toks.push({op:'2>&1'});i+=3;}else if(line[i+2]==='>'){toks.push({op:'2>>'});i+=2;}else{toks.push({op:'2>'});i+=1;}continue;}
    if(ch===';'){push();toks.push({op:';'});continue;}
    if(ch==='>'){push();if(line[i+1]==='>'){toks.push({op:'>>'});i++;}else toks.push({op:'>'});continue;}
    if(ch==='*'||ch==='?')glob=true;
    cur+=ch;}
  if(q)return {error:'引号没有成对出现'};
  push();return {toks};}
function globRe(p){return new RegExp('^'+p.replace(/[.+^${}()|[\]\\]/g,'\\$&').replace(/\*/g,'.*').replace(/\?/g,'.')+'$');}
function expandGlob(sh,pat){let p=pat;if(p==='~'||p.startsWith('~/'))p=HOME+p.slice(1);
  const isAbs=p.startsWith('/');let cands=[{text:isAbs?'':null,abs:isAbs?'/':sh.cwd}];
  for(const seg of p.split('/').filter(Boolean)){const next=[],g=/[*?]/.test(seg);
    for(const c of cands){const n=get(sh.fs,c.abs);if(!n||n.t!=='d')continue;
      const join=name=>({text:c.text===null?name:c.text+'/'+name,abs:norm(c.abs,name)});
      if(!g){if(seg==='.'||seg==='..'||own(n.c,seg))next.push(join(seg));}
      else{const re=globRe(seg);for(const k of Object.keys(n.c).sort())if(re.test(k)&&(seg[0]==='.'||k[0]!=='.'))next.push(join(k));}}
    cands=next;if(!cands.length)break;}
  return cands.length?cands.map(c=>c.text):[pat];}
function size(s){let n=0;for(const ch of s){const c=ch.codePointAt(0);n+=c<0x80?1:c<0x800?2:c<0x10000?3:4;}return n;}
function sizeOf(n){return n.t==='f'?size(n.s):4096+Object.keys(n.c).reduce((a,k)=>a+sizeOf(n.c[k]),0);}
const human=b=>{const k=b/1024;return k<1?'4.0K':k<10?k.toFixed(1)+'K':k<1024?Math.round(k)+'K':(k/1024).toFixed(1)+'M';};
const rwx=m=>[6,3,0].map(s=>{const b=(m>>s)&7;return (b&4?'r':'-')+(b&2?'w':'-')+(b&1?'x':'-');}).join('');
function longLine(name,e){const d=e.t==='d';return `${d?'d':'-'}${rwx(e.m)} ${d?2:1} ${e.o.padEnd(4)} ${e.o.padEnd(4)} ${String(d?4096:size(e.s)).padStart(5)} Nov 15 16:05 ${name}`;}
function lines(s){const a=s.split('\n');if(a[a.length-1]==='')a.pop();return a;}
function readInputs(sh,name,files,stdin){
  if(!files.length)return {parts:[{name:'',s:stdin}],err:'',code:0};
  const parts=[];let err='',code=0;
  for(const f of files){const n=get(sh.fs,norm(sh.cwd,f));
    if(!n){err+=`${name}: ${f}: No such file or directory\n`;code=1;}
    else if(n.t==='d'){err+=`${name}: ${f}: Is a directory\n`;code=1;}
    else if(!can(sh,n,4)){err+=`${name}: ${f}: Permission denied\n`;code=1;}
    else parts.push({name:f,s:n.s});}
  return {parts,err,code};}
const MAN={pwd:'显示当前所在的目录',ls:'列出目录里的东西。-l 详细，-a 连隐藏的也列',cd:'换到别的目录。不带参数回主目录',cat:'把文件内容打在屏幕上',
  mkdir:'建目录。-p 连上级目录一起建',touch:'建一个空文件',echo:'把后面的字原样打出来',cp:'复制。复制目录要加 -r',mv:'移动或改名',rm:'删除文件。-r 删目录',
  rmdir:'删除空目录',head:'看文件开头几行，-n 指定行数',tail:'看文件末尾几行，-n 指定行数',grep:'在文件里找包含某些字的行。-n 显示行号，-i 不分大小写',
  wc:'数行数、词数、字节数。-l 只数行',sort:'把各行排序',uniq:'合并相邻的重复行，-c 顺便数次数',find:'在目录树里找文件。-name 按名字，-type 按类型',
  chmod:'改权限，比如 chmod +x 文件 或 chmod 600 文件',sudo:'用管理员（root）身份执行后面的命令',which:'查一条命令的程序放在哪',env:'列出所有环境变量',
  export:'把变量变成环境变量',ps:'看正在运行的进程，ps aux 看全部',top:'按占用排序看进程',kill:'结束一个进程，后面跟进程号',jobs:'看自己放到后台的任务',
  sleep:'什么都不干，等上若干秒',tar:'打包和解包。-czf 打包压缩，-xzf 解开，-tf 看里面有什么',df:'看磁盘还剩多少空间，-h 用人看得懂的单位',
  du:'看文件或目录占了多少空间，常用 du -sh',free:'看内存用了多少，-h 用人看得懂的单位',uname:'看系统信息，-a 全部',uptime:'看开机多久了、负载多少',
  apt:'装软件、卸软件、更新软件清单（Termux 里对应的是 pkg）',nano:'一个简单的文本编辑器',ping:'测试能不能连到一台机器',curl:'抓取一个网址的内容，-I 只看响应头',
  ip:'看网络配置，ip a 看地址',history:'列出敲过的命令',clear:'清屏',whoami:'显示当前用户名',hostname:'显示机器名',date:'显示日期时间',man:'看一条命令的说明',
  tree:'用树状图显示目录结构（要先安装）',cut:'按分隔符把每行切开，只取其中几段。-d 指定分隔符，-f 指定第几段',
  alias:'给一长串命令起个短名字',unalias:'删掉一个别名',source:'在当前终端里执行一个文件里的命令，常用来让配置立刻生效',id:'显示你是谁、属于哪些组',
  chown:'改文件的主人，要用 sudo',systemctl:'管理系统服务：status 看状态，start 启动，stop 停止，restart 重启，enable 开机自启',
  journalctl:'看系统服务的日志，-u 指定服务',ss:'看这台机器开着哪些端口，常用 ss -tln',crontab:'管理定时任务：-l 查看，-e 编辑',less:'一页页地看长文件'};
const PKG={tree:'2.1.0-1',htop:'3.2.2-2'};
const HOSTS={'example.com':'93.184.216.34','localhost':'127.0.0.1','127.0.0.1':'127.0.0.1','8.8.8.8':'8.8.8.8','xiaowo':'127.0.1.1','baidu.com':'110.242.68.66','google.com':'142.250.72.14'};
const CMDS={
  pwd:(sh)=>OK(sh.cwd+'\n'),
  whoami:(sh)=>OK((sh.root?'root':'you')+'\n'),
  hostname:(sh,a)=>OK(a[0]==='-I'?'10.0.2.15\n':'xiaowo\n'),
  date:()=>OK(new Date().toString()+'\n'),
  clear:()=>({out:'',err:'',code:0,clear:true}),
  history:(sh)=>OK(sh.hist.map((h,i)=>String(i+1).padStart(4)+'  '+h).join('\n')+(sh.hist.length?'\n':'')),
  help:()=>OK('这里能用的命令（想知道某一条是干嘛的，敲 man 加命令名）：\n  看和走    pwd ls cd cat head tail less tree\n  改东西    mkdir touch echo cp mv rm rmdir nano\n  找东西    grep find wc sort uniq cut which\n  权限      chmod chown sudo id\n  变量      env export unset alias source\n  进程      ps top jobs kill sleep\n  服务      systemctl journalctl crontab\n  打包      tar\n  系统      df du free uname uptime date whoami hostname\n  装软件    apt（Termux 里是 pkg）\n  网络      ping curl ip ss\n  其他      clear history man help\n忘了怎么用，敲 # 加你的问题就能问老师。\n'),
  man:(sh,a)=>!a.length?E('What manual page do you want?'):own(MAN,a[0])?OK(`${a[0]} - ${MAN[a[0]]}\n`):E(`No manual entry for ${a[0]}`,16),
  exit:()=>E('这是练习终端，关不掉的。'),
  true:()=>OK(),false:()=>({out:'',err:'',code:1}),
  less:(sh,a,i)=>CMDS.cat(sh,a,i),more:(sh,a,i)=>CMDS.cat(sh,a,i),
  vim:()=>E('这里没装 vim，编辑文件请用 nano。'),vi:()=>E('这里没装 vi，编辑文件请用 nano。'),
  ssh:()=>E('这台练习机连不到外面的机器，ssh 在这里试不了。'),
  ls(sh,args,stdin,tty){const {o,rest,bad}=opts(args,'alh1');if(bad)return E(`ls: invalid option -- '${bad}'`,2);
    const targets=rest.length?rest:['.'],multi=targets.length>1;let out='',err='',code=0;
    const deco=(x,e)=>e.t==='d'&&tty?'\x01'+x+'\x02':x;
    for(const t of targets){const n=get(sh.fs,norm(sh.cwd,t));
      if(!n){err+=`ls: cannot access '${t}': No such file or directory\n`;code=2;continue;}
      if(n.t==='f'){out+=(o.l?longLine(t,n):t)+'\n';continue;}
      if(!can(sh,n,4)){err+=`ls: cannot open directory '${t}': Permission denied\n`;code=2;continue;}
      if(multi)out+=(out?'\n':'')+t+':\n';
      let names=Object.keys(n.c).sort();if(!o.a)names=names.filter(x=>!x.startsWith('.'));
      let ents=names.map(x=>[x,n.c[x]]);if(o.a)ents=[['.',n],['..',n],...ents];
      if(o.l)out+=`total ${ents.length*4}\n`+ents.map(([x,e])=>longLine(deco(x,e),e)+'\n').join('');
      else if(ents.length)out+=ents.map(([x,e])=>deco(x,e)).join(tty?'  ':'\n')+'\n';}
    return {out,err,code};},
  cd(sh,args){if(args.length>1)return E('bash: cd: too many arguments');
    let t=args.length?args[0]:'~';if(t==='-')t=sh.prev;
    const abs=norm(sh.cwd,t),n=get(sh.fs,abs);
    if(!n)return E(`bash: cd: ${args[0]}: No such file or directory`);
    if(n.t!=='d')return E(`bash: cd: ${args[0]}: Not a directory`);
    if(!can(sh,n,1))return E(`bash: cd: ${args[0]}: Permission denied`);
    sh.prev=sh.cwd;sh.cwd=abs;return OK();},
  mkdir(sh,args){const {o,rest}=opts(args,'p');if(!rest.length)return E('mkdir: missing operand');
    let err='',code=0;const fail=(t,m)=>{err+=`mkdir: cannot create directory '${t}': ${m}\n`;code=1;};
    for(const t of rest){const abs=norm(sh.cwd,t);
      if(get(sh.fs,abs)){if(!o.p)fail(t,'File exists');continue;}
      if(o.p){let n=sh.fs,bad=null;for(const s of abs.slice(1).split('/')){if(!own(n.c,s)){if(!can(sh,n,2)){bad='Permission denied';break;}n.c[s]=sh.mkD();}n=n.c[s];if(n.t!=='d'){bad='Not a directory';break;}}
        if(bad)fail(t,bad);continue;}
      const p=get(sh.fs,dirname(abs));
      if(!p||p.t!=='d'){fail(t,'No such file or directory');continue;}
      if(!can(sh,p,2)){fail(t,'Permission denied');continue;}
      p.c[basename(abs)]=sh.mkD();}
    return {out:'',err,code};},
  touch(sh,args){const rest=args.filter(a=>!(a.length>1&&a[0]==='-'));if(!rest.length)return E('touch: missing file operand');
    let err='',code=0;
    for(const t of rest){const abs=norm(sh.cwd,t);if(get(sh.fs,abs))continue;
      const p=get(sh.fs,dirname(abs));
      if(!p||p.t!=='d'){err+=`touch: cannot touch '${t}': No such file or directory\n`;code=1;continue;}
      if(!can(sh,p,2)){err+=`touch: cannot touch '${t}': Permission denied\n`;code=1;continue;}
      p.c[basename(abs)]=sh.mkF('');}
    return {out:'',err,code};},
  cat(sh,args,stdin){const r=readInputs(sh,'cat',args,stdin);return {out:r.parts.map(p=>p.s).join(''),err:r.err,code:r.code};},
  echo(sh,args){let nl=true;if(args[0]==='-n'){nl=false;args=args.slice(1);}return OK(args.join(' ')+(nl?'\n':''));},
  cp(sh,args){const {o,rest}=opts(args,'rR');const rec=o.r||o.R;
    if(!rest.length)return E('cp: missing file operand');
    if(rest.length<2)return E(`cp: missing destination file operand after '${rest[0]}'`);
    const dst=rest[rest.length-1],srcs=rest.slice(0,-1),dAbs=norm(sh.cwd,dst),dNode=get(sh.fs,dAbs);
    if(srcs.length>1&&(!dNode||dNode.t!=='d'))return E(`cp: target '${dst}' is not a directory`);
    let err='',code=0;const fail=m=>{err+=m+'\n';code=1;};
    for(const s of srcs){const sAbs=norm(sh.cwd,s),n=get(sh.fs,sAbs);
      if(!n){fail(`cp: cannot stat '${s}': No such file or directory`);continue;}
      if(n.t==='d'&&!rec){fail(`cp: -r not specified; omitting directory '${s}'`);continue;}
      if(n.t==='f'&&!can(sh,n,4)){fail(`cp: cannot open '${s}' for reading: Permission denied`);continue;}
      const target=dNode&&dNode.t==='d'?norm(dAbs,basename(sAbs)):dAbs;
      if(target===sAbs){fail(`cp: '${s}' and '${dst}' are the same file`);continue;}
      if(n.t==='d'&&(target+'/').startsWith(sAbs+'/')){fail(`cp: cannot copy a directory, '${s}', into itself`);continue;}
      const p=get(sh.fs,dirname(target));
      if(!p||p.t!=='d'){fail(`cp: cannot create regular file '${dst}': No such file or directory`);continue;}
      const ex=get(sh.fs,target);
      if(ex?!can(sh,ex,2):!can(sh,p,2)){fail(`cp: cannot create regular file '${dst}': Permission denied`);continue;}
      const c=clone(n);chownR(c,sh.root?'root':'you');p.c[basename(target)]=c;}
    return {out:'',err,code};},
  mv(sh,args){const rest=args.filter(a=>!(a.length>1&&a[0]==='-'));
    if(!rest.length)return E('mv: missing file operand');
    if(rest.length<2)return E(`mv: missing destination file operand after '${rest[0]}'`);
    const dst=rest[rest.length-1],srcs=rest.slice(0,-1),dAbs=norm(sh.cwd,dst),dNode=get(sh.fs,dAbs);
    if(srcs.length>1&&(!dNode||dNode.t!=='d'))return E(`mv: target '${dst}' is not a directory`);
    let err='',code=0;const fail=m=>{err+=m+'\n';code=1;};
    for(const s of srcs){const sAbs=norm(sh.cwd,s),n=get(sh.fs,sAbs);
      if(!n||sAbs==='/'){fail(`mv: cannot stat '${s}': No such file or directory`);continue;}
      const target=dNode&&dNode.t==='d'?norm(dAbs,basename(sAbs)):dAbs;
      if(target===sAbs)continue;
      if((target+'/').startsWith(sAbs+'/')){fail(`mv: cannot move '${s}' to a subdirectory of itself`);continue;}
      const p=get(sh.fs,dirname(target)),sp=get(sh.fs,dirname(sAbs));
      if(!p||p.t!=='d'){fail(`mv: cannot move '${s}' to '${dst}': No such file or directory`);continue;}
      if(!can(sh,p,2)||!can(sh,sp,2)){fail(`mv: cannot move '${s}' to '${dst}': Permission denied`);continue;}
      p.c[basename(target)]=n;delete sp.c[basename(sAbs)];}
    return {out:'',err,code};},
  rm(sh,args){const {o,rest,bad}=opts(args,'rRf');if(bad)return E(`rm: invalid option -- '${bad}'`);
    const rec=o.r||o.R;if(!rest.length)return o.f?OK():E('rm: missing operand');
    let err='',code=0;const fail=m=>{err+=m+'\n';code=1;};
    for(const t of rest){const abs=norm(sh.cwd,t);
      if(abs==='/'){fail("rm: it is dangerous to operate recursively on '/'");continue;}
      const n=get(sh.fs,abs);
      if(!n){if(!o.f)fail(`rm: cannot remove '${t}': No such file or directory`);continue;}
      if(n.t==='d'&&!rec){fail(`rm: cannot remove '${t}': Is a directory`);continue;}
      const p=get(sh.fs,dirname(abs));
      if(!can(sh,p,2)){fail(`rm: cannot remove '${t}': Permission denied`);continue;}
      delete p.c[basename(abs)];}
    return {out:'',err,code};},
  rmdir(sh,args){if(!args.length)return E('rmdir: missing operand');let err='',code=0;
    for(const t of args){const abs=norm(sh.cwd,t),n=get(sh.fs,abs);
      const fail=m=>{err+=`rmdir: failed to remove '${t}': ${m}\n`;code=1;};
      if(!n||abs==='/')fail('No such file or directory');else if(n.t!=='d')fail('Not a directory');
      else if(Object.keys(n.c).length)fail('Directory not empty');
      else if(!can(sh,get(sh.fs,dirname(abs)),2))fail('Permission denied');
      else delete get(sh.fs,dirname(abs)).c[basename(abs)];}
    return {out:'',err,code};},
  head(sh,args,stdin){return headTail(sh,'head',args,stdin);},
  tail(sh,args,stdin){return headTail(sh,'tail',args,stdin);},
  grep(sh,args,stdin){const {o,rest}=opts(args,'invcrR');if(!rest.length)return E('Usage: grep [OPTION]... PATTERNS [FILE]...',2);
    const rec=o.r||o.R;let files=rest.slice(1);
    if(rec){const acc=[];const walk=(abs,text)=>{const n=get(sh.fs,abs);if(n&&n.t==='d'){if(can(sh,n,4))for(const k of Object.keys(n.c).sort())walk(norm(abs,k),text==='.'?k:text+'/'+k);}else acc.push(text);};
      for(const f of (files.length?files:['.']))walk(norm(sh.cwd,f),f.replace(/(.)\/+$/,'$1'));files=acc;if(!files.length)return {out:'',err:'',code:1};}
    const pat=o.i?rest[0].toLowerCase():rest[0],r=readInputs(sh,'grep',files,stdin),multi=r.parts.length>1||rec;let out='',cnt=0;
    for(const p of r.parts)lines(p.s).forEach((l,i)=>{const hit=(o.i?l.toLowerCase():l).includes(pat);
      if(hit!==!!o.v){cnt++;out+=(multi?p.name+':':'')+(o.n?(i+1)+':':'')+l+'\n';}});
    if(o.c)out=cnt+'\n';
    return {out,err:r.err,code:r.err?2:(cnt?0:1)};},
  cut(sh,args,stdin){let d='\t',f=null;const files=[];
    for(let i=0;i<args.length;i++){const a=args[i];
      if(a==='-d')d=args[++i]||'';else if(a.startsWith('-d'))d=a.slice(2);
      else if(a==='-f')f=args[++i];else if(a.startsWith('-f'))f=a.slice(2);else files.push(a);}
    if(!f)return E('cut: you must specify a list of bytes, characters, or fields');
    const want=[];for(const part of f.split(',')){const m=part.match(/^(\d*)-(\d*)$/);
      if(m&&(m[1]||m[2]))want.push([m[1]?+m[1]:1,m[2]?+m[2]:1e9]);else if(/^\d+$/.test(part))want.push([+part,+part]);else return E(`cut: invalid field value '${part}'`);}
    const r=readInputs(sh,'cut',files,stdin);let out='';
    for(const p of r.parts)for(const l of lines(p.s)){if(!d||!l.includes(d)){out+=l+'\n';continue;}
      out+=l.split(d).filter((c,i)=>want.some(([a,b])=>i+1>=a&&i+1<=b)).join(d)+'\n';}
    return {out,err:r.err,code:r.code};},
  alias(sh,args){if(!args.length)return OK(Object.keys(sh.aliases).sort().map(k=>`alias ${k}='${sh.aliases[k]}'\n`).join(''));
    let out='',err='',code=0;
    for(const a of args){const i=a.indexOf('=');if(i>0)sh.aliases[a.slice(0,i)]=a.slice(i+1);
      else if(own(sh.aliases,a))out+=`alias ${a}='${sh.aliases[a]}'\n`;else{err+=`bash: alias: ${a}: not found\n`;code=1;}}
    return {out,err,code};},
  unalias(sh,args){let err='',code=0;for(const a of args){if(own(sh.aliases,a))delete sh.aliases[a];else{err+=`bash: unalias: ${a}: not found\n`;code=1;}}return {out:'',err,code};},
  source(sh,args){if(!args.length)return E('bash: source: filename argument required',2);const n=get(sh.fs,norm(sh.cwd,args[0]));
    if(!n)return E(`bash: ${args[0]}: No such file or directory`);if(n.t==='d')return E(`bash: source: ${args[0]}: is a directory`);return sh.runLines(n.s);},
  '.':(sh,a)=>CMDS.source(sh,a),
  id:(sh)=>OK(sh.root?'uid=0(root) gid=0(root) groups=0(root)\n':'uid=1000(you) gid=1000(you) groups=1000(you),27(sudo)\n'),
  chown(sh,args){const rec=args.some(a=>/^-[a-zA-Z]*R/.test(a)),rest=args.filter(a=>a[0]!=='-');
    if(!rest.length)return E('chown: missing operand');if(rest.length<2)return E(`chown: missing operand after '${rest[0]}'`);
    const u=rest[0].split(':')[0];if(u!=='you'&&u!=='root')return E(`chown: invalid user: '${rest[0]}'`);
    let err='',code=0;
    for(const t of rest.slice(1)){const n=get(sh.fs,norm(sh.cwd,t));
      if(!n){err+=`chown: cannot access '${t}': No such file or directory\n`;code=1;continue;}
      if(!sh.root){err+=`chown: changing ownership of '${t}': Operation not permitted\n`;code=1;continue;}
      if(rec)chownR(n,u);else n.o=u;}
    return {out:'',err,code};},
  systemctl(sh,args){const a=args.filter(x=>x[0]!=='-'),act=a[0],nm=(a[1]||'').replace(/\.service$/,''),S=sh.services;
    const listing=()=>OK('  UNIT            LOAD   ACTIVE   SUB     DESCRIPTION\n'+Object.keys(S).map(k=>`  ${(k+'.service').padEnd(15)} loaded ${S[k].active?'active   running':'inactive dead   '} ${S[k].desc}\n`).join(''));
    if(!act||act==='list-units'||(act==='status'&&!nm))return listing();
    if(!['status','start','stop','restart','reload','enable','disable','is-active','is-enabled'].includes(act))return E(`Unknown command verb ${act}.`);
    if(!nm)return E('Too few arguments.');
    const s=own(S,nm)?S[nm]:null;
    if(!s)return act==='status'?E(`Unit ${nm}.service could not be found.`,4):E(`Failed to ${act} ${nm}.service: Unit ${nm}.service not found.`,5);
    if(act==='is-active')return {out:(s.active?'active':'inactive')+'\n',err:'',code:s.active?0:3};
    if(act==='is-enabled')return {out:(s.enabled?'enabled':'disabled')+'\n',err:'',code:s.enabled?0:1};
    if(act==='status'){const p=sh.procs.find(x=>x.cmd===s.proc);
      return {out:`${s.active?'●':'○'} ${nm}.service - ${s.desc}\n     Loaded: loaded (/lib/systemd/system/${nm}.service; ${s.enabled?'enabled':'disabled'}; preset: enabled)\n     Active: ${s.active?'active (running) since Sun 2026-11-15 04:23:10 UTC; 11h ago':'inactive (dead)'}\n`+(s.active&&p?`   Main PID: ${p.pid} (${s.proc})\n`:''),err:'',code:s.active?0:3};}
    if(!sh.root)return E(/able$/.test(act)?`Failed to ${act} unit: Interactive authentication required.`:`Failed to ${act} ${nm}.service: Interactive authentication required.\nSee system logs and 'systemctl status ${nm}.service' for details.`);
    if(act==='enable'){const was=s.enabled;s.enabled=true;return OK(was?'':`Created symlink /etc/systemd/system/multi-user.target.wants/${nm}.service → /lib/systemd/system/${nm}.service.\n`);}
    if(act==='disable'){const was=s.enabled;s.enabled=false;return OK(was?`Removed "/etc/systemd/system/multi-user.target.wants/${nm}.service".\n`:'');}
    if(act==='stop'||act==='restart')sh.procs=sh.procs.filter(x=>x.cmd!==s.proc);
    if(act==='stop'){s.active=false;return OK();}
    if(act==='reload'&&!s.active)return E(`${nm}.service is not active, cannot reload.`);
    s.active=true;if(!sh.procs.some(x=>x.cmd===s.proc))sh.procs.push({pid:sh.nextPid++,user:'root',cpu:0,mem:1.1,cmd:s.proc});
    return OK();},
  journalctl(sh,args){const i=args.indexOf('-u'),nm=i>=0?(args[i+1]||'').replace(/\.service$/,''):'';
    if(nm&&!own(sh.services,nm))return OK('-- No entries --\n');const u=nm||'systemd';
    return OK(`Nov 15 04:23:09 xiaowo systemd[1]: Starting ${u}.service...\nNov 15 04:23:10 xiaowo systemd[1]: Started ${u}.service.\nNov 15 09:12:44 xiaowo ${u}[590]: reloading configuration\nNov 15 13:05:31 xiaowo ${u}[590]: worker process started\nNov 15 15:58:02 xiaowo ${u}[590]: running normally\n`);},
  ss(sh,args){const showP=args.some(a=>/^-[a-zA-Z]*p/.test(a))&&sh.root;
    let out='Netid State  Recv-Q Send-Q Local Address:Port  Peer Address:Port'+(showP?' Process':'')+'\n';
    for(const k of Object.keys(sh.services)){const s=sh.services[k];if(!s.active||!s.port)continue;const p=sh.procs.find(x=>x.cmd===s.proc);
      out+=`tcp   LISTEN 0      128    ${(s.addr+':'+s.port).padStart(17)}       0.0.0.0:*    `+(showP&&p?` users:(("${s.proc}",pid=${p.pid},fd=6))`:'')+'\n';}
    return OK(out);},
  netstat:(sh,a)=>CMDS.ss(sh,a),
  crontab(sh,args){const f='/var/spool/cron/you',n=get(sh.fs,f);
    if(args.includes('-l'))return n?OK(n.s):E('no crontab for you');
    if(args.includes('-r')){if(!n)return E('no crontab for you');del(sh,f);return OK();}
    if(args.includes('-e')){if(!isD(sh,'/var/spool/cron'))put(sh,'/var/spool/cron',D({},0o777,'root'));return {out:'',err:'',code:0,edit:f};}
    return E('usage: crontab [-l | -e | -r]');},
  wc(sh,args,stdin){const {o,rest}=opts(args,'lwc');const r=readInputs(sh,'wc',rest,stdin);let out='';
    for(const p of r.parts){const l=lines(p.s).length,w=p.s.split(/\s+/).filter(Boolean).length,c=size(p.s);
      const nums=(o.l||o.w||o.c)?[o.l?l:null,o.w?w:null,o.c?c:null].filter(x=>x!==null):[l,w,c];
      out+=nums.join(' ')+(p.name?' '+p.name:'')+'\n';}
    return {out,err:r.err,code:r.code};},
  sort(sh,args,stdin){const {o,rest}=opts(args,'rnu');const r=readInputs(sh,'sort',rest,stdin);
    let ls=[].concat(...r.parts.map(p=>lines(p.s)));
    ls.sort(o.n?(a,b)=>(parseFloat(a)||0)-(parseFloat(b)||0):(a,b)=>a<b?-1:a>b?1:0);
    if(o.r)ls.reverse();if(o.u)ls=ls.filter((l,i)=>i===0||l!==ls[i-1]);
    return {out:ls.map(l=>l+'\n').join(''),err:r.err,code:r.code};},
  uniq(sh,args,stdin){const {o,rest}=opts(args,'c');const r=readInputs(sh,'uniq',rest,stdin);let out='';
    const ls=[].concat(...r.parts.map(p=>lines(p.s)));
    for(let i=0;i<ls.length;){let j=i;while(j<ls.length&&ls[j]===ls[i])j++;out+=(o.c?String(j-i).padStart(7)+' ':'')+ls[i]+'\n';i=j;}
    return {out,err:r.err,code:r.code};},
  find(sh,args){const starts=[];let i=0;while(i<args.length&&args[i][0]!=='-')starts.push(args[i++]);
    let name=null,type=null,ci=false;
    for(;i<args.length;i++){const a=args[i];
      if(a==='-name'||a==='-iname'){if(i+1>=args.length)return E(`find: missing argument to \`${a}'`);name=args[++i];ci=a==='-iname';}
      else if(a==='-type'){if(i+1>=args.length)return E("find: missing argument to `-type'");type=args[++i];}
      else return E(`find: unknown predicate \`${a}'`);}
    const re=name===null?null:new RegExp(globRe(name).source,ci?'i':'');let out='',err='',code=0;
    const walk=(n,text,nm)=>{if((!re||re.test(nm))&&(!type||type===n.t))out+=text+'\n';
      if(n.t==='d'){if(!can(sh,n,4)){err+=`find: '${text}': Permission denied\n`;code=1;return;}
        for(const k of Object.keys(n.c).sort())walk(n.c[k],(text.endsWith('/')?text:text+'/')+k,k);}};
    for(const s of (starts.length?starts:['.'])){const abs=norm(sh.cwd,s),n=get(sh.fs,abs);
      if(!n){err+=`find: '${s}': No such file or directory\n`;code=1;continue;}
      walk(n,s==='~'?HOME:s.startsWith('~/')?HOME+s.slice(1):s,basename(abs)||'/');}
    return {out,err,code};},
  chmod(sh,args){const rest=args.filter(a=>!/^-[Rvc]+$/.test(a));
    if(!rest.length)return E('chmod: missing operand');
    if(rest.length<2)return E(`chmod: missing operand after '${rest[0]}'`);
    const spec=rest[0];let apply;
    if(/^[0-7]{3,4}$/.test(spec)){const m=parseInt(spec,8)&0o777;apply=()=>m;}
    else{const cl=spec.split(',').map(c=>c.match(/^([ugoa]*)([+\-=])([rwx]*)$/));
      if(cl.some(c=>!c))return E(`chmod: invalid mode: '${spec}'`);
      apply=old=>{let m=old;for(const [,who,op,pr] of cl){const bits=(pr.includes('r')?4:0)|(pr.includes('w')?2:0)|(pr.includes('x')?1:0);
        const w=who&&!who.includes('a')?who:'ugo';
        for(const [ch,sft] of [['u',6],['g',3],['o',0]]){if(!w.includes(ch))continue;const msk=bits<<sft;
          if(op==='+')m|=msk;else if(op==='-')m&=~msk;else m=(m&~(7<<sft))|msk;}}return m;};}
    let err='',code=0;
    for(const t of rest.slice(1)){const n=get(sh.fs,norm(sh.cwd,t));
      if(!n){err+=`chmod: cannot access '${t}': No such file or directory\n`;code=1;continue;}
      if(!sh.root&&n.o!=='you'){err+=`chmod: changing permissions of '${t}': Operation not permitted\n`;code=1;continue;}
      n.m=apply(n.m);}
    return {out:'',err,code};},
  which(sh,args){if(!args.length)return {out:'',err:'',code:1};let out='',code=0;
    for(const a of args){if(own(CMDS,a)&&!['cd','export','unset','history','jobs','kill','true','false','exit'].includes(a)&&(!PKG[a]||sh.pkgs.has(a)))out+=`/usr/bin/${a}\n`;else code=1;}
    return {out,err:'',code};},
  env:(sh)=>OK(Object.keys(sh.env).map(k=>`${k}=${sh.getVar(k)}`).join('\n')+`\nPWD=${sh.cwd}\n`),
  export(sh,args){for(const a of args){const i=a.indexOf('=');if(i>0)sh.env[a.slice(0,i)]=a.slice(i+1);}return OK();},
  unset(sh,args){for(const a of args)delete sh.env[a];return OK();},
  sleep:(sh,a)=>!a.length?E('sleep: missing operand'):OK(),
  ps(sh,args){const all=args.some(a=>/^-?(aux|ef|e|A|ax)$/.test(a));const pid=sh.nextPid++;
    if(!all)return OK('    PID TTY          TIME CMD\n'+sh.procs.filter(p=>p.user==='you').map(p=>`${String(p.pid).padStart(7)} pts/0    00:00:00 ${p.cmd.split(' ')[0]}\n`).join('')+`${String(pid).padStart(7)} pts/0    00:00:00 ps\n`);
    return OK('USER         PID %CPU %MEM COMMAND\n'+sh.procs.map(p=>`${p.user.padEnd(8)}${String(p.pid).padStart(8)}${p.cpu.toFixed(1).padStart(5)}${p.mem.toFixed(1).padStart(5)} ${p.cmd}\n`).join('')+`you     ${String(pid).padStart(8)}  0.0  0.1 ps ${args.join(' ')}\n`);},
  top(sh){const ps=[...sh.procs].sort((a,b)=>b.cpu-a.cpu),busy=ps.reduce((a,p)=>a+p.cpu,0);
    return OK(`top - 16:05:01 up 12 days,  3:41,  1 user,  load average: ${(busy/100).toFixed(2)}, 0.61, 0.24\nTasks: ${String(ps.length).padStart(3)} total,   ${ps.filter(p=>p.cpu>50).length||1} running\n%Cpu(s): ${Math.min(busy,100).toFixed(1)} us,  0.3 sy, ${Math.max(0,99.7-busy).toFixed(1)} id\nMiB Mem :    981.0 total,    214.0 free,    312.0 used\n\n    PID USER      %CPU  %MEM COMMAND\n`+ps.map(p=>`${String(p.pid).padStart(7)} ${p.user.padEnd(8)}${p.cpu.toFixed(1).padStart(6)}${p.mem.toFixed(1).padStart(6)} ${p.cmd}\n`).join(''));},
  jobs:(sh)=>OK(sh.procs.filter(p=>p.job).map(p=>`[${p.job}]+  Running                 ${p.cmd} &\n`).join('')),
  kill(sh,args){const t=args.filter(a=>!/^-/.test(a));if(!t.length)return E('kill: usage: kill [-s sigspec | -n signum | -sigspec] pid | jobspec ...',2);
    let out='',err='',code=0;
    for(const a of t){let p;
      if(/^%\d+$/.test(a))p=sh.procs.find(x=>x.job===+a.slice(1));
      else if(/^\d+$/.test(a))p=sh.procs.find(x=>x.pid===+a);
      else{err+=`bash: kill: ${a}: arguments must be process or job IDs\n`;code=1;continue;}
      if(!p){err+=`bash: kill: (${a.replace('%','')}) - No such process\n`;code=1;continue;}
      if(p.cmd==='bash'){err+='bash: kill: 这是你正在用的终端，结束它你就掉线了，这里替你拦下来了。\n';code=1;continue;}
      if(p.user==='root'&&!sh.root){err+=`bash: kill: (${p.pid}) - Operation not permitted\n`;code=1;continue;}
      sh.procs=sh.procs.filter(x=>x!==p);if(p.job)out+=`[${p.job}]+  Terminated              ${p.cmd}\n`;}
    return {out,err,code};},
  tar(sh,args){if(!args.length)return E("tar: You must specify one of the '-Acdtrux' options",2);
    let fl=args[0],rest=args.slice(1),dash=fl[0]==='-';if(dash)fl=fl.slice(1);
    if(!/^[cxtzvf]+$/.test(fl))return E(`tar: invalid option -- '${(fl.match(/[^cxtzvf]/)||['?'])[0]}'`,2);
    const mode=['c','x','t'].filter(m=>fl.includes(m));
    if(mode.length!==1)return E("tar: You must specify one of the '-Acdtrux' options",2);
    if(!fl.includes('f'))return E('tar: Refusing to read or write archive contents from terminal (missing -f option)',2);
    let arch;const fi=fl.indexOf('f');
    if(dash&&fi<fl.length-1)arch=fl.slice(fi+1);else arch=rest.shift();
    if(!arch)return E('tar: option requires an argument -- \'f\'',2);
    const v=fl.includes('v'),aAbs=norm(sh.cwd,arch);
    const list=(e,acc)=>{acc.push(e.name+(e.node.t==='d'?'/':''));if(e.node.t==='d')for(const k of Object.keys(e.node.c).sort())list({name:e.name+'/'+k,node:e.node.c[k]},acc);return acc;};
    if(mode[0]==='c'){if(!rest.length)return E('tar: Cowardly refusing to create an empty archive',2);
      const ents=[];let err='',code=0;
      for(const f of rest){const n=get(sh.fs,norm(sh.cwd,f));
        if(!n){err+=`tar: ${f}: Cannot stat: No such file or directory\n`;code=2;continue;}
        let name=f.replace(/\/+$/,'');if(name.startsWith('/')){err+="tar: Removing leading `/' from member names\n";name=name.replace(/^\/+/,'');}
        ents.push({name,node:clone(n)});}
      if(code)err+='tar: Exiting with failure status due to previous errors\n';
      const e=sh.writeFile(aAbs,'（这是压缩包，里面是压过的二进制数据，直接看是乱码。用 tar -tf 看里面有什么。）\n',false);
      if(e)return E(`tar: ${arch}: Cannot open: ${e}`,2);
      get(sh.fs,aAbs).tar=ents;
      return {out:v?[].concat(...ents.map(x=>list(x,[]))).map(l=>l+'\n').join(''):'',err,code};}
    const an=get(sh.fs,aAbs);
    if(!an)return E(`tar: ${arch}: Cannot open: No such file or directory\ntar: Error is not recoverable: exiting now`,2);
    if(!an.tar)return E('tar: This does not look like a tar archive\ntar: Exiting with failure status due to previous errors',2);
    const names=[].concat(...an.tar.map(x=>list(x,[])));
    if(mode[0]==='t')return OK(names.map(l=>l+'\n').join(''));
    const cw=get(sh.fs,sh.cwd);if(!can(sh,cw,2))return E(`tar: ${an.tar[0].name}: Cannot open: Permission denied`,2);
    for(const x of an.tar){const c=clone(x.node);chownR(c,sh.root?'root':'you');put(sh,norm(sh.cwd,x.name),c);}
    return OK(v?names.map(l=>l+'\n').join(''):'');},
  df:()=>OK('Filesystem      Size  Used Avail Use% Mounted on\n/dev/vda1        25G  6.1G   18G  26% /\ntmpfs           490M     0  490M   0% /dev/shm\n/dev/vda15      124M   12M  113M  10% /boot/efi\n'),
  du(sh,args){const {o,rest}=opts(args,'sh');let out='',err='',code=0;
    for(const t of (rest.length?rest:['.'])){const n=get(sh.fs,norm(sh.cwd,t));
      if(!n){err+=`du: cannot access '${t}': No such file or directory\n`;code=1;continue;}
      const b=sizeOf(n);out+=(o.h?human(b):String(Math.max(4,Math.ceil(b/1024))))+'\t'+t+'\n';}
    return {out,err,code};},
  free:(sh,a)=>OK(a.includes('-h')?'               total        used        free      shared  buff/cache   available\nMem:           981Mi       312Mi       214Mi       1.0Mi       455Mi       520Mi\nSwap:             0B          0B          0B\n'
    :'               total        used        free      shared  buff/cache   available\nMem:         1004544      319488      219136        1024      465920      532480\nSwap:              0           0           0\n'),
  uname:(sh,a)=>OK(a.includes('-a')?'Linux xiaowo 6.1.0-18-amd64 #1 SMP Debian 6.1.76-1 x86_64 GNU/Linux\n':a.includes('-r')?'6.1.0-18-amd64\n':'Linux\n'),
  uptime:()=>OK(' 16:05:01 up 12 days,  3:41,  1 user,  load average: 0.08, 0.03, 0.01\n'),
  apt(sh,args,stdin,tty,who='apt'){const sub=args[0],pk=args.slice(1).filter(a=>a[0]!=='-');
    if(!sub)return OK(`${who} 2.6.1\n用法：${who} update | install 软件名 | remove 软件名 | list\n`);
    const lock=who==='apt'&&!sh.root;
    if(sub==='update'){if(lock)return E('E: Could not open lock file /var/lib/apt/lists/lock - open (13: Permission denied)\nE: Unable to lock directory /var/lib/apt/lists/',100);
      sh.aptUpdated=true;return OK('Hit:1 http://deb.debian.org/debian bookworm InRelease\nGet:2 http://deb.debian.org/debian bookworm-updates InRelease [55.4 kB]\nGet:3 http://security.debian.org/debian-security bookworm-security InRelease [48.0 kB]\nFetched 103 kB in 1s (142 kB/s)\nReading package lists... Done\nBuilding dependency tree... Done\nAll packages are up to date.\n');}
    if(sub==='list')return OK('Listing... Done\n'+[...sh.pkgs].sort().map(p=>`${p}/stable,now ${PKG[p]} amd64 [installed]\n`).join(''));
    if(sub==='install'||sub==='remove'){
      if(!pk.length)return sub==='install'?OK('Reading package lists... Done\n0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.\n'):E('E: 没有指定要卸载的软件名',100);
      if(lock)return E('E: Could not open lock file /var/lib/dpkg/lock-frontend - open (13: Permission denied)\nE: Unable to acquire the dpkg frontend lock (/var/lib/dpkg/lock-frontend), are you root?',100);
      let out='Reading package lists... Done\nBuilding dependency tree... Done\n';
      for(const p of pk){if(!own(PKG,p))return {out,err:`E: Unable to locate package ${p}\n`,code:100};
        if(sub==='install'){if(sh.pkgs.has(p))out+=`${p} is already the newest version (${PKG[p]}).\n`;
          else{sh.pkgs.add(p);out+=`The following NEW packages will be installed:\n  ${p}\n0 upgraded, 1 newly installed, 0 to remove and 0 not upgraded.\nUnpacking ${p} (${PKG[p]}) ...\nSetting up ${p} (${PKG[p]}) ...\n`;}}
        else{if(!sh.pkgs.has(p))out+=`Package '${p}' is not installed, so not removed\n`;else{sh.pkgs.delete(p);out+=`Removing ${p} (${PKG[p]}) ...\n`;}}}
      return OK(out);}
    return E(`E: Invalid operation ${sub}`,100);},
  'apt-get':(sh,a,i,t)=>CMDS.apt(sh,a,i,t),
  pkg:(sh,a,i,t)=>CMDS.apt(sh,a,i,t,'pkg'),
  tree(sh,args){const t=args.filter(a=>a[0]!=='-')[0]||'.',n=get(sh.fs,norm(sh.cwd,t));
    if(!n)return OK(`${t}  [error opening dir]\n\n0 directories, 0 files\n`);
    let out=t+'\n',dc=0,fc=0;
    const walk=(d,pre)=>{const ks=Object.keys(d.c).filter(k=>k[0]!=='.').sort();
      ks.forEach((k,i)=>{const last=i===ks.length-1,e=d.c[k];out+=pre+(last?'└── ':'├── ')+k+'\n';
        if(e.t==='d'){dc++;walk(e,pre+(last?'    ':'│   '));}else fc++;});};
    if(n.t==='d')walk(n,'');
    return OK(out+`\n${dc} director${dc===1?'y':'ies'}, ${fc} file${fc===1?'':'s'}\n`);},
  htop:()=>E('htop 是全屏的交互界面，这个练习终端显示不了。想看进程用 top 或 ps aux。'),
  nano(sh,args){const f=args.filter(a=>a[0]!=='-')[0];if(!f)return E('这里的 nano 要带上文件名，比如 nano todo.txt');
    const abs=norm(sh.cwd,f),n=get(sh.fs,abs),p=get(sh.fs,dirname(abs));
    if(n&&n.t==='d')return E(`nano: ${f}: Is a directory`);
    if(!p||p.t!=='d')return E(`nano: ${f}: No such file or directory`);
    if(n&&!can(sh,n,4))return E(`nano: ${f}: Permission denied`);
    return {out:'',err:'',code:0,edit:abs};},
  ping(sh,args){let c=4;const rest=[];for(let i=0;i<args.length;i++){if(args[i]==='-c')c=Math.max(1,Math.min(10,parseInt(args[++i],10)||4));else if(args[i][0]!=='-')rest.push(args[i]);}
    if(!rest.length)return E('ping: usage error: Destination address required',2);
    const h=rest[0],ip=own(HOSTS,h)?HOSTS[h]:/^\d+\.\d+\.\d+\.\d+$/.test(h)?null:undefined;
    if(ip===undefined)return E(`ping: ${h}: Name or service not known`,2);
    if(ip===null)return {out:`PING ${h} (${h}) 56(84) bytes of data.\n\n--- ${h} ping statistics ---\n${c} packets transmitted, 0 received, 100% packet loss, time ${(c-1)*1000+12}ms\n`,err:'',code:1};
    const local=ip.startsWith('127.'),ts=[11.2,10.8,11.5,10.9,11.1,12.0,10.7,11.3,11.0,10.6];
    let out=`PING ${h} (${ip}) 56(84) bytes of data.\n`;
    for(let i=0;i<c;i++)out+=`64 bytes from ${ip}: icmp_seq=${i+1} ttl=${local?64:56} time=${local?'0.04':ts[i]} ms\n`;
    return OK(out+`\n--- ${h} ping statistics ---\n${c} packets transmitted, ${c} received, 0% packet loss, time ${(c-1)*1001}ms\n`);},
  curl(sh,args){const head=args.some(a=>/^-[a-zA-Z]*I/.test(a)),u=args.filter(a=>a[0]!=='-')[0];
    if(!u)return E("curl: try 'curl --help' for more information",2);
    const h=u.replace(/^https?:\/\//,'').replace(/[/:].*$/,'');
    if(!own(HOSTS,h))return E(`curl: (6) Could not resolve host: ${h}`,6);
    if(h!=='example.com')return E(`curl: (7) Failed to connect to ${h} port 80: Connection refused`,7);
    return OK(head?'HTTP/1.1 200 OK\nContent-Type: text/html; charset=UTF-8\nContent-Length: 1256\nServer: ECAcc\nDate: Sun, 15 Nov 2026 08:05:01 GMT\n\n'
      :'<!doctype html>\n<html>\n<head>\n    <title>Example Domain</title>\n</head>\n<body>\n<div>\n    <h1>Example Domain</h1>\n    <p>This domain is for use in illustrative examples in documents.</p>\n</div>\n</body>\n</html>\n');},
  ip(sh,args){const s=args[0]||'';
    if(/^(a|addr|address)$/.test(s))return OK('1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 state UNKNOWN\n    inet 127.0.0.1/8 scope host lo\n2: eth0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 state UP\n    link/ether 52:54:00:12:34:56 brd ff:ff:ff:ff:ff:ff\n    inet 10.0.2.15/24 brd 10.0.2.255 scope global eth0\n');
    if(/^(r|route)$/.test(s))return OK('default via 10.0.2.2 dev eth0\n10.0.2.0/24 dev eth0 proto kernel scope link src 10.0.2.15\n');
    return E('Usage: ip [ OPTIONS ] OBJECT { COMMAND | help }\n       OBJECT := { address | route }',255);},
  ifconfig:()=>OK('eth0: flags=4163<UP,BROADCAST,RUNNING,MULTICAST>  mtu 1500\n        inet 10.0.2.15  netmask 255.255.255.0  broadcast 10.0.2.255\n\nlo: flags=73<UP,LOOPBACK,RUNNING>  mtu 65536\n        inet 127.0.0.1  netmask 255.0.0.0\n'),
  bash(sh,args){if(!args.length)return OK();const n=get(sh.fs,norm(sh.cwd,args[0]));
    if(!n)return E(`bash: ${args[0]}: No such file or directory`,127);if(n.t==='d')return E(`bash: ${args[0]}: Is a directory`,126);
    if(!can(sh,n,4))return E(`bash: ${args[0]}: Permission denied`,126);return sh.runLines(n.s);},
  sh:(sh,a)=>CMDS.bash(sh,a)
};
function headTail(sh,name,args,stdin){let n=10;const files=[];
  for(let i=0;i<args.length;i++){const a=args[i];
    if(a==='-n'){n=parseInt(args[++i],10);}else if(/^-\d+$/.test(a))n=parseInt(a.slice(1),10);
    else if(/^-n\d+$/.test(a))n=parseInt(a.slice(2),10);else files.push(a);}
  if(!(n>=0))return E(`${name}: invalid number of lines`);
  const r=readInputs(sh,name,files,stdin);let out='';
  for(const p of r.parts){const ls=lines(p.s),pick=name==='head'?ls.slice(0,n):(n?ls.slice(-n):[]);out+=pick.map(l=>l+'\n').join('');}
  return {out,err:r.err,code:r.code};}

function Shell(){this.fs=newFS();this.cwd=HOME;this.prev=HOME;this.hist=[];this.root=false;this.last=0;this.depth=0;
  this.env={HOME,USER:'you',SHELL:'/bin/bash',PATH:'/usr/local/bin:/usr/bin:/bin',LANG:'en_US.UTF-8'};
  this.procs=[{pid:1,user:'root',cpu:0,mem:0.4,cmd:'/sbin/init'},{pid:412,user:'root',cpu:0,mem:0.6,cmd:'sshd'},{pid:590,user:'root',cpu:0.1,mem:1.2,cmd:'nginx'},{pid:733,user:'you',cpu:0,mem:0.5,cmd:'bash'}];
  this.procs.splice(1,0,{pid:380,user:'root',cpu:0,mem:0.2,cmd:'cron'});
  this.nextPid=1201;this.jobSeq=1;this.pkgs=new Set();this.aptUpdated=false;this.aliases={};
  this.services={nginx:{desc:'A high performance web server and a reverse proxy server',proc:'nginx',port:80,addr:'0.0.0.0',active:true,enabled:true},
    ssh:{desc:'OpenBSD Secure Shell server',proc:'sshd',port:22,addr:'0.0.0.0',active:true,enabled:true},
    mysql:{desc:'MySQL Community Server',proc:'mysqld',port:3306,addr:'127.0.0.1',active:false,enabled:false},
    cron:{desc:'Regular background program processing daemon',proc:'cron',active:true,enabled:true}};}
Shell.prototype.getVar=function(k){return k==='PWD'?this.cwd:k==='USER'&&this.root?'root':own(this.env,k)?this.env[k]:'';};
Shell.prototype.mkF=function(s){return F(s,0o644,this.root?'root':'you');};
Shell.prototype.mkD=function(){return D({},0o755,this.root?'root':'you');};
Shell.prototype.fix=function(){let c=this.cwd;while(c!=='/'&&!isD(this,c))c=dirname(c);this.cwd=c;};
Shell.prototype.writeFile=function(abs,content,append){const p=get(this.fs,dirname(abs)),n=get(this.fs,abs);
  if(abs==='/dev/null')return null;
  if(!p||p.t!=='d'||abs==='/')return 'No such file or directory';
  if(n&&n.t==='d')return 'Is a directory';
  if(n){if(!can(this,n,2))return 'Permission denied';n.s=append?n.s+content:content;delete n.tar;}
  else{if(!can(this,p,2))return 'Permission denied';p.c[basename(abs)]=this.mkF(content);}
  return null;};
Shell.prototype.runLines=function(text){if(this.depth>4)return E('bash: 脚本套脚本套得太深了，停下了');this.depth++;let out='',err='',code=0;
  try{for(const l of lines(text)){const t=l.trim();if(!t||t[0]==='#')continue;const s=this.run(t,true);out+=s.out;err+=s.err;code=s.code;}}finally{this.depth--;}
  return {out,err,code};};
Shell.prototype.exec=function(seg,stdin,tty,r){
  let argv=[];for(const t of seg.words)argv.push(...(t.glob?expandGlob(this,t.v):[t.v]));
  seg.argv=argv;seg.sudo=argv[0]==='sudo';if(seg.sudo)argv=argv.slice(1);
  if(argv.length&&own(this.aliases,argv[0])){seg.alias=argv[0];const tk=tokenize(this.aliases[argv[0]],this);
    if(tk.toks)argv=[...tk.toks.filter(t=>!t.op).map(t=>t.v),...argv.slice(1)];}
  seg.cmd=argv[0]||'';seg.args=argv.slice(1);
  if(!argv.length)return E('usage: sudo command');
  if(argv.every(a=>/^[A-Za-z_]\w*=/.test(a))){for(const a of argv){const i=a.indexOf('=');this.env[a.slice(0,i)]=a.slice(i+1);}return OK();}
  const name=seg.cmd;this.root=seg.sudo;
  try{
    if(name.includes('/')){const n=get(this.fs,norm(this.cwd,name));
      if(!n)return E(`bash: ${name}: No such file or directory`,127);
      if(n.t==='d')return E(`bash: ${name}: Is a directory`,126);
      if(!can(this,n,1))return E(`bash: ${name}: Permission denied`,126);
      return this.runLines(n.s);}
    if(own(CMDS,name)&&(!own(PKG,name)||this.pkgs.has(name))){
      if(seg.args.includes('--help')&&own(MAN,name)&&name!=='echo')return OK(`用法：${name} [选项] [对象]\n${MAN[name]}\n（真机上 --help 给出的是英文的完整选项列表，这里只给要点。）\n`);
      return CMDS[name](this,seg.args,stdin,tty);}
    r.notFound=r.notFound||name;return {out:'',err:`bash: ${name}: command not found\n`,code:127};
  }finally{this.root=false;}};
Shell.prototype.run=function(line,inner){
  const r={line,out:'',err:'',code:0,segs:[],cwdBefore:this.cwd,cwdAfter:this.cwd,clear:false,notFound:null,syntax:false,blank:false,edit:null};
  const tk=tokenize(line,this);
  const syn=m=>{r.err='bash: '+m+'\n';r.code=2;r.syntax=true;return r;};
  if(tk.error)return syn(tk.error);
  if(!tk.toks.length){r.blank=true;return r;}
  if(!inner)this.hist.push(line);
  const pipes=[];let cur={segs:[{words:[],redir:null}],conn:null,bg:false};
  const endPipe=conn=>{pipes.push(cur);cur={segs:[{words:[],redir:null}],conn,bg:false};};
  for(let i=0;i<tk.toks.length;i++){const t=tk.toks[i],seg=cur.segs[cur.segs.length-1];
    if(t.op==='|')cur.segs.push({words:[],redir:null});
    else if(t.op==='2>&1')seg.merge=true;
    else if(['>','>>','2>','2>>','&>'].includes(t.op)){const nx=tk.toks[i+1];if(!nx||nx.op)return syn("syntax error near unexpected token `newline'");
      if(t.op[0]==='2')seg.eredir={op:t.op.slice(1),file:nx.v};else{seg.redir={op:t.op==='&>'?'>':t.op,file:nx.v};if(t.op==='&>')seg.merge=true;}i++;}
    else if(t.op==='&'){cur.bg=true;endPipe(';');}
    else if(t.op)endPipe(t.op);
    else seg.words.push(t);}
  const empty=p=>p.segs.length===1&&!p.segs[0].words.length&&!p.segs[0].redir;
  if(!(empty(cur)&&cur.conn===';'&&pipes.length))pipes.push(cur);
  for(const p of pipes)if(p.segs.some(s=>!s.words.length))return syn("syntax error near unexpected token `"+(p.segs.length>1?'|':(p.conn||'newline'))+"'");
  for(const p of pipes){if(p.conn==='&&'&&r.code!==0)continue;if(p.conn==='||'&&r.code===0)continue;
    let stdin='',code=0;
    p.segs.forEach((s,i)=>{const res=this.exec(s,stdin,i===p.segs.length-1&&!s.redir,r);
      if(res.clear)r.clear=true;if(res.edit)r.edit=res.edit;
      let out=res.out||'',err=res.err||'';code=res.code||0;
      if(s.merge){out+=err;err='';}
      if(s.eredir){const e=this.writeFile(norm(this.cwd,s.eredir.file),err,s.eredir.op==='>>');err=e?`bash: ${s.eredir.file}: ${e}\n`:'';if(e)code=1;}
      r.err+=err;
      if(s.redir){const e=this.writeFile(norm(this.cwd,s.redir.file),out,s.redir.op==='>>');if(e){r.err+=`bash: ${s.redir.file}: ${e}\n`;code=1;}out='';}
      s.code=code;stdin=out;r.segs.push(s);});
    if(p.bg){const s=p.segs[p.segs.length-1],id=this.jobSeq++,pid=this.nextPid++;
      if(s.cmd==='sleep'&&code===0)this.procs.push({pid,user:'you',cpu:0,mem:0.1,cmd:[s.cmd,...s.args].join(' '),job:id});
      r.out+=`[${id}] ${pid}\n`;}
    r.out+=stdin;r.code=code;this.last=code;}
  this.fix();r.cwdAfter=this.cwd;return r;};

const isD=(sh,p)=>{const n=get(sh.fs,p);return !!n&&n.t==='d';};
const isF=(sh,p)=>{const n=get(sh.fs,p);return !!n&&n.t==='f';};
const rd=(sh,p)=>{const n=get(sh.fs,p);return n&&n.t==='f'?n.s:null;};
const modeOf=(sh,p)=>{const n=get(sh.fs,p);return n?n.m:-1;};
function put(sh,abs,node){let n=sh.fs;const parts=abs.slice(1).split('/');
  parts.slice(0,-1).forEach(s=>{if(!own(n.c,s)||n.c[s].t!=='d')n.c[s]=D({},0o755,n.o);n=n.c[s];});n.c[parts[parts.length-1]]=node;}
function del(sh,abs){const p=get(sh.fs,dirname(abs));if(p&&p.t==='d')delete p.c[basename(abs)];}
function base(sh,cwd){const fresh=newFS();
  for(const p of ['/etc','/tmp','/dev','/var/log','/var/spool/cron',HOME,HOME+'/documents',HOME+'/pictures'])if(!isD(sh,p))put(sh,p,clone(get(fresh,p)));
  for(const p of [HOME+'/hello.txt',HOME+'/.bashrc',HOME+'/documents/shopping.txt','/etc/hostname','/etc/shadow','/etc/passwd','/dev/null'])if(!isF(sh,p))put(sh,p,clone(get(fresh,p)));
  if(cwd){if(!isD(sh,cwd))put(sh,cwd,D());sh.cwd=cwd;}}
const cmdOf=r=>r.segs[0]?r.segs[0].cmd:'';
const argsOf=r=>r.segs[0]?r.segs[0].args:[];
const ran=(r,name)=>r.code===0&&cmdOf(r)===name;
const used=(r,name)=>r.segs.some(s=>s.cmd===name);
const flag=(r,ch)=>argsOf(r).some(a=>/^-[a-zA-Z]+$/.test(a)&&a.includes(ch));
const hits=(r,abs)=>argsOf(r).some(a=>norm(r.cwdBefore,a)===abs);
const showPath=p=>p===HOME?'~':p.startsWith(HOME+'/')?'~'+p.slice(HOME.length):p;
function allParts(r,sh){return this.parts(sh).every(p=>p[1]);}
