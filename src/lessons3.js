
/* ---------- 补充课程：插进对应的章节里 ---------- */
function addToChapter(ch,...ls){let i=LESSONS.length-1;while(i>=0&&LESSONS[i].ch!==ch)i--;LESSONS.splice(i+1,0,...ls);}
function addBefore(ch,...ls){LESSONS.splice(LESSONS.findIndex(l=>l.ch===ch),0,...ls);}
const CRON='/var/spool/cron/you',BRC=HOME+'/.bashrc';

addBefore('看长文件、找内容',
{ch:'自己查说明',title:'命令的说明书',
 teach:'<p>命令那么多，选项更多，没人全背得下来。干这行的人也是边用边查。所以比背命令更要紧的，是知道<b>去哪查</b>。</p><p><code>man</code> 是 manual（手册）的缩写。<code>man 命令名</code> 就能看到那条命令的说明。</p>',
 goal:'用 <code>man</code> 查一下 <code>ls</code> 是干什么的',sol:['man ls'],
 hints:['man 后面跟你想查的命令名。','<code>man ls</code>'],
 pre:sh=>base(sh,HOME),check:r=>ran(r,'man')&&argsOf(r)[0]==='ls',
 wrong:r=>ran(r,'man')?'查到了，不过查的不是 <code>ls</code>。':cmdOf(r)==='man'&&!argsOf(r).length?'man 后面要写上你想查哪条命令。':null,
 pass:'这里给的是一句话的要点。真机上的 man 是全屏的英文手册，很长，用上下键翻页，按 <code>q</code> 退出。看不懂英文也没关系，至少知道有这么个地方。'},
{ch:'自己查说明',title:'更快的查法',
 teach:'<p>man 太长，只想快速看一眼有哪些选项的时候，几乎每条命令都认一个通用的选项：<code>--help</code>。注意是<b>两个</b>减号。</p><p><code>命令名 --help</code></p>',
 goal:'用 <code>--help</code> 看一下 <code>mkdir</code> 的说明',sol:['mkdir --help'],
 hints:['命令名，空格，两个减号加 help。','<code>mkdir --help</code>'],
 pre:sh=>base(sh,HOME),check:r=>r.code===0&&cmdOf(r)==='mkdir'&&argsOf(r).includes('--help'),
 wrong:(r,sh)=>{if(cmdOf(r)==='mkdir'&&argsOf(r).includes('-help'))return '少了一个减号。单个减号后面跟的是单字母选项，完整单词的选项要用<b>两个</b>减号：<code>--help</code>。';
   if(ran(r,'mkdir')&&isD(sh,HOME+'/help'))return '你建了一个名叫 help 的文件夹。要写成 <code>--help</code>，两个减号开头，终端才知道它是选项。';return null;},
 pass:'以后遇到没见过的命令，先 <code>--help</code>，不够再 <code>man</code>。在这个 app 里还有第三条路：敲 <code>#</code> 加问题直接问。'},
{ch:'自己查说明',title:'翻翻自己敲过什么',
 teach:'<p>刚才那条很长的命令是怎么敲的来着？终端替你记着。<code>history</code> 会列出你敲过的所有命令，每条前面有编号。</p><p>更常用的是<b>上箭头</b>：按一下，上一条命令就回到输入行，再按就是更早的一条。底部按键里有。改两个字再回车，比重敲快得多。</p>',
 goal:'用 <code>history</code> 看看敲过的命令',sol:['history'],
 hints:['就是 history 这个单词。','<code>history</code>'],
 pre:sh=>base(sh,HOME),check:r=>ran(r,'history'),
 pass:'从第一条到刚才这条都在。记住两个省力的键：<b>上箭头</b>找回之前的命令，<b>Tab</b> 补全名字。熟练的人敲命令快，一大半靠的是这两个键。'}
);

addToChapter('看长文件、找内容',
{ch:'看长文件、找内容',title:'在一堆文件里找',
 teach:'<p>有时候不知道要找的字在哪个文件里，只知道大概在某个目录下。给 grep 加上 <code>-r</code>（recursive，递归），后面跟一个<b>目录</b>，它就会把里面所有文件、所有子目录翻一遍。</p><p><code>grep -r 要找的字 目录</code></p><p><code>logs</code> 里现在不止一份日志，还有一个 <code>old</code> 子目录。</p>',
 goal:'在整个 <code>logs</code> 目录里找出所有带 <code>ERROR</code> 的行',sol:['grep -r ERROR logs'],
 hints:['grep -r，要找的字，最后写目录名。','<code>grep -r ERROR logs</code>'],
 pre:sh=>{base(sh,HOME);mkLogs(sh);put(sh,LOGS+'/old/app-old.log',F(logText(12,[5,11],'app')));},needs:[LOGS+'/old/app-old.log'],
 check:r=>r.code===0&&cmdOf(r)==='grep'&&/app-old\.log/.test(r.out)&&/app\.log:/.test(r.out),
 wrong:r=>cmdOf(r)==='grep'&&/Is a directory/.test(r.err)?'<code>Is a directory</code>：你给的是目录，grep 默认只认文件。加上 <code>-r</code> 让它钻进目录里去找。':null,
 pass:'每一行最前面多了文件名，告诉你这行是在哪个文件里找到的。“这句报错到底是哪个文件打出来的”，查的时候就用它。'},
{ch:'看长文件、找内容',title:'只取每行的一段',
 teach:'<p>很多文件每行是用同一个符号隔开的几段。比如 <code>/etc/passwd</code> 记着系统里所有的用户，一行一个，各段之间用冒号隔开，第一段是用户名。</p><p><code>cut</code> 能把每行切开，只留你要的那几段：</p><p><code>cut -d: -f1 文件</code></p><p><code>-d</code> 后面是分隔符（delimiter），<code>-f</code> 后面是要第几段（field）。</p>',
 goal:'只列出 <code>/etc/passwd</code> 里每行的用户名',sol:['cut -d: -f1 /etc/passwd'],
 hints:['分隔符是冒号，要第 1 段。','<code>cut -d: -f1 /etc/passwd</code>'],
 pre:sh=>base(sh,HOME),needs:['/etc/passwd'],
 check:r=>r.code===0&&used(r,'cut')&&r.out.trim()==='root\nyou',
 wrong:r=>{if(cmdOf(r)!=='cut')return null;if(/you must specify/.test(r.err))return 'cut 需要你用 <code>-f</code> 告诉它要第几段。';
   if(r.code===0&&r.out.includes(':'))return '切出来的还带着冒号，说明分隔符或段号不对。分隔符用 <code>-d:</code>，第一段用 <code>-f1</code>。';
   if(r.code===0)return '切出来的不是第一段。用户名在每行的最前面，是 <code>-f1</code>。';return null;},
 pass:'这台机器上有两个用户：root 和你。可以先 <code>cat /etc/passwd</code> 看看原文，再对比切出来的结果。'}
);

addToChapter('一次对付一批',
{ch:'一次对付一批',title:'把报错扔掉',
 teach:'<p>从根目录开始找东西，会翻到一些不让你看的目录，于是屏幕上夹着一堆 <code>Permission denied</code>，真正的结果反而被淹没了。</p><p>其实命令往外输出的东西分<b>两路</b>：一路是正常结果，一路是报错。之前学的 <code>&gt;</code> 只改道正常结果。改道报错那一路，要写 <code>2&gt;</code>。</p><p><code>/dev/null</code> 是系统里的一个黑洞，写进去的东西直接消失。所以：</p><p><code>命令 2&gt;/dev/null</code></p><p>就是“报错我不看，扔掉”。</p>',
 goal:'从根目录 <code>/</code> 找名叫 <code>hostname</code> 的文件，并且不显示报错',sol:['find / -name hostname 2>/dev/null'],
 hints:['先写完整的 find，然后在最后加上 2&gt;/dev/null。','<code>find / -name hostname 2&gt;/dev/null</code>'],
 pre:sh=>base(sh,HOME),needs:['/etc/hostname'],
 check:r=>cmdOf(r)==='find'&&/\/etc\/hostname/.test(r.out)&&r.err===''&&r.line.includes('2>'),
 wrong:r=>{if(cmdOf(r)!=='find')return null;
   if(/Permission denied/.test(r.err)&&/hostname/.test(r.out))return '找到了，但结果里夹着 <code>Permission denied</code> 的报错。在命令最后加上 <code>2&gt;/dev/null</code> 把报错扔掉。';
   if(r.line.includes('>')&&!r.line.includes('2>')&&r.out==='')return '你用的是普通的 <code>&gt;</code>，它把<b>正常结果</b>改道了，所以结果没了，报错还在。要改道的是报错那一路，写 <code>2&gt;</code>。';return null;},
 pass:'干净了，只剩结果。<code>2&gt;/dev/null</code> 在各种教程里到处都是，以后见到就知道是在扔报错。数字 2 是报错这一路的编号，正常结果是 1，平时省略不写。'}
);

addToChapter('权限',
{ch:'权限',title:'这个文件不是我的',
 teach:'<p><code>ls -l</code> 里权限后面那一列是文件的<b>主人</b>。权限的第一组只对主人有效，所以文件是谁的很要紧。</p><p>主目录里有一份 <code>shared.txt</code>，主人是 root。它在你的地盘里，可你改不了它。用 sudo 建出来或复制出来的文件就会这样，这是很常见的坑。</p><p><code>chown</code> 是 change owner：换主人。换主人这件事本身只有 root 能做，所以要加 sudo。</p><p><code>sudo chown 新主人 文件</code></p>',
 goal:'把 <code>shared.txt</code> 的主人改成你自己（用户名是 <code>you</code>）',sol:['sudo chown you shared.txt'],
 hints:['sudo chown，新主人的名字，文件名。','<code>sudo chown you shared.txt</code>'],
 pre:sh=>{base(sh,HOME);put(sh,HOME+'/shared.txt',F('上个月的账目\n',0o644,'root'));},needs:[HOME+'/shared.txt'],
 check:(r,sh)=>{const n=get(sh.fs,HOME+'/shared.txt');return !!n&&n.o==='you';},
 wrong:r=>{if(cmdOf(r)==='chown'&&/Operation not permitted/.test(r.err))return '<code>Operation not permitted</code>：不允许这样操作。换主人只有 root 能做，在前面加上 <code>sudo</code>。';
   if(cmdOf(r)==='chown'&&/invalid user/.test(r.err))return '<code>invalid user</code>：系统里没有这个用户。你的用户名是 <code>you</code>。';
   if(ran(r,'chmod'))return '<code>chmod</code> 改的是权限，这一步要改的是主人，用 <code>chown</code>。';return null;},
 pass:'现在它是你的了，<code>ls -l shared.txt</code> 能看到主人那一列变成了 you。以后遇到“明明在我的目录里却改不了”，先 <code>ls -l</code> 看主人是谁。'}
);

addToChapter('变量',
{ch:'变量',title:'给长命令起个短名',
 teach:'<p>有些命令天天敲，又长。可以给它起个<b>别名</b>：</p><p><code>alias 短名=\'完整的命令\'</code></p><p>和定义变量一样，等号两边不能有空格。完整的命令里有空格，所以要用引号包起来。</p><p>最经典的一个：把 <code>ls -l</code> 起名叫 <code>ll</code>。</p>',
 goal:'定义别名 <code>ll</code>，内容是 <code>ls -l</code>，然后用它一次',sol:["alias ll='ls -l'",'ll'],
 hints:["alias，空格，ll 等号，然后用单引号包住 ls -l。","<code>alias ll='ls -l'</code>，然后敲 <code>ll</code>"],
 pre:sh=>{base(sh,HOME);delete sh.aliases.ll;},
 parts:sh=>[['别名 ll 的内容是 ls -l',sh.aliases.ll==='ls -l'],['敲 ll 用它一次',false]],
 check:(r,sh)=>sh.aliases.ll==='ls -l'&&r.code===0&&r.segs.some(s=>s.alias==='ll'),
 wrong:(r,sh)=>{if(own(sh.aliases,'ll')&&sh.aliases.ll!=='ls -l')return `别名 <code>ll</code> 现在的内容是“${sh.aliases.ll}”，不是 <code>ls -l</code>。多半是没加引号，空格后面的部分被丢掉了。用单引号把 <code>ls -l</code> 整个包起来，重新定义一次。`;
   if(cmdOf(r)==='alias'&&r.code!==0)return '等号两边不能有空格，命令要用引号包起来。';
   if(sh.aliases.ll==='ls -l'&&cmdOf(r)==='alias')return '+定义好了。现在直接敲 <code>ll</code> 试试。';return null;},
 pass:'敲 <code>ll</code> 就等于敲了 <code>ls -l</code>。光敲 <code>alias</code> 能看到现在有哪些别名。'},
{ch:'变量',title:'让设置一直有效',
 teach:'<p>别名和变量有个问题：只在当前这个终端里有效，关掉再开就没了。</p><p>主目录里有个隐藏文件 <code>.bashrc</code>，<b>每次打开终端，里面的命令都会自动执行一遍</b>。把 alias 那一行写进去，它就永远有效了。</p><p>往文件末尾加一行，用 <code>echo</code> 配 <code>&gt;&gt;</code>。千万别用一个 <code>&gt;</code>，那会把整个配置文件盖掉。</p><p>写进去以后，当前这个终端还不知道。<code>source 文件</code> 的意思是“现在就把这个文件里的命令执行一遍”。</p>',
 goal:'把别名 <code>la</code>（内容是 <code>ls -a</code>）写进 <code>~/.bashrc</code>，并让它立刻生效',sol:['echo "alias la=\'ls -a\'" >> ~/.bashrc','source ~/.bashrc'],
 hints:['第一条：echo，用双引号包住整句 alias la=\'ls -a\'，然后 &gt;&gt; ~/.bashrc。第二条：source ~/.bashrc。','<code>echo "alias la=\'ls -a\'" &gt;&gt; ~/.bashrc</code>，然后 <code>source ~/.bashrc</code>'],
 pre:sh=>{base(sh,HOME);put(sh,BRC,F('# 这个文件里的命令，每次打开终端都会自动执行一遍\n'));delete sh.aliases.la;},needs:[BRC],
 parts:sh=>[['.bashrc 里有 alias la 那一行',/^\s*alias la=(['"])ls -a\1\s*$/m.test(rd(sh,BRC)||'')],['用 source 让它生效',sh.aliases.la==='ls -a']],
 check:allParts,
 wrong:(r,sh)=>{const s=rd(sh,BRC)||'';
   if(r.segs.some(x=>x.redir&&x.redir.op==='>'&&norm(r.cwdBefore,x.redir.file)===BRC))return '你用的是一个 <code>&gt;</code>，<code>.bashrc</code> 原来的内容被盖掉了。在真机上这会把你所有的终端配置清空。点帮助里的“重来这一步”恢复，然后用 <code>&gt;&gt;</code>。';
   if(/alias la=ls\s*$/m.test(s)||/alias la=ls -a\s*$/m.test(s))return '写进文件的那一行里，<code>ls -a</code> 外面的引号不见了。因为最外层你也用了单引号，两层打架了。最外面换成<b>双引号</b>，里面保留单引号。点帮助里的“重来这一步”再试。';
   if(sh.aliases.la==='ls -a'&&!/alias la=/.test(s))return '别名是有了，但只在当前终端里，没写进 <code>.bashrc</code>，关掉就没了。';return null;},
 pass:'以后每次打开终端，<code>la</code> 都在。变量也是一样的做法，往 <code>.bashrc</code> 里加一行 <code>export 名字=内容</code>。用 <code>cat ~/.bashrc</code> 可以看到你加的那一行。'}
);

addToChapter('编辑文件',
{ch:'编辑文件',title:'写一个自己的脚本',
 teach:'<p>之前运行过别人写好的脚本，现在自己写一个。脚本就是一个文本文件，里面一行一条命令。</p><p>第一行习惯写上 <code>#!/bin/bash</code>，告诉系统“这个文件用 bash 来执行”。后面想执行什么命令，就一行行写下去。</p><p>写完别忘了：新建的文件默认没有运行权限。</p>',
 goal:'写一个脚本 <code>hi.sh</code>，让它运行时打出 <code>hello</code>，然后把它运行起来',
 sol:['nano hi.sh',{write:[HOME+'/hi.sh','#!/bin/bash\necho hello\n']},'chmod +x hi.sh','./hi.sh'],
 solText:'<code>nano hi.sh</code>，写两行：<code>#!/bin/bash</code> 和 <code>echo hello</code>，保存退出；然后 <code>chmod +x hi.sh</code>，再 <code>./hi.sh</code>',
 hints:['三件事：用 nano 写文件，加运行权限，运行。文件里写一行 echo hello 就够了。','<code>nano hi.sh</code> 里写 <code>echo hello</code>，保存退出，<code>chmod +x hi.sh</code>，<code>./hi.sh</code>'],
 pre:sh=>{base(sh,HOME);del(sh,HOME+'/hi.sh');},
 parts:sh=>[['有 hi.sh，里面有一条能打出 hello 的命令',/^\s*echo\b.*hello/m.test(rd(sh,HOME+'/hi.sh')||'')],['它有运行权限',isF(sh,HOME+'/hi.sh')&&xbit(sh,HOME+'/hi.sh')],['把它运行起来',false]],
 check:(r,sh)=>xbit(sh,HOME+'/hi.sh')&&r.code===0&&/hello/.test(r.out)&&r.segs.some(s=>s.cmd.includes('/')&&norm(r.cwdBefore,s.cmd)===HOME+'/hi.sh'),
 wrong:(r,sh)=>{if(r.edited&&!isF(sh,HOME+'/hi.sh'))return '退出来了，但 <code>hi.sh</code> 没有保存。再进去一次，写完先点“^O 保存”。';
   if(r.edited&&!/^\s*echo\b.*hello/m.test(rd(sh,HOME+'/hi.sh')||''))return '文件存好了，但里面没有能打出 hello 的命令。再打开它，加一行 <code>echo hello</code>。';
   if(/Permission denied/.test(r.err)&&/hi\.sh/.test(r.line))return '<code>Permission denied</code>：新写的文件没有运行权限。先 <code>chmod +x hi.sh</code>。';return null;},
 pass:'你写的第一个脚本跑起来了。把每天重复敲的几条命令写进一个脚本，以后一条命令就全做完，这就是自动化的起点。'}
);

addBefore('装软件',
{ch:'服务',title:'服务是不是在跑',
 teach:'<p>网站、数据库、远程登录这些，是一直在后台运行、随时等着干活的程序，叫<b>服务</b>。服务器存在的意义就是把它们跑稳。</p><p>管理服务的命令是 <code>systemctl</code>：</p><p><code>systemctl status 服务名</code></p><p>看一个服务现在的状态。这台机器上的网站服务叫 <code>nginx</code>。</p>',
 goal:'看一下 <code>nginx</code> 服务的状态',sol:['systemctl status nginx'],
 hints:['systemctl，status，服务名，三个词。','<code>systemctl status nginx</code>'],
 pre:sh=>{base(sh,HOME);const s=sh.services.nginx;s.active=true;if(!sh.procs.some(p=>p.cmd==='nginx'))sh.procs.push({pid:590,user:'root',cpu:0.1,mem:1.2,cmd:'nginx'});},
 check:r=>cmdOf(r)==='systemctl'&&argsOf(r)[0]==='status'&&/^nginx/.test(argsOf(r)[1]||'')&&r.code===0,
 wrong:r=>cmdOf(r)==='systemctl'&&/could not be found/.test(r.err)?'<code>could not be found</code>：没有叫这个名字的服务，检查拼写。光敲 <code>systemctl</code> 能列出这台机器上有哪些服务。':null,
 pass:'重点看 <code>Active</code> 那一行：<code>active (running)</code> 就是正在正常运行。<code>Loaded</code> 那行末尾的 <code>enabled</code> 表示它开机会自动启动。'},
{ch:'服务',title:'把停着的服务启动起来',
 teach:'<p>这台机器上还装了数据库 <code>mysql</code>，但它现在没在运行。可以先 <code>systemctl status mysql</code> 看一眼，会看到 <code>inactive (dead)</code>。</p><p><code>systemctl start 服务名</code> 启动，<code>stop</code> 停止，<code>restart</code> 重启。看状态谁都可以，但启动和停止是动系统，要 sudo。</p>',
 goal:'把 <code>mysql</code> 服务启动起来',sol:['sudo systemctl start mysql'],
 hints:['sudo systemctl start 后面跟服务名。','<code>sudo systemctl start mysql</code>'],
 pre:sh=>{base(sh,HOME);sh.services.mysql.active=false;sh.procs=sh.procs.filter(p=>p.cmd!=='mysqld');},
 check:(r,sh)=>sh.services.mysql.active,
 wrong:r=>/Interactive authentication required/.test(r.err)?'<code>Interactive authentication required</code>：需要验证身份，也就是说这个操作普通用户不能做。在前面加 <code>sudo</code>。':null,
 pass:'启动成功，照例一声不吭。再 <code>systemctl status mysql</code> 就能看到它变成 <code>active (running)</code> 了。改完配置文件之后，要 <code>restart</code> 对应的服务才会生效，这是最常用的一条。'},
{ch:'服务',title:'让它开机自己启动',
 teach:'<p><code>start</code> 只管这一次。机器重启之后，mysql 又会回到没运行的状态。</p><p><code>enable</code> 的意思是“以后每次开机都自动启动”。它和 start 是两回事：start 管现在，enable 管以后。新装的服务通常两条都要敲。</p>',
 goal:'让 <code>mysql</code> 开机自动启动',sol:['sudo systemctl enable mysql'],
 hints:['把上一步的 start 换成 enable。','<code>sudo systemctl enable mysql</code>'],
 pre:sh=>{base(sh,HOME);sh.services.mysql.enabled=false;},
 check:(r,sh)=>sh.services.mysql.enabled,
 wrong:r=>/Interactive authentication required/.test(r.err)?'这也是动系统的操作，要加 <code>sudo</code>。':null,
 pass:'那句 <code>Created symlink</code> 是它在系统的开机清单里登记了一下。反过来取消自启是 <code>disable</code>。'}
);

addToChapter('网络',
{ch:'网络',title:'开着哪些端口',
 teach:'<p>一台机器上可以同时跑很多服务，它们靠<b>端口</b>来区分，端口就是一个编号。比如网站默认用 80，远程登录 ssh 用 22，mysql 用 3306。</p><p>“网站打不开”的时候，要查的一件事就是：那个端口到底有没有程序在守着。</p><p><code>ss -tln</code> 列出这台机器上所有正在等人来连的端口。三个字母是：<code>t</code> 只看 TCP，<code>l</code> 只看在监听的，<code>n</code> 端口显示成数字。</p>',
 goal:'用 <code>ss -tln</code> 看这台机器开着哪些端口',sol:['ss -tln'],
 hints:['ss 后面跟 -tln。','<code>ss -tln</code>'],
 pre:sh=>base(sh,HOME),check:r=>(ran(r,'ss')||ran(r,'netstat'))&&flag(r,'l'),
 wrong:r=>ran(r,'ss')?'加上 <code>-tln</code> 这三个选项。':null,
 pass:'看 <code>Local Address:Port</code> 那一列，冒号后面是端口号。前面是 <code>0.0.0.0</code> 的，表示任何人都能从外面连进来；是 <code>127.0.0.1</code> 的，只有这台机器自己能连。数据库一般就该是后一种。'}
);

addBefore('毕业大考',
{ch:'定时任务',title:'看看有哪些定时任务',
 teach:'<p>备份、清理日志这类事，适合让机器每天半夜自己做。Linux 里管这个的叫 <b>cron</b>，每个用户有一张自己的定时任务表。</p><p><code>crontab -l</code>（list）查看你的任务表。</p><p>表里每一行是一个任务，前面五段是时间，后面是要执行的命令。五段依次是：<b>分 时 日 月 星期</b>，星号表示“每一个”。</p><p>比如 <code>0 4 * * *</code> 就是：每月每天的 4 点 0 分。</p>',
 goal:'看一下你现在的定时任务',sol:['crontab -l'],
 hints:['crontab 加上 -l。','<code>crontab -l</code>'],
 pre:sh=>{base(sh,HOME);put(sh,CRON,F('0 4 * * * /home/you/scripts/cleanup.sh\n'));},
 check:r=>ran(r,'crontab')&&argsOf(r).includes('-l'),
 wrong:r=>cmdOf(r)==='crontab'&&!argsOf(r).length?'crontab 后面要带选项：看任务表是 <code>-l</code>。':null,
 pass:'现在有一个任务：每天凌晨 4 点整，运行 <code>cleanup.sh</code>。'},
{ch:'定时任务',title:'加一个定时任务',
 teach:'<p><code>crontab -e</code>（edit）会用编辑器打开你的任务表，改完保存退出就生效了。</p><p>再对一遍五段时间：<b>分 时 日 月 星期</b>。要“每天凌晨 3 点整”，就是分钟写 0，小时写 3，后面三段都是星号。</p><p>命令那一段要写<b>完整的绝对路径</b>，因为 cron 运行时并不在你的主目录里。</p>',
 goal:'加一条任务：每天凌晨 3 点整，运行 <code>/home/you/scripts/backup.sh</code>',
 sol:['crontab -e',{write:[CRON,'0 4 * * * /home/you/scripts/cleanup.sh\n0 3 * * * /home/you/scripts/backup.sh\n']}],
 solText:'<code>crontab -e</code>，在新的一行写 <code>0 3 * * * /home/you/scripts/backup.sh</code>，保存后退出',
 hints:['<code>crontab -e</code> 打开，另起一行。时间那五段是：0 3 * * *','新的一行写：<code>0 3 * * * /home/you/scripts/backup.sh</code>，各段之间用空格隔开，然后保存、退出。'],
 pre:sh=>{base(sh,HOME);put(sh,CRON,F('0 4 * * * /home/you/scripts/cleanup.sh\n'));},
 check:(r,sh)=>/^0\s+3\s+\*\s+\*\s+\*\s+\/home\/you\/scripts\/backup\.sh\s*$/m.test(rd(sh,CRON)||''),
 wrong:(r,sh)=>{if(!r.edited)return null;const s=rd(sh,CRON)||'',l=lines(s).find(x=>/backup\.sh/.test(x));
   if(!l)return '任务表里还没有 <code>backup.sh</code> 那一行。是不是没保存就退出了？';
   if(!/\/home\/you\/scripts\/backup\.sh/.test(l))return '命令要写完整的绝对路径：<code>/home/you/scripts/backup.sh</code>。';
   const f=l.trim().split(/\s+/);
   if(f.length<6)return `时间要写满五段：分 时 日 月 星期。你现在只写了 ${f.length-1} 段。`;
   if(f[0]==='3'&&f[1]==='0')return '前两段写反了。第一段是<b>分钟</b>，第二段才是<b>小时</b>。凌晨 3 点整是 <code>0 3</code>。';
   return '时间那五段不对。每天凌晨 3 点整是 <code>0 3 * * *</code>：0 分，3 点，后面三个星号。';},
 pass:'保存的那一刻就生效了，不用重启什么。写 cron 最容易犯的错就是把分和时写反，记住顺序是从小到大：分、时、日、月。'}
);
