#!/usr/bin/env python3
"""把 web/index.html 变成安装包里用的那一份：去掉联网字体，改用包里带的字体。在仓库根目录运行。"""
t=open('web/index.html',encoding='utf8').read()
a='<link rel="preconnect" href="https://fonts.googleapis.com">\n<link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600&display=swap" rel="stylesheet">\n'
assert a in t;t=t.replace(a,'')
i=t.index('<style>')+len('<style>\n')
t=t[:i]+'@font-face{font-family:"JetBrains Mono";font-weight:400;font-style:normal;src:url("fonts/JetBrainsMono-Regular.woff2") format("woff2")}\n@font-face{font-family:"JetBrains Mono";font-weight:600;font-style:normal;src:url("fonts/JetBrainsMono-SemiBold.woff2") format("woff2")}\n'+t[i:]
open('app/src/main/assets/index.html','w',encoding='utf8').write(t)
