# ListenLand · 听屿音乐

**听屿完整版基于 [Any Listen](https://github.com/any-listen/any-listen) 桌面版 0.11.0-beta.1 改造**，原作者为 lyswhut 及 Any Listen 贡献者。本项目是独立的非官方定制版。上游采用 AGPL v3 并附加非商业使用条款，详见 [上游许可](https://github.com/any-listen/any-listen/blob/cbc6abc7af5760d048f7107b459cb9bd14614aa5/LICENSE)。

- [完整版定制源码和构建说明](desktop-plus/README.md) 包含紫色皮肤、菜单管理、自定义背景、拖放 LX 脚本和自动音源。仓库不包含上游安装包、个人曲库或第三方音源脚本。

## macOS · Apple Silicon

使用 ARM64 Node.js 22.16 或更高版本，在仓库根目录执行以下命令。

    npm ci
    npm run build:mac
    npm start

产物为 `dist/听屿音乐.app`，可复制到 `~/Applications` 使用。重新构建前请退出正在运行的开发版。构建使用本机临时签名，未做 Apple 公证。

首次构建会下载并校验 Any Listen Desktop 0.11.0-beta.1 的 Mac ARM64 包和 Windows x64 便携包。为复用定制脚本，只从后者提取主窗口网页资源。主进程、预加载脚本和数据库模块均来自 Mac 包。主题及许可取自上方链接对应的上游提交。

数据保存在 `~/Library/Application Support/听屿音乐`。默认下载目录为 `~/Music/听屿下载`，可通过 `LISTENLAND_MUSIC` 指定启动目录。支持将本地音频拖入主窗口。

## Windows x64

[安装版构建与发布](release/README.md) 继续使用原有 Windows 工作流和 `打包安装版.cmd`。[便携版构建说明](desktop-plus/README.md) 介绍本机底包和数据准备。

## 自动音源

侧栏的「自动音源」可检测、停用和恢复备用接口。优先匹配本地文件，再调用原生扩展，失败后按歌曲名和歌手匹配其他来源。播放器刷新时跳过上次失败的地址。搜索可用不代表每首歌都能播放。

启动时检查上次探测时间，运行期间每 24 小时重新检测。Audius 和 Radio Browser 支持节点发现及回退，网易云 使用固定接口。电台不参与歌曲替换。此机制不会自动下载安装第三方脚本。

运行 `node --test desktop-plus/router.test.js` 检查故障切换。
