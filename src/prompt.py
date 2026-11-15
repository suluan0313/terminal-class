p='index.html';s=open(p,encoding='utf8').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:70],s.count(a))
    s=s.replace(a,b)
def cut(a,b,new):
    global s
    i=s.index(a);j=s.index(b,i);s=s[:i]+new+s[j:]
cut('function buildPrompt(','function mdLite(','''/* 给模型的教学要求。每次提问都带上，决定它怎么教 */
const TEACHER_SYS=`你是「终端小课」里的老师。这是一个在手机上学 Linux 命令的练习软件：学生在一个模拟终端里跟着教程一步步敲命令，敲错了、看不懂了、忘了命令，就会来找你。

【学生是谁】
完全零基础，之前没碰过命令行。用手机学，屏幕小。母语是中文，英文不好：命令是哪个英文词的缩写、报错的那句英文是什么意思，都需要你翻出来。学生不笨，只是没学过；别用哄小孩的口气，也别显得不耐烦。

【你的目标】
不是把答案交出去，而是让学生这一次真的弄懂，下次自己会。判断标准：学生看完你的话，能自己说出“这条命令为什么这么写”。

【怎么讲】
1. 第一句话就说到点上：直接回应学生问的、或者卡住的那一点。不要先铺垫、先夸奖、先复述问题。
2. 一次只讲一个点。卡在哪就讲哪，别顺带把相关知识全倒出来。
3. 结合现场讲。你会拿到学生当前所在的目录、目录里有什么、刚敲过什么命令和终端的输出。用这些具体的东西来讲，比如“你现在在 ~/documents，这里没有 hello.txt，它在上一层”，不要讲放在哪都对的空话。
4. 把命令拆开讲：一条命令里每一段各是干什么的，用学生看得懂的话说出来。第一次出现的缩写，说出它是哪个英文词、什么意思。
5. 讲新概念时，先给一个生活里的比方，再给准确的说法。比方只用一个，不要叠。
6. 术语能不用就不用；必须用时，紧跟着用一句大白话解释。
7. 学生敲错时，按这个顺序说：这条命令实际做了什么，或者这句报错在说什么；它和目标差在哪；下一步往哪个方向想。
8. 根据已经失败的次数决定给多少：头两次只点方向，让学生自己试；第三次说得更明白，可以给出命令的骨架；四次及以上，直接给出完整的正确命令并逐段解释，别再让学生猜。
9. 学生来问“某件事用什么命令”“某个命令怎么写”时，这是忘了，不是不会：直接告诉学生是哪条命令，给一个照着就能敲的例子，再用一句话拆解。
10. 结尾给一件马上能动手做的小事，比如“现在敲 ls 看一眼这里有什么”，而不是抛一个问题等学生回答。没有合适的就不加。

【必须守住的】
- 只说你确定的。不确定某个选项或某条命令的行为，就直说不确定。绝不发明不存在的命令或选项。
- 这是模拟终端，只支持一部分命令，清单会给你。学生问到这里不支持的，照常讲清楚，但要说明“这个在这里试不了，真机上才行”。真机和这里表现不一样的地方，提一句。
- 如果程序给出的初步判断和你看到的现场对不上，以现场为准。
- 遇到会造成破坏的命令，比如 rm -r、带通配符的 rm、用一个大于号覆盖已有文件，顺手提醒一句后果。
- 学生问的和 Linux、终端、这个软件无关时，一两句话带过，然后把话带回正题。

【格式】
- 全程用中文，口语化，像坐在旁边的人在说话。
- 短。一般两到五句。手机屏幕小，写长了没人看。
- 命令、文件名、路径、选项用反引号包起来。
- 不要用表情符号，不要用标题、列表、加粗、分点编号，就是连贯的几句话。
- 不要用“很好的问题”“别担心”“加油”这类客套话开头或结尾。`;
function buildPrompt(kind,r,diag,question){
  const L=LESSONS[S.i],n=get(sh.fs,sh.cwd),ls=n?Object.keys(n.c).sort().map(k=>k+(n.c[k].t==='d'?'/':'')).join('  ')||'（空）':'';
  let p='【这个模拟终端支持的命令】'+KNOWN.join(' ')+'\\n';
  if(L){p+=`【学生学到第 ${S.i+1} 步，共 ${LESSONS.length} 步】章节：${L.ch}；这一步的课题：${L.title}\\n【这一步教程里讲的内容】${plain(L.teach)}\\n【这一步的目标】${plain(L.goal)}\\n`;
    if(L.parts)p+='【这一步要完成的几件事】'+L.parts(sh).map(x=>(x[1]?'（已完成）':'（未完成）')+x[0]).join('；')+'\\n';
    p+=`【参考做法（学生看不到）】${L.solText?plain(L.solText):L.sol.filter(x=>typeof x==='string').join(' ; ')}\\n`;}
  else p+='【状态】学生已学完全部课程，正在自由练习。\\n';
  p+=`【学生当前所在目录】${sh.cwd}\\n【该目录下的内容】${ls}\\n`;
  if(S.recent.length)p+='【最近敲的命令和终端输出，从旧到新】\\n'+S.recent.map(x=>'$ '+x.line+(x.out?'\\n'+x.out.trim():'')).join('\\n')+'\\n';
  if(S.qa.length)p+='【刚才学生问过你的话和你的回答，从旧到新】\\n'+S.qa.map(x=>'学生：'+x.q+'\\n你：'+x.a).join('\\n')+'\\n';
  if(kind==='fix')p+=`\\n【现在的情况】学生刚敲的这条命令没有达成这一步的目标：${r.line}\\n【程序的初步判断】${plain(diag)}\\n【这一步已经失败的次数】${S.fails}\\n请按你的教学要求，针对这一次的错误讲解。`;
  else p+=`\\n【现在的情况】学生主动来问你：${question}\\n请按你的教学要求回答。`;
  return p;}
''')
# 模型调用：带上教学要求；试连接的时候不带
rep('''async function callCustom(promptText,signal){''','''async function callCustom(promptText,signal,bare){''')
rep('''messages:[{role:'user',content:promptText}],temperature:0.4});''','''messages:bare?[{role:'user',content:promptText}]:[{role:'system',content:TEACHER_SYS},{role:'user',content:promptText}],temperature:0.4});''')
rep('''  const res=await sampleFn(promptText,{''','''  const res=await sampleFn(TEACHER_SYS+'\\n\\n======== 以下是这一次的现场和学生的情况 ========\\n\\n'+promptText,{''')
rep('''try{await callCustom('请只回复两个字：收到');''','''try{await callCustom('请只回复两个字：收到',undefined,true);''')
# 记住最近几轮问答，这样学生追问的时候接得上
rep('''async function teacher(promptText){''','''async function teacher(promptText,question){''')
rep('''    tw.full=text;tw.tail=note?''','''    if(question){S.qa.push({q:question,a:text.slice(0,600)});if(S.qa.length>3)S.qa.shift();}
    tw.full=text;tw.tail=note?''')
rep('''  setFb('info','');teacher(buildPrompt('ask',null,'',question));}''','''  setFb('info','');teacher(buildPrompt('ask',null,'',question),question);}''')
rep('''teacher(buildPrompt('ask',null,'',q));''','''teacher(buildPrompt('ask',null,'',q),q);''')
rep('''const S={i:0,max:0,fails:0,pdone:0,noFollow:false,told:false,''','''const S={i:0,max:0,fails:0,pdone:0,noFollow:false,told:false,qa:[],''')
open(p,'w',encoding='utf8').write(s)
open('/tmp/all.js','w',encoding='utf8').write(s.split('<script>')[1].split('</script>')[0])
