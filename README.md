# 孤魂岛：第七次潮汐

**[在线试玩 · 踏上海岛](https://oddfar.github.io/isle-of-the-seventh-tide/)**　推荐使用支持 WebGL 2 的桌面 Chrome。

许汐在风铃坡醒来。她的发带向左飘，树上铜铃的红绸却向右飘。小路尽头，一位婆婆递来一条刚烤好的鱼。

**这一次，你接吗？**

![风铃坡上的许汐、铜铃树与远处的海拱，游戏实机画面](docs/风铃坡.png)

《孤魂岛：第七次潮汐》是一款中文第三人称 3D 网页冒险游戏。旅程意外结束时，你可以回到上次选择。许汐会记住见过的线索，岛上的人也可能换一种说法。沿着不同的选择走下去，可以抵达 **15 个结局**。

不急着离岛的话，可以撑开纸鸢追七只纸燕，乘「寻灯号」出海，到地下邮局寄信，或在停针湖钓鱼。标题页按 `O` 进入潮声室，转动留声机的摇柄，听九首游戏配乐。

[游戏指南](docs/游戏指南.md) · [上手卡](docs/上手卡.svg) · [沿岛取景](docs/岛上取景.md) · [全结局攻略（含剧透）](docs/全结局攻略（含剧透）.md)

## 开始游戏

建议使用 Node.js 22.12 以上版本和支持 WebGL 2 的桌面 Chrome。在项目根目录运行以下命令。

```sh
npm ci
npm run build
npm run play
```

在浏览器打开终端打印的地址，默认是 `http://127.0.0.1:4177/`。点「踏上海岛」，用 `WASD` 移动，鼠标转向，`F` 互动，`T` 引路，`M` 打开地图。游戏含突然惊吓，可在标题页「设置」中调低强度。

**进度保存在当前浏览器。** 更换网址、端口、浏览器或设备前，在「本机存档」中导出进度。相册原图需单独保存。

![从风车垭展开纸鸢，循着金色纸燕飞向海岸](docs/纸鸢滑翔.png)

## 网页和离线版

推送到 `master` 后，[发布工作流](.github/workflows/pages.yml) 会运行单元测试与剧情复验，通过后构建游戏并将 `dist/` 发布到 GitHub Pages。

- **静态网页**　`npm run build` 生成 `dist/`。发布时上传其中的全部文件，让 `index.html` 位于站点根目录。资源使用相对路径，无需后端或数据库。
- **离线单页**　`npm run offline` 在项目根目录生成 `孤魂岛.html`，双击即可玩。脚本、画面和音频都嵌入这个文件。
- **本地开发**　`npm run dev` 启动开发服务，默认地址为 `http://127.0.0.1:5177/`。

WebKit 在部分设备上可能遇到图形中断。触控操作已做浏览器模拟测试，手机实机表现仍待验证。恢复和备份方法见[游戏指南](docs/游戏指南.md#遇到问题)。

## 项目结构

游戏使用 TypeScript、Three.js 和 Vite 制作。可以从 [入口](src/main.ts)、[游戏循环](src/game.ts) 和 [剧情推进](src/story/journey.ts) 开始阅读。

| 目录 | 内容 |
| --- | --- |
| `src/engine`、`src/world` | 镜头、碰撞、地形、天气与昼夜 |
| `src/actors`、`src/buildings`、`src/flora` | 人物动作、建筑、植物与动物 |
| `src/story`、`src/ui` | 对话、轮回、存档、结局回看与界面 |
| `src/marine`、`src/skyway`、`src/cavern`、`src/rail` | 航行、滑翔、地下邮局和归乡列车 |
| `src/angling`、`src/photo`、`src/listening`、`src/audio` | 垂钓、摄影、潮声室和声音调度 |
| `public` | 网页使用的插画、音频、图标与 [Three.js 许可](public/Three-LICENSE.txt) |
| `tests`、`tools` | 单元测试、测试存档、浏览器验收和构建工具 |

## 验证

| 命令 | 检查内容 |
| --- | --- |
| `npm test` | 游戏逻辑、移动、存档和支线玩法 |
| `npm run test:story` | 剧情分支、15 个结局、断点及回溯 |
| `npm run format:check`、`npm run typecheck` | 代码格式与类型 |
| `npm run verify -- product` | 在本机 Chrome 中检查正式版开局、备份、回看和潮声室 |
| `npm run verify -- --help` | 列出其他浏览器验收组 |
| `npm run release` | 运行单元测试，构建静态网页和离线单页 |

浏览器验收使用独立环境，截图与日志写入 `临时/浏览器验收/`。开发与验收版本提供的调试入口不会打入正式网页。
