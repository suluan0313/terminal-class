# 终端小课

在手机上学 Linux 命令的练习终端。七十九步教程，敲错了会告诉你错在哪，完全离线可用。

**怎么用，看这里：[使用手册](使用手册.md)**

## 怎么拿到安装包

每次往 `main` 分支推送，GitHub 会自动打包。打好的安装包在这个仓库的 **Releases** 页面，下载最新的那个 `.apk` 安装就行，新版本可以直接覆盖旧版本。

## 目录

- `web/index.html`：网页版的源文件，所有教程、终端、界面都在这一个文件里
- `app/src/main/assets/index.html`：装进安装包的那一份（去掉了在线字体）
- `app/src/main/java/.../MainActivity.java`：安卓外壳，负责显示页面和替页面发“问老师”的请求
- `.github/workflows/build.yml`：自动打包的流程
- `relay/`：中转站，让别的 AI 通过 MCP 看学习情况、回答问题，说明见里面的 README
- `src/`：生成 `web/index.html` 的各段脚本，`src/make.sh` 从头重新生成
- `release.jks`：签名用的钥匙。仓库是私有的所以直接放在这里；别把仓库改成公开
