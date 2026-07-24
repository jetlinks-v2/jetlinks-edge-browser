# JetLinks Edge Browser

JetLinks Edge Browser 是面向 JetLinks 边缘网关的桌面发现与内置浏览器工具。它可以在局域网中发现网关、搜索目标设备，并直接打开网关管理页面。

项目基于 Electron、Vue 3 和 Ant Design Vue 开发，当前提供 Windows x64、macOS Intel 和 macOS Apple Silicon 版本。

## 主要功能

- 自动发现局域网内的 JetLinks 边缘网关。
- 按网关名称、IP 地址或端口搜索。
- 使用多标签内置浏览器打开网关管理页面。
- 支持前进、后退、刷新和标签恢复。
- 管理页面锁定到已发现网关的同源地址，不提供任意地址导航。
- 支持 F12 开发者工具。
- 支持清理浏览器缓存和当前网关站点数据。
- 在系统和硬件支持时播放 H.265 视频流。
- 隔离远程网关页面与桌面应用权限，远程页面无法访问 Node.js API。

## 下载

前往 [Releases](https://github.com/jetlinks-v2/jetlinks-edge-browser/releases/latest) 下载最新版本。

| 系统 | 处理器 | 下载文件 |
| --- | --- | --- |
| Windows | x64 | `jetlinks-edge-browser-<版本>-windows-x64.zip` |
| macOS | Apple Silicon（M1/M2/M3/M4） | `jetlinks-edge-browser-<版本>-macos-arm64.zip` |
| macOS | Intel | `jetlinks-edge-browser-<版本>-macos-x64.zip` |

发布包均为免安装压缩包，不包含安装程序。

## 使用方式

### Windows

1. 下载 Windows x64 压缩包。
2. 完整解压 ZIP 文件。
3. 双击 `JetLinks Edge Browser.exe` 启动。
4. 等待扫描完成，选择发现的网关进入管理页面。

不要直接在压缩包预览窗口中运行程序，否则运行资源可能无法正确加载。

### macOS

1. 根据 Mac 处理器下载 arm64 或 x64 压缩包。
2. 解压后将 `JetLinks Edge Browser.app` 移动到“应用程序”。
3. 首次启动时，在 Finder 中右键应用并选择“打开”，然后在系统提示中再次确认。

当前 macOS 应用未使用 Apple Developer ID 签名，也未进行公证，因此直接双击时可能被 Gatekeeper 阻止。DMG 只能改变分发形式，不能替代应用签名和公证。受组织安全策略管理的 Mac 可能仍需要管理员授权。

## H.265 说明

应用使用 Electron 内置 Chromium 的媒体能力播放网关页面中的视频。H.265 是否可用取决于操作系统、显卡、驱动和系统媒体组件。

- Windows 优先使用 Chromium 的硬件 HEVC 解码路径。
- macOS 的实际播放能力取决于系统和设备支持。
- 本项目不内置软解码、转码服务或播放器注入兜底。

## 本地开发

环境要求：

- Node.js 22.12 或更高版本
- npm 10 或更高版本

安装依赖并启动开发环境：

```bash
npm ci
npm run dev
```

类型检查与单元测试：

```bash
npm run typecheck
npm test
```

生成免安装包：

```bash
npm run pack:win
npm run pack:mac:x64
npm run pack:mac:arm64
```

Windows 包需要在 Windows 环境构建，macOS 包需要在 macOS 环境构建。

## 发布版本

仓库通过 GitHub Actions 发布桌面包：

1. 打开仓库的 **Actions** 页面。
2. 选择 **发布桌面免安装包**。
3. 点击 **Run workflow**，分支选择 `2.12`。
4. 输入不带 `v` 的版本号，例如 `0.1.2`。
5. 工作流会执行类型检查、单元测试和三平台打包，然后创建 `v0.1.2` Tag 与 GitHub Release。

已存在的版本 Tag 不会被覆盖。

## 问题反馈

发现网关、浏览器交互、视频播放或打包问题，请通过 [GitHub Issues](https://github.com/jetlinks-v2/jetlinks-edge-browser/issues) 提交。请附带操作系统版本、应用版本、网关地址范围和可复现步骤；日志中不要包含账号、密码或访问令牌。
