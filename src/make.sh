#!/bin/bash
# 从零重新生成 index.html：引擎和课程 -> 界面逻辑 -> 装成软件用的部分 -> 外观
set -e
cd "$(dirname "$0")/.."
python3 src/build.py && python3 src/ui.py && python3 src/app.py && python3 src/style.py && python3 src/tweak.py && python3 src/cfg.py && python3 src/prompt.py && python3 src/sys.py && python3 src/log.py && python3 src/follow.py && python3 src/mcp.py && python3 src/relayin.py && python3 src/bg.py && python3 src/python.py && python3 src/extra.py
node --check /tmp/all.js && node /home/claude/tests/t.js index.html | tail -25
