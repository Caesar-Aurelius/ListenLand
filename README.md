# ListenLand · 听屿音乐

**听屿完整版基于 [Any Listen](https://github.com/any-listen/any-listen) 桌面版 0.11.0-beta.1 改造**，原作者为 lyswhut 及 Any Listen 贡献者。本项目是独立的非官方定制版。上游采用 AGPL v3 并附加非商业使用条款，详见 [上游许可](https://github.com/any-listen/any-listen/blob/cbc6abc7af5760d048f7107b459cb9bd14614aa5/LICENSE)。

- [完整版定制源码和构建说明](desktop-plus/README.md) 包含紫色皮肤、菜单管理、自定义背景、拖放 LX 脚本和自动音源。构建使用本机已安装的对应版本及上游主题文件，仓库不包含上游安装包、个人曲库或第三方音源脚本。
- [早期独立桌面版](src) 与完整版共享音源检测和搜索代码。下方的 npm start 和 npm run build 仅对应早期版。

### 完整版自动音源

侧栏的「自动音源」可检测、停用和恢复备用接口。优先匹配本地文件，再调用原生扩展，失败后按歌曲名和歌手匹配其他来源。播放器刷新时跳过上次失败的地址。搜索可用不代表每首歌都能播放。

启动时检查上次探测时间，运行期间每 24 小时重新检测。Audius 和 Radio Browser 支持节点发现及回退，网易云和 Apple 使用固定接口。电台不参与歌曲替换，Apple 试听默认关闭。此机制不会自动下载安装第三方脚本。

运行 `node --test desktop-plus/router.test.js` 检查故障切换。

## 早期独立桌面版

Windows Electron 音乐播放器，支持本地曲库、Any Listen 歌单导入、在线搜索、音源检测、播放历史和系统托盘。Apple 提供试听，在线曲目可用性取决于服务方。

## 开发

Windows x64、Node.js 22.15 或兼容版本。在 PowerShell 中运行：

    npm ci
    $env:LISTENLAND_MUSIC = "D:\Music"
    npm run metadata
    npm start

默认扫描 E:\Music\download。metadata 可选，读取本机音频的封面和时长。启动前退出其他听屿实例，程序使用本机端口 38726。

首次运行时如检测到 Any Listen 数据库，会只读导入收藏和歌单并在应用目录生成歌单.json。没有数据库时使用空收藏。播放历史和收藏变更存储在 Electron 用户配置中。

## 打包

运行 npm run build，在 dist/ListenLand 下启动听屿.exe。保留整个目录。构建会复制已生成的本地封面和曲目信息，如需分发请使用全新检出且跳过 metadata。在线接口可能变化，自动检测不会下载执行第三方脚本。

图标组件来自 Lucide，许可见 src/LICENSE。
