# 听屿完整版（本机定制）

以本机安装的 Any Listen 0.11.0-beta.1 为基底，叠加听屿的外观、菜单及 LX 文件拖放功能。上游为 lyswhut 及 Any Listen 贡献者，适用上游 AGPL v3 和附加的禁止商用条款。参阅 https://github.com/any-listen/any-listen/blob/main/LICENSE 。保留上游的作者和许可文件。

## macOS 重建

Apple Silicon 使用 [根目录的构建步骤](../README.md)，无需安装 Windows 程序或复制已有数据库。

## Windows 本机重建

从 ListenLand 仓库根目录执行 npm ci。构建需要本机 E:\Music\any-listen 和原版用户数据库。参考源码放在 original/any-reference，当前对应上游 cbc6abc7af5760d048f7107b459cb9bd14614aa5。首次准备可运行以下命令。

    git clone https://github.com/any-listen/any-listen.git original/any-reference
    git -C original/any-reference checkout cbc6abc7af5760d048f7107b459cb9bd14614aa5

退出听屿完整版后执行 node desktop-plus/build.cjs。程序读取本机安装包，从 app.asar 提取编译产物并应用定制，不会修改原版安装目录。输出 D:\Code\听屿完整版，首次构建复制数据库、设置和扩展。portable 目录有个人数据，不要分发。更新前先退出并备份 portable。禁用上游主程序自动升级和 anylisten 协议注册，避免替换定制版或接管原程序的链接。

## 使用

点击左上角外观，选择明暗、跟随系统、背景或侧栏菜单顺序。要使用原生主题，先切到原版皮肤。桌面歌词由底栏 LRC 开关控制，右键锁定。拖入 LX 脚本后完整退出并重开，在 LX Music API Source Loader 中启用。
