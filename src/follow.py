p='index.html';s=open(p,encoding='utf8').read()
a='''function follow(){const o=$('term'),a=S.anchor;if(S.noFollow||!a||!a.isConnected)return;
  const target=Math.max(0,Math.min(a.offsetTop-8,o.scrollHeight-o.clientHeight));if(target>o.scrollTop)o.scrollTop=target;}'''
assert s.count(a)==1
# 字往外冒的时候，页面一直跟到最新的那一行；手指一碰屏幕就停在原地，字照常接着写
s=s.replace(a,'''function follow(){const o=$('term');if(S.noFollow)return;
  const target=o.scrollHeight-o.clientHeight;if(target>o.scrollTop)o.scrollTop=target;}''')
open(p,'w',encoding='utf8').write(s)
open('/tmp/all.js','w',encoding='utf8').write(s.split('<script>')[1].split('</script>')[0])
