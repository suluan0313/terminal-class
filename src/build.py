import re
p='src/index.before-full.html';s=open(p,encoding='utf8').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:70],s.count(a))
    s=s.replace(a,b)
A=s.index('/*CORE-START*/')+len('/*CORE-START*/');B=s.index('/*CORE-END*/')
core=s[A:B]
i=core.index("const P=HOME+'/practice';");j=core.index("\n];\n\nconst NEUTRAL")
lessons=core[i:j];tail=core[j+len("\n];\n\n"):]
def lrep(a,b):
    global lessons
    assert lessons.count(a)==1,(a[:60],lessons.count(a))
    lessons=lessons.replace(a,b)
lrep("check:(r,sh)=>LESSONS[LESSONS.length-1].parts(sh).every(p=>p[1]),","check:allParts,")
lessons=lessons.replace("ch:'结业小考'","ch:'第一次小考'")
lrep("这些就是每天在真 Linux 上敲得最多的命令。","这些就是每天在真 Linux 上敲得最多的命令。基础打完了，后面开始学真正干活用的本事。")
def trep(a,b):
    global tail
    assert tail.count(a)==1,(a[:60],tail.count(a))
    tail=tail.replace(a,b)
trep("const NEUTRAL=new Set(['ls','pwd','cat','clear','help','history','whoami','hostname','date','head','tail','grep','wc','echo']);",
"const NEUTRAL=new Set(['ls','pwd','cat','clear','help','history','whoami','hostname','date','head','tail','grep','wc','echo','less','more','sort','uniq','find','which','man','env','ps','top','jobs','df','du','free','uname','uptime','tree','ping','curl','ip','ifconfig']);")
trep("const DID={","const DID={chmod:()=>'改了权限',tar:()=>'tar 执行成功了',kill:()=>'结束了进程',export:()=>'设置了变量',")
trep("  if(r.notFound){const n=r.notFound;","""  if(r.notFound){const n=r.notFound;
    if(/^\\s*[A-Za-z_]\\w*\\s+=|^\\s*[A-Za-z_]\\w*=\\s/.test(r.line))return {msg:'定义变量时，<b>等号两边不能有空格</b>。有了空格，终端会把等号前面的名字当成一条命令去执行，所以报找不到。把空格去掉，连着写。',simple:true,count:true};
    if(own(PKG,n))return {msg:L.wrong&&L.wrong(r,sh)||`<code>${n}</code> 这个软件还没装，所以找不到。装上就能用：<code>sudo apt install ${n}</code>`,simple:true,count:true};""")
trep("""  if(custom)return {msg:custom,simple:false,count:true};""","""  if(custom&&custom[0]==='+')return {msg:custom.slice(1),simple:true,count:false,custom:true};
  if(custom)return {msg:custom,simple:false,count:true,custom:true};""")
trep("""    if(/Not a directory/.test(e))""","""    if(/are you root|lock file/.test(e))return {msg:'装软件、更新软件要改动系统，普通用户没这个权限。在命令最前面加上 <code>sudo</code>。',simple:false,count:true};
    if(/Permission denied|Operation not permitted/.test(e))return {msg:'<code>Permission denied</code> 是“权限不够”。东西是在的，但你现在的身份不被允许这么做。用 <code>ls -l</code> 可以看它的权限和主人；如果确实是要动系统的东西，在命令前面加 <code>sudo</code>。',simple:false,count:true};
    if(/No such process/.test(e))return {msg:'没有这个编号的进程。用 <code>ps aux</code> 或 <code>top</code> 再确认一下 PID。',simple:false,count:true};
    if(/Unable to locate package/.test(e))return {msg:'仓库里没有叫这个名字的软件，检查拼写。',simple:false,count:true};
    if(/Name or service not known|Could not resolve host/.test(e))return {msg:'这个地址查不到对应的机器，多半是拼错了。',simple:false,count:true};
    if(/Cannot open|does not look like a tar/.test(e))return {msg:'tar 打不开这个包：要么路径不对，要么它不是一个压缩包。',simple:false,count:true};
    if(/Not a directory/.test(e))""")
trep("""  [/command not found/,'找不到这条命令'],""","""  [/command not found/,'找不到这条命令'],[/Permission denied/,'权限不够'],[/Operation not permitted/,'不允许这样操作'],
  [/cannot open directory ('[^']*')/,'打不开目录 $1'],[/cannot open ('[^']*') for reading/,'无法读取 $1'],[/changing permissions of ('[^']*')/,'修改 $1 的权限'],
  [/invalid mode: ('[^']*')/,'无效的权限写法 $1'],[/missing operand after ('[^']*')/,'在 $1 后面缺少操作对象'],
  [/\\((\\d+)\\) - No such process/,'($1) 没有这个进程'],[/arguments must be process or job IDs/,'参数必须是进程号或任务号'],
  [/Could not open lock file (\\S+) - open \\(13/,'无法打开锁文件 $1（错误 13'],[/Unable to lock directory (\\S+)/,'无法锁定目录 $1'],
  [/Unable to acquire the dpkg frontend lock \\((\\S+)\\), are you root\\?/,'拿不到 dpkg 的锁（$1），你是 root 吗？'],[/Unable to locate package (\\S+)/,'找不到软件包 $1'],
  [/Invalid operation (\\S+)/,'无效的操作 $1'],[/Name or service not known/,'查不到这个名字对应的机器'],[/Destination address required/,'缺少目标地址'],
  [/\\(6\\) Could not resolve host: (\\S+)/,'(6) 解析不了主机名 $1'],[/\\(7\\) Failed to connect to (\\S+) port (\\d+): Connection refused/,'(7) 连不上 $1 的 $2 端口：对方拒绝连接'],
  [/(\\S+): Cannot stat/,'$1：找不到'],[/Cannot open/,'打不开'],[/Exiting with failure status due to previous errors/,'因为前面的错误，以失败状态退出'],
  [/Error is not recoverable: exiting now/,'这个错误没法挽回，现在退出'],[/This does not look like a tar archive/,'这看起来不是一个 tar 包'],
  [/Cowardly refusing to create an empty archive/,'不肯创建一个空的包（没说要打包什么）'],[/Removing leading `\\/' from member names/,'把包里文件名开头的 / 去掉了（这只是提醒，不是出错）'],
  [/You must specify one of the '-Acdtrux' options/,'必须指定 c、x、t 这类操作中的一个'],[/Refusing to read or write archive contents from terminal \\(missing -f option\\)/,'没有用 -f 指定包的文件名'],
  [/option requires an argument -- ('[^']*')/,'选项 $1 后面需要跟一个参数'],[/unknown predicate `([^']*)'/,'不认识的条件 $1'],[/missing argument to `([^']*)'/,'$1 后面缺少参数'],
  [/No manual entry for (\\S+)/,'没有 $1 的说明'],[/What manual page do you want\\?/,'你想看哪条命令的说明？'],[/Usage: grep.*/,'用法：grep 要找的字 文件名'],
  [/syntax error near unexpected token `(&&|;|\\|\\|)'/,'语法错误：$1 旁边缺了命令'],""")
lrep("多出来一个 <code>.secret</code>。","多出来 <code>.secret</code> 和 <code>.bashrc</code>（后面那个是终端的配置文件，以后会用到）。")
tail=tail.replace("'tree','ping','curl','ip','ifconfig']);","'tree','ping','curl','ip','ifconfig','id','ss','netstat','journalctl','crontab','cut','alias']);")
trep("    if(/No such process/.test(e))","""    if(/Interactive authentication required/.test(e))return {msg:'<code>Interactive authentication required</code>：需要验证身份。启动、停止服务是动系统的操作，在前面加 <code>sudo</code>。',simple:false,count:true};
    if(/could not be found|service not found/.test(e))return {msg:'没有叫这个名字的服务，检查拼写。光敲 <code>systemctl</code> 能列出有哪些服务。',simple:false,count:true};
    if(/no crontab for/.test(e))return {msg:'你现在还没有任何定时任务。用 <code>crontab -e</code> 可以新建。',simple:false,count:true};
    if(/No such process/.test(e))""")
trep("  [/command not found/,'找不到这条命令'],","""  [/command not found/,'找不到这条命令'],
  [/Failed to (\\w+) (\\S+): Interactive authentication required\\./,'无法对 $2 执行 $1：需要验证身份'],[/Failed to (\\w+) unit: Interactive authentication required\\./,'无法执行 $1：需要验证身份'],
  [/See system logs and '([^']*)' for details\\./,'详情请看系统日志和 $1'],[/Unit (\\S+) could not be found\\./,'找不到 $1 这个服务'],[/Failed to (\\w+) (\\S+): Unit \\S+ not found\\./,'无法对 $2 执行 $1：没有这个服务'],
  [/Unknown command verb (\\S+)\\./,'不认识的操作 $1'],[/Too few arguments\\./,'参数太少'],[/(\\S+) is not active, cannot reload\\./,'$1 没在运行，没法重新加载'],
  [/no crontab for (\\S+)/,'$1 还没有定时任务表'],[/usage: crontab.*/,'用法：crontab -l 查看，-e 编辑，-r 删除'],[/changing ownership of ('[^']*')/,'修改 $1 的主人'],[/invalid user: ('[^']*')/,'没有这个用户 $1'],
  [/you must specify a list of bytes, characters, or fields/,'必须指明要哪几段（用 -f）'],[/invalid field value ('[^']*')/,'无效的段号 $1'],[/alias: (\\S+): not found/,'alias：没有 $1 这个别名'],
  [/source: filename argument required/,'source：后面要跟文件名'],[/is a directory/,'是一个目录'],""")
newcore='\n'+open('src/engine.js',encoding='utf8').read()+'\n'+lessons+'\n];\n'+open('src/lessons2.js',encoding='utf8').read()+'\n'+open('src/lessons3.js',encoding='utf8').read()+'\n'+tail
s=s[:A]+newcore+s[B:]
open('index.html','w',encoding='utf8').write(s)
open('/tmp/core.js','w',encoding='utf8').write(newcore)
