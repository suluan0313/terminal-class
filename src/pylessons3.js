
/* ================= Python 课程：每章最后的小测（不给现成代码，自己写） ================= */
const QT='<p><b>这一步是本章的小测。</b>不给现成的代码，只告诉你要做成什么样，怎么写由你决定。写法不止一种，结果对就算过。</p><p>卡住了可以点右上角“帮助”要提示，也可以敲 <code>#</code> 问老师；但先自己想一想。</p>';
function quiz(L){L.quiz=true;L.ch=L.ch;let k=-1;PYL.forEach((x,i)=>{if(x.ch===L.ch)k=i;});PYL.splice(k+1,0,L);}
{const b=PYL.find(x=>x.title==='练手：谁更大');if(b)b.quiz=true;}
quiz(RL({ch:'认识 Python',title:'小测：算完再说出来',
 teach:QT+'<p>要求：一句话，让 Python 先算出 <code>(15 + 27) * 3</code>，再把结果用 <code>print</code> 打印出来。</p>',
 goal:'用一句 <code>print</code> 打印出 (15 + 27) * 3 的结果',sol:['print((15 + 27) * 3)'],
 hints:['print 的括号里不光能放文字，也能直接放一个算式。算式不要加引号。','<code>print((15 + 27) * 3)</code>：算式自己有一对括号，print 又有一对，所以是两层。'],
 check:(r)=>{const p=rp(r);return !!p&&/print\s*\(/.test(p.src)&&outIs(p,'126');},
 wrong:(r)=>{const p=rp(r);if(p&&outIs(p,'126'))return '算对了，是 126。不过这一步要用 <code>print(...)</code> 把它打印出来。';if(p&&outIs(p,'96'))return '得到 96，说明先算了 27 × 3。15 + 27 要用括号括起来，才会先加后乘。';if(p&&/print/.test(p.src)&&/\(15/.test(p.out))return '打印出来的是算式本身，因为它被引号包住，成了一段文字。去掉引号，Python 才会去算。';return null;},
 pass:'126。print 里可以直接放算式，它会先算再打印。'}));
quiz(RL({ch:'变量和数字',title:'小测：一共多少瓶',
 teach:QT+'<p>要求：超市进货，买了 7 箱水，每箱 24 瓶。</p><p>建三个变量：<code>boxes</code> 存箱数，<code>per_box</code> 存每箱的瓶数，<code>bottles</code> 存总瓶数。总瓶数要用前两个变量<b>算出来</b>，不要自己心算了直接填。</p>',
 goal:'建好 <code>boxes</code>、<code>per_box</code>、<code>bottles</code> 三个变量，其中 bottles 是算出来的总瓶数',sol:['boxes = 7','per_box = 24','bottles = boxes * per_box'],
 hints:['一共三句，一句建一个变量。第三句的等号右边是前两个变量相乘。','<code>boxes = 7</code>，<code>per_box = 24</code>，<code>bottles = boxes * per_box</code>'],
 check:(r,sh)=>{const p=rp(r);return !!p&&pv(sh,'boxes')===7&&pv(sh,'per_box')===24&&pv(sh,'bottles')===168&&/bottles\s*=.*(boxes|per_box)/.test(p.src);},
 wrong:(r,sh)=>{const p=rp(r);if(!p)return null;const a=pv(sh,'boxes'),b=pv(sh,'per_box'),c=pv(sh,'bottles');if(c===168&&a===7&&b===24)return '数是对的，不过 bottles 要用前两个变量算出来：<code>bottles = boxes * per_box</code>';if(c!==undefined&&c!==168)return 'bottles 里现在是 '+pyEsc(JSON.stringify(c))+'，应该是 7 × 24 = 168。';
   const todo=[];if(a!==7)todo.push('<code>boxes</code>（应该是 7）');if(b!==24)todo.push('<code>per_box</code>（应该是 24）');if(c===undefined)todo.push('<code>bottles</code>');return todo.length?'+还差：'+todo.join('、')+'。':null;},
 pass:'168 瓶。哪天变成进 9 箱，只要改 boxes 再重新算一次 bottles 就行。'}));
quiz(RL({ch:'文字：字符串',title:'小测：拼一句话',setup:'city = "chengdu"',
 teach:QT+'<p>我已经建好了变量 <code>city = "chengdu"</code>。</p><p>要求：建一个变量 <code>s</code>，内容是 <code>我在CHENGDU</code>。其中城市名要从 <code>city</code> 变过来（变成大写），不能自己直接打大写字母。</p>',
 goal:'用 <code>city</code> 做出变量 <code>s</code>，内容是 <code>我在CHENGDU</code>',sol:['s = f"我在{city.upper()}"'],
 hints:['两件事：把 city 变大写（字符串的 .upper() 方法），再接到“我在”后面（用加号，或者 f-string）。','<code>s = "我在" + city.upper()</code>，或者 <code>s = f"我在{city.upper()}"</code>'],
 check:(r,sh)=>{const p=rp(r);return !!p&&pv(sh,'s')==='我在CHENGDU'&&pv(sh,'city')==='chengdu'&&/upper/.test(p.src);},
 wrong:(r,sh)=>{const p=rp(r);if(!p)return null;const s=pv(sh,'s');if(pv(sh,'city')!=='chengdu')return 'city 被改掉了。先敲 <code>city = "chengdu"</code> 改回来；大写的结果应该放进 s，不要动 city。';if(s==='我在chengdu')return '接上了，但城市名还是小写。用 <code>city.upper()</code> 变成大写。';if(s==='我在CHENGDU')return '内容对了，不过大写要用 <code>.upper()</code> 从 city 变出来，不要直接打。';if(typeof s==='string')return 's 现在是 <code>'+pyEsc(s)+'</code>，要的是 <code>我在CHENGDU</code>，中间没有空格。';return null;},
 pass:'<code>我在CHENGDU</code>。f-string 的花括号里可以直接调用方法。'}));
quiz(FL({ch:'把程序写进文件',title:'小测：翻一倍',file:'double.py',
 teach:QT+'<p>要求：写一个程序 <code>double.py</code>。它先问用户要一个整数，然后把这个数的<b>两倍</b>打印出来。</p><p>比如输入 21，要打印出 42。</p>',
 goal:'新建 <code>double.py</code>：输入一个整数，打印它的两倍。写好后运行一次试试',sol:wr('double.py','n = int(input("输入一个整数："))\nprint(n * 2)\n','python3 double.py','21'),solText:'<code>nano double.py</code> 写入 <code>n = int(input("输入一个整数："))</code> 和 <code>print(n * 2)</code>，保存退出，<code>python3 double.py</code>，输入一个整数',
 hints:['两行就够：一行拿到输入并转成整数，一行打印乘以 2 的结果。','记得 input 拿到的是文字，要用 <code>int()</code> 包起来才能算。'],
 check:(r,sh)=>{const p=fp(r,'double.py');if(!p||!kw(p,/input\s*\(/))return false;const a=dry(sh,'double.py',['21']),b=dry(sh,'double.py',['-4']);return okDry(a)&&okDry(b)&&/(^|\D)42(\D|$)/.test(a.out)&&a.out.replace(/输入.*?：|：/g,'').indexOf('2121')<0&&/-8/.test(b.out);},
 wrong:(r,sh)=>{const p=r.py;if(p&&p.mode==='file'&&p.exc==='ValueError')return '+程序可能没错，是你输入的不是整数。再运行一次，输入一个整数。';const q=fp(r,'double.py');if(!q)return null;if(!kw(q,/input\s*\(/))return '程序里要用 <code>input()</code> 向用户要一个数。';const a=dry(sh,'double.py',['21']);if(a.exc)return '我输入 21 去试你的程序，它报错了（'+pyEsc(a.exc)+'）。';if(a.out.includes('2121'))return '我输入 21，它打印出了 2121：文字乘以 2 是把文字重复两遍。输入要先用 <code>int()</code> 转成数字。';return '我输入 21，它应该打印出 42，现在不对。';},
 pass:'我另外用 21 和 -4 试过了，都对。'}));
quiz(FL({ch:'让程序做判断',title:'小测：正数、负数还是零',file:'sign.py',
 teach:QT+'<p>要求：写一个程序 <code>sign.py</code>。输入一个整数：</p><p>大于 0，打印 <code>正数</code>；小于 0，打印 <code>负数</code>；等于 0，打印 <code>零</code>。</p>',
 goal:'新建 <code>sign.py</code>：输入一个整数，说出它是“正数”“负数”还是“零”。写好后运行试试',sol:wr('sign.py','n = int(input("输入一个整数："))\nif n > 0:\n    print("正数")\nelif n < 0:\n    print("负数")\nelse:\n    print("零")\n','python3 sign.py','5'),solText:'<code>nano sign.py</code>：先 <code>n = int(input(...))</code>，再用 if / elif / else 分三种情况各 print 一句。保存退出，<code>python3 sign.py</code>',
 hints:['三种情况，正好是 if、elif、else 各管一种。','<code>if n &gt; 0:</code> 打印正数；<code>elif n &lt; 0:</code> 打印负数；<code>else:</code> 打印零。'],
 check:(r,sh)=>{const p=fp(r,'sign.py');if(!p)return false;const t=v=>dry(sh,'sign.py',[v]);const a=t('5'),b=t('-3'),c=t('0');const o=x=>x.out.replace(/^.*[：:?？]/,'');
   return [a,b,c].every(okDry)&&o(a).includes('正数')&&!o(a).includes('负数')&&o(b).includes('负数')&&!o(b).includes('正数')&&o(c).includes('零')&&!o(c).includes('正数')&&!o(c).includes('负数');},
 wrong:(r,sh)=>{const p=r.py;if(p&&p.mode==='file'&&p.exc==='ValueError')return '+再运行一次，输入一个整数。';const q=fp(r,'sign.py');if(!q)return null;const t=v=>dry(sh,'sign.py',[v]);const a=t('5'),b=t('-3'),c=t('0');
   if(![a,b,c].every(okDry))return '我换了几个数去试，程序报错了。检查输入有没有用 <code>int()</code> 转。';if(!a.out.includes('正数'))return '我输入 5，它应该说“正数”。';if(!b.out.includes('负数'))return '我输入 -3，它应该说“负数”。';if(!c.out.includes('零'))return '我输入 0，它应该说“零”。0 既不大于 0 也不小于 0，要单独一种情况。';return '每种情况只能说一句。检查是不是用了 if / elif / else，而不是三个各自独立的 if。另外提示语里不要出现“正数”“负数”“零”这几个词，不然分不清是提示还是回答。';},
 pass:'我用 5、-3 和 0 都试过了，三种情况都判对了。'}));
quiz(FL({ch:'让程序重复干活',title:'小测：奇数加起来',file:'odd.py',
 teach:QT+'<p>要求：写一个程序 <code>odd.py</code>，算出 1 到 20 之间所有<b>奇数</b>（1、3、5……19）的和，并打印出来。</p><p>要用循环来加，不要心算。</p>',
 goal:'新建 <code>odd.py</code>：用循环算出 1 到 20 之间所有奇数的和，打印出来',sol:wr('odd.py','total = 0\nfor i in range(1, 20, 2):\n    total = total + i\nprint(total)\n'),solText:'<code>nano odd.py</code>：存钱罐 <code>total = 0</code>，<code>for i in range(1, 20, 2):</code> 里面累加，最后顶格 <code>print(total)</code>。保存退出，<code>python3 odd.py</code>',
 hints:['还是“存钱罐”的套路。怎么只拿到奇数？一种办法是让 range 每次跳 2；另一种是循环里用 if 判断除以 2 余不余 1。','<code>for i in range(1, 20, 2):</code> 给出的正好是 1、3、5……19。'],
 check:(r)=>{const p=fp(r,'odd.py');return !!p&&kw(p,/\b(for|while)\b/)&&outLines(p).slice(-1)[0]==='100';},
 wrong:(r)=>{const p=fp(r,'odd.py');if(!p)return null;const o=outLines(p),l=o.slice(-1)[0];if(!kw(p,/\b(for|while)\b/))return '这一步要用循环来加。';if(l==='210')return '得到 210，这是 1 到 20 全部加起来了。只要奇数。';if(l==='110')return '得到 110，加的是偶数。奇数是除以 2 余 1 的那些，或者让 range 从 1 开始每次跳 2。';if(l==='81')return '得到 81，少加了 19。检查 range 的结尾：要包含 19，结尾至少写 20。';if(!o.length)return '程序没有打印东西。循环结束后要顶格 print 一次总和。';if(o.length>3)return '+打印了好多行。print 应该顶格放在循环外面，只打印最后的总和。';return '结果应该是 100。';},
 pass:'100。'}));
quiz(FL({ch:'列表：一串东西',title:'小测：挑出大的',file:'big.py',
 teach:QT+'<p>要求：写一个程序 <code>big.py</code>。程序开头有一个列表：</p>'+pre_('nums = [4, 11, 7, 20, 3]')+'<p>用循环把里面<b>大于 6</b> 的数挑出来，放进一个新列表 <code>big</code>，最后把 <code>big</code> 打印出来。</p>',
 goal:'新建 <code>big.py</code>：从 <code>nums</code> 里挑出大于 6 的数放进新列表 <code>big</code>，并打印 big',sol:wr('big.py','nums = [4, 11, 7, 20, 3]\nbig = []\nfor n in nums:\n    if n > 6:\n        big.append(n)\nprint(big)\n'),solText:'<code>nano big.py</code>：先 <code>nums = [...]</code> 和空列表 <code>big = []</code>，for 遍历 nums，if 大于 6 就 <code>big.append(n)</code>，最后顶格 <code>print(big)</code>。保存退出，<code>python3 big.py</code>',
 hints:['先建一个空列表 <code>big = []</code>。遍历 nums，碰到大于 6 的就 append 进去。','for 里面套 if，if 里面是 <code>big.append(n)</code>，一共两层缩进。'],
 check:(r,sh)=>{const p=fp(r,'big.py');return !!p&&kw(p,/\bfor\b/)&&same(fv(sh,'big'),[11,7,20])&&same(fv(sh,'nums'),[4,11,7,20,3])&&p.out.includes('11')&&p.out.includes('20');},
 wrong:(r,sh)=>{const p=fp(r,'big.py');if(!p)return null;const b=fv(sh,'big');if(!same(fv(sh,'nums'),[4,11,7,20,3]))return '开头的列表要原样是 <code>nums = [4, 11, 7, 20, 3]</code>，不要改动它。';if(b===undefined)return '程序里还没有 <code>big</code> 这个列表。';if(same(b,[11,7,20])&&!kw(p,/\bfor\b/))return 'big 的内容是对的，不过要用循环从 nums 里挑出来，不要自己直接写。';if(same(b,[11,7,20]))return 'big 挑对了。最后把它 print 出来。';if(same(b,[4,3]))return '挑出来的是小于 6 的。条件是 <code>n &gt; 6</code>。';if(same(b,[]))return 'big 是空的，没有东西被放进去。检查 <code>big.append(n)</code> 是不是在 if 里面、if 是不是在 for 里面。';return 'big 现在是 '+pyEsc(JSON.stringify(b))+'，应该是 [11, 7, 20]。';},
 pass:'<code>[11, 7, 20]</code>。“遍历、判断、收集”是处理列表最常见的套路。'}));
quiz(FL({ch:'字典、元组和集合',title:'小测：数字母',file:'count.py',
 teach:QT+'<p>要求：写一个程序 <code>count.py</code>，数一数 <code>"banana"</code> 这个词里每个字母各出现了几次。</p><p>程序开头是 <code>word = "banana"</code>。结果放进一个字典 <code>counts</code>：键是字母，值是次数。最后把 counts 打印出来。</p><p>这一题比前面的难一点。思路：从一个空字典开始，把 word 里的字母一个个拿出来；每拿到一个字母，就把它在字典里的次数加 1。</p>',
 goal:'新建 <code>count.py</code>：统计 <code>word = "banana"</code> 里每个字母出现的次数，放进字典 <code>counts</code> 并打印',sol:wr('count.py','word = "banana"\ncounts = {}\nfor ch in word:\n    counts[ch] = counts.get(ch, 0) + 1\nprint(counts)\n'),solText:'<code>nano count.py</code>：<code>word = "banana"</code>，<code>counts = {}</code>，<code>for ch in word:</code> 里面写 <code>counts[ch] = counts.get(ch, 0) + 1</code>，最后顶格 <code>print(counts)</code>。保存退出，<code>python3 count.py</code>',
 hints:['难点是：第一次碰到某个字母时，字典里还没有它，直接 <code>counts[ch] + 1</code> 会报 KeyError。想想哪个方法能“取不到就给个备用值”。','<code>counts[ch] = counts.get(ch, 0) + 1</code>：有就取出原来的次数，没有就当 0，然后加 1 存回去。'],
 check:(r,sh)=>{const p=fp(r,'count.py');const c=fv(sh,'counts');return !!p&&kw(p,/\b(for|while)\b/)&&!!c&&c.b===1&&c.a===3&&c.n===2&&Object.keys(c).length===3&&p.out.trim().length>0&&fv(sh,'word')==='banana';},
 wrong:(r,sh)=>{const p=r.py;if(p&&p.mode==='file'&&p.exc==='KeyError')return '报了 KeyError：第一次碰到某个字母时，字典里还没有这个键，所以取不到。用 <code>counts.get(ch, 0)</code> 来取，没有的时候就当它是 0。';const q=fp(r,'count.py');if(!q)return null;const c=fv(sh,'counts');if(fv(sh,'word')!=='banana')return '开头要有 <code>word = "banana"</code>。';if(c===undefined||c===null||typeof c!=='object'||Array.isArray(c))return '程序里要有一个叫 <code>counts</code> 的字典，先从空字典 <code>{}</code> 开始。';
   if(c.b===1&&c.a===3&&c.n===2&&!kw(q,/\b(for|while)\b/))return '结果是对的，不过要让程序用循环数出来，不要自己数好直接写。';if(c.b===1&&c.a===3&&c.n===2)return '数对了。最后把 counts 打印出来。';if(c.b===1&&c.a===1&&c.n===1)return '每个字母的次数都是 1：每次都重新存成了 1，没有在原来的基础上加。要写成 <code>counts.get(ch, 0) + 1</code>。';if(!Object.keys(c).length)return 'counts 还是空的。循环里要往里存东西：<code>counts[ch] = ...</code>';return 'counts 现在是 '+pyEsc(JSON.stringify(c))+'。应该是 b 出现 1 次，a 出现 3 次，n 出现 2 次。';},
 pass:'b 一次，a 三次，n 两次。“用字典计数”是个非常经典的用法，统计词频、统计票数都是这一招。'}));
quiz(FL({ch:'模块：别人造好的工具',title:'小测：掷两次骰子',file:'dice.py',
 teach:QT+'<p>要求：写一个程序 <code>dice.py</code>，用 <code>random</code> 模块掷<b>两次</b>骰子（每次是 1 到 6 的随机整数），然后打印三个数，每个数占一行：第一次的点数、第二次的点数、两次的和。</p><p>每次运行，结果都应该可能不一样。</p>',
 goal:'新建 <code>dice.py</code>：掷两次骰子，分三行打印出两次的点数和它们的和',sol:wr('dice.py','import random\n\na = random.randint(1, 6)\nb = random.randint(1, 6)\nprint(a)\nprint(b)\nprint(a + b)\n'),solText:'<code>nano dice.py</code>：<code>import random</code>，<code>a = random.randint(1, 6)</code>，<code>b = random.randint(1, 6)</code>，然后三句 print：a、b、a + b。保存退出，<code>python3 dice.py</code>',
 hints:['两次的结果要分别存进两个变量，不然算和的时候就拿不到了。','<code>a = random.randint(1, 6)</code>，b 也一样，最后 <code>print(a + b)</code>。'],
 check:(r,sh)=>{const p=fp(r,'dice.py');if(!p||!kw(p,/\b(import\s+random|from\s+random\s+import)\b/)||!kw(p,/randint|randrange|choice/))return false;const ok=o=>{const m=(o.match(/-?\d+/g)||[]).map(Number);if(m.length<3)return false;const [a,b,c]=m.slice(-3);return a>=1&&a<=6&&b>=1&&b<=6&&c===a+b;};
   let outs=new Set();for(let s=1;s<=6;s++){const d=PY.run(sh,{src:p.src,path:p.path,argv:[p.path],inputs:[],eof:true,seed:s*7919,dry:true});if(d.exc||!ok(d.out))return false;outs.add(d.out);}return ok(p.out)&&outs.size>1;},
 wrong:(r,sh)=>{const p=fp(r,'dice.py');if(!p)return null;if(!kw(p,/\b(import\s+random|from\s+random\s+import)\b/))return '程序里要先导入 random 模块。';const m=(p.out.match(/-?\d+/g)||[]).map(Number);if(m.length<3)return '要打印出三个数：两次的点数，还有它们的和。现在不够三个。';const [a,b,c]=m.slice(-3);if(a<1||a>6||b<1||b>6)return '骰子的点数应该在 1 到 6 之间：<code>random.randint(1, 6)</code>';if(c!==a+b)return '第三个数应该是前两个的和。'+a+' 加 '+b+' 应该是 '+(a+b)+'，打印出来的却是 '+c+'。多半是算和的时候又重新掷了一次：两次的结果要先存进变量，再用变量去加。';return '我多运行了几次，每次结果都一模一样，不像是随机的。两个点数都要用 randint 掷出来。';},
 pass:'我替你多掷了几次，每次点数都在 1 到 6 之间，和也都对得上。'}));
quiz(FL({ch:'读写文件',title:'小测：数一数有几行',file:'lines.py',files:{'notes.txt':NOTES},
 teach:QT+'<p>要求：写一个程序 <code>lines.py</code>，打开 <code>notes.txt</code>，数出它一共有<b>多少行</b>，把这个数打印出来。</p><p>程序要真的去读文件来数。我检查的时候会悄悄换一份行数不同的文件去试。</p>',
 goal:'新建 <code>lines.py</code>：数出 <code>notes.txt</code> 有多少行并打印',sol:wr('lines.py','count = 0\nwith open("notes.txt") as f:\n    for line in f:\n        count = count + 1\nprint(count)\n'),solText:'<code>nano lines.py</code>：<code>count = 0</code>，<code>with open("notes.txt") as f:</code> 里面 <code>for line in f:</code> 每轮 count 加 1，最后顶格 <code>print(count)</code>。保存退出，<code>python3 lines.py</code>',
 hints:['一行一行地读，每读到一行，计数器加 1。','<code>for line in f:</code> 每轮拿到一行；循环前 <code>count = 0</code>，循环里 <code>count = count + 1</code>。'],
 check:(r,sh)=>{const p=fp(r,'lines.py');if(!p||!kw(p,/open\s*\(/)||outLines(p).slice(-1)[0]!=='2')return false;const f=PD+'/notes.txt',old=rd(sh,f);sh.writeFile(f,'一\n二\n三\n四\n五\n',false);const d=dry(sh,'lines.py',[]);sh.writeFile(f,old,false);return okDry(d)&&outLines(d).slice(-1)[0]==='5';},
 wrong:(r,sh)=>{const p=r.py;if(p&&p.mode==='file'&&p.exc==='FileNotFoundError')return '找不到文件。文件名是 <code>notes.txt</code>，检查引号里的拼写。';const q=fp(r,'lines.py');if(!q)return null;if(!kw(q,/open\s*\(/))return '程序要用 <code>open()</code> 真的去打开 notes.txt 来数。';const l=outLines(q).slice(-1)[0];if(l!=='2')return 'notes.txt 现在有 2 行，程序最后应该打印出 2'+(l?'，现在打印的是 '+pyEsc(l):'，现在什么都没打印')+'。';return '现在这份文件数对了。但我换了一份 5 行的文件去试，你的程序没有打印出 5。行数要真的数出来，不能写死。';},
 pass:'我换了一份 5 行的文件去试，你的程序也数对了。'}));
quiz(FL({ch:'出错了怎么办',title:'小测：不会崩的除法',file:'safediv.py',
 teach:QT+'<p>要求：写一个程序 <code>safediv.py</code>，里面定义一个函数 <code>safe_div(a, b)</code>：</p><p>正常情况下，<b>返回</b> a 除以 b 的结果；</p><p>如果 b 是 0，不能让程序崩溃，而是<b>返回</b> <code>None</code>。</p><p>文件最后调用一次并把结果打印出来，方便你自己看。</p>',
 goal:'新建 <code>safediv.py</code>，写出函数 <code>safe_div(a, b)</code>：能除就返回结果，除数是 0 就返回 None',sol:wr('safediv.py','def safe_div(a, b):\n    try:\n        return a / b\n    except ZeroDivisionError:\n        return None\n\nprint(safe_div(6, 3))\n'),solText:'<code>nano safediv.py</code>：<code>def safe_div(a, b):</code> 里面 <code>try:</code> 返回 <code>a / b</code>，<code>except ZeroDivisionError:</code> 返回 <code>None</code>；最后 <code>print(safe_div(6, 3))</code>。保存退出，<code>python3 safediv.py</code>',
 hints:['两种办法都行：用 try / except 接住除零错误；或者用 if 先检查 b 是不是 0。','<code>try:</code> 下面 <code>return a / b</code>，<code>except ZeroDivisionError:</code> 下面 <code>return None</code>。注意它们都在函数里面，要多缩进一层。'],
 check:(r,sh)=>{const p=fp(r,'safediv.py');return !!p&&fv(sh,'safe_div(6, 3)')===2&&fv(sh,'safe_div(1, 4)')===0.25&&!PY.exc(sh,'safe_div(1, 0)','file')&&fv(sh,'safe_div(1, 0) is None')===true&&fv(sh,'safe_div(0, 5)')===0;},
 wrong:(r,sh)=>{const q=fp(r,'safediv.py');if(!q)return null;if(fv(sh,'callable(safe_div)')!==true)return '还没有定义名叫 <code>safe_div</code> 的函数。';if(PY.exc(sh,'safe_div(6, 3)','file'))return '我试着调用 <code>safe_div(6, 3)</code>，出错了。函数要接收两个参数。';const v=fv(sh,'safe_div(6, 3)');if(v===null)return '我调用了 <code>safe_div(6, 3)</code>，它没有交出结果。要用 <code>return</code> 把 a / b 返回，不是 print。';if(v!==2)return '我调用了 <code>safe_div(6, 3)</code>，应该得到 2.0。';
   const e=PY.exc(sh,'safe_div(1, 0)','file');if(e)return '我调用了 <code>safe_div(1, 0)</code>，程序崩了（'+pyEsc(e)+'）。除数是 0 的情况要接住，返回 None。';if(fv(sh,'safe_div(1, 0) is None')!==true)return '我调用了 <code>safe_div(1, 0)</code>，没有崩，但返回的不是 <code>None</code>。None 是 Python 里表示“没有”的值，首字母大写，不加引号。';if(fv(sh,'safe_div(0, 5)')!==0)return '我调用了 <code>safe_div(0, 5)</code>：0 除以 5 是正常的除法，应该得到 0.0。要检查的是除数 b，不是 a。';return null;},
 pass:'我试了能除的、除数是 0 的、被除数是 0 的，三种都对。'}));
quiz(FL({ch:'类和对象',title:'小测：会叫的狗',file:'dog.py',
 teach:QT+'<p>要求：写一个程序 <code>dog.py</code>，定义一个类 <code>Dog</code>：</p><p>造一只狗时要给它名字，比如 <code>Dog("阿黄")</code>，名字记在 <code>name</code> 属性里；</p><p>它有一个方法 <code>bark()</code>，<b>返回</b>一句话：名字，后面跟 <code>：汪</code>。比如阿黄的 bark() 返回 <code>阿黄：汪</code>（冒号是中文的）。</p><p>文件最后造一只狗，把它 bark() 的结果打印出来。</p>',
 goal:'新建 <code>dog.py</code>，写出类 <code>Dog</code>：有 <code>name</code> 属性，有返回“名字：汪”的 <code>bark()</code> 方法',sol:wr('dog.py','class Dog:\n    def __init__(self, name):\n        self.name = name\n\n    def bark(self):\n        return self.name + "：汪"\n\nd = Dog("阿黄")\nprint(d.bark())\n'),solText:'<code>nano dog.py</code>：<code>class Dog:</code> 里面写 <code>__init__(self, name)</code> 把名字存进 <code>self.name</code>，再写 <code>bark(self)</code> 返回 <code>self.name + "：汪"</code>；最后造一只狗并 <code>print(d.bark())</code>。保存退出，<code>python3 dog.py</code>',
 hints:['结构和前面的 Cat 一样：一个 __init__ 记名字，一个方法。区别是这次方法要 return，不是 print。','<code>def bark(self):</code> 下面是 <code>return self.name + "：汪"</code>'],
 check:(r,sh)=>{const p=fp(r,'dog.py');return !!p&&p.out.trim().length>0&&fv(sh,'Dog("测试").name')==='测试'&&fv(sh,'Dog("测试").bark()')==='测试：汪'&&fv(sh,'Dog("阿黄").bark()')==='阿黄：汪';},
 wrong:(r,sh)=>{const q=fp(r,'dog.py');if(!q)return null;if(fv(sh,'callable(Dog)')!==true)return '还没有定义名叫 <code>Dog</code> 的类（D 大写）。';if(PY.exc(sh,'Dog("测试")','file'))return '我试着造一只狗 <code>Dog("测试")</code>，出错了。检查 <code>def __init__(self, name):</code>，init 前后各两个下划线。';if(fv(sh,'Dog("测试").name')!=='测试')return '我造了一只叫“测试”的狗，但它的 name 属性不对。<code>__init__</code> 里要写 <code>self.name = name</code>。';
   const e=PY.exc(sh,'Dog("测试").bark()','file');if(e)return '我让狗 bark()，出错了（'+pyEsc(e)+'）。检查 <code>def bark(self):</code> 是不是在类里面，括号里有没有 self。';const v=fv(sh,'Dog("测试").bark()');if(v===null)return '我让狗 bark()，它没有交出东西。这一步 bark 要 <code>return</code> 那句话，不是直接 print。';if(typeof v==='string'&&/测试[:：]\s*汪/.test(v))return '很接近了。要的是 <code>测试：汪</code>，冒号是中文的全角冒号，前后没有空格；你返回的是 <code>'+pyEsc(v)+'</code>。';if(v!=='测试：汪')return '我让一只叫“测试”的狗 bark()，应该得到 <code>测试：汪</code>，实际得到的是 <code>'+pyEsc(JSON.stringify(v))+'</code>。';return '类写对了。最后造一只狗，把 bark() 的结果 print 出来。';},
 pass:'我另造了两只狗去试，叫声都对。从零写出一个类，这一章就算真的会了。'}));
quiz(RL({ch:'更地道的写法',title:'小测：一行搞定',setup:'words = ["apple", "kiwi", "banana", "fig"]',
 teach:QT+'<p>我已经建好了 <code>words = ["apple", "kiwi", "banana", "fig"]</code>。</p><p>要求：用<b>一行</b>列表推导式，挑出长度大于 4 的词，并且把它们变成大写。</p><p>结果应该是 <code>[\'APPLE\', \'BANANA\']</code>。</p>',
 goal:'用一行推导式从 <code>words</code> 里做出 <code>[\'APPLE\', \'BANANA\']</code>：长度大于 4 的词，变成大写',sol:['[w.upper() for w in words if len(w) > 4]'],
 hints:['推导式的三段：最前面是“对每一项做什么”（变大写），中间是 for，最后是 if 条件（长度大于 4）。','<code>[w.upper() for w in words if len(w) &gt; 4]</code>'],
 check:(r)=>{const p=rp(r);return !!p&&/\bfor\b[\s\S]*\bif\b/.test(noStr(p.src))&&outIs(p,"['APPLE', 'BANANA']");},
 wrong:(r)=>{const p=rp(r);if(!p)return null;if(outIs(p,"['apple', 'banana']"))return '挑对了，但还没变大写。最前面的 <code>w</code> 改成 <code>w.upper()</code>。';if(outIs(p,"['APPLE', 'KIWI', 'BANANA', 'FIG']"))return '都变大写了，但没有筛选。最后加上 <code>if len(w) &gt; 4</code>。';if(outIs(p,"['APPLE', 'KIWI', 'BANANA']"))return 'kiwi 正好 4 个字母，“大于 4”不包含它。条件用 <code>&gt; 4</code>，不是 <code>&gt;= 4</code>。';if(outIs(p,"['APPLE', 'BANANA']"))return '结果对了，不过这一步要用带 for 和 if 的一行推导式做出来。';return null;},
 pass:'加工和筛选一行完成。'}));
