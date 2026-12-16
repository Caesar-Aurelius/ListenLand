# 听屿音乐 Windows x64 安装版

在 GitHub Actions 的 ListenLand Windows 页面点 Run workflow，可生成 0.0.0 测试包。测试构建不会发布。首次安装请用正式发行版。安装版使用独立的用户数据目录，不随包分发个人音乐库、账号、扩展或设置。便携版请先备份并手动迁移数据。

正式发布前确认 main 的构建通过，并选择一个比当前发行版高的新版本号。例如在准备发布 1.0.0 的提交上执行：

    git tag v1.0.0
    git push origin v1.0.0

仅推送 vX.Y.Z 标签时自动发布。请限制仓库的标签写入权限。更新使用公开仓库 Caesar-Aurelius/ListenLand 的最新正式 Release，不要把旧版本标成 Latest。安装包、对应 blockmap 和 latest.yml 应一起保留。没有正式发布时检查更新会失败。

安装版随启动及每六小时检查一次，遵循设置中的自动下载选项，下载后确认重启安装。清单使用 SHA-512 校验文件，当前构建未配置 Windows 代码签名。自动更新不适用于旧版便携程序。

底包来自 Any Listen Desktop v0.11.0-beta.1，构建时核对 SHA-256，保留原许可及修改说明。仅限非商业用途。
