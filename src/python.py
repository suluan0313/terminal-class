#!/usr/bin/env python3
"""把 Python 引擎的连接层和 Python 课程接进 index.html"""
import re,io,os
here=os.path.dirname(os.path.abspath(__file__))
p=os.path.join(here,'..','index.html');t=open(p,encoding='utf8').read()
def rep(a,b,n=1):
    global t
    assert t.count(a)==n,(a[:70],t.count(a))
    t=t.replace(a,b)
eng=open(os.path.join(here,'pyeng.js'),encoding='utf8').read()
import glob
les='\n'.join(open(f,encoding='utf8').read() for f in sorted(glob.glob(os.path.join(here,'pylessons*.js'))))
rep('/*CORE-END*/',eng+'\n'+les+'\nfor(const L of PYL)LESSONS.push(L);\n/*CORE-END*/')
if os.path.exists(os.path.join(here,'pyui.py')):
    g={'t':t,'rep':None};src=open(os.path.join(here,'pyui.py'),encoding='utf8').read()
    def rep2(a,b,n=1):
        assert g['t'].count(a)==n,(a[:70],g['t'].count(a));g['t']=g['t'].replace(a,b)
    g['rep']=rep2;exec(compile(src,'pyui.py','exec'),g);t=g['t']
open(p,'w',encoding='utf8').write(t)
m=re.search(r'<script>([\s\S]*)</script>',t)
open('/tmp/all.js','w',encoding='utf8').write(m.group(1))
print('python ok')
