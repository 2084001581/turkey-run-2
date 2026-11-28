# turkey-run-2 — 火鸡汤姆大逃亡

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/2084001581/turkey-run-2/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/2084001581/turkey-run-2/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

火鸡汤姆大逃亡 — 感恩节到了，农夫要把汤姆做成晚餐。汤姆从农场院出发，跑过玉米地、穿过森林边缘，600 米逃出生天。跳过栅栏、草垛、烤箱和切肉刀，滑过低枝，收集玉米和羽毛，甩掉身后越追越近的农夫。

## 玩法

- **跳跃**：空格 / ↑ / W，或点右下角 JUMP 按钮（手机点按）
- **滑行**：↓ / S（按住），或点左下角 SLIDE 按钮（手机点按）
- **昼夜交替**：清晨 → 黄昏 → 夜晚，天色随距离变暗，夜晚有月亮、星星和萤火虫
- **三段地形**：农场院 → 玉米地 → 森林边缘，障碍种类随地形增加
- **农夫追赶**：被绊倒一次农夫就追近 9 米，跑顺了会慢慢甩开他；3 条命，命用完或被追上就被抓住
- **计分**：距离 + 玉米（10 分）、金玉米（50 分）、羽毛（多一条命）
- 暂停 P，静音 M；最高分存在本地

## How it works

纯静态文件，零外部网络请求：`game/index.html` + ES 模块（`config` / `world` / `render` / `input` / `audio` / `shots`，各管一件事），Canvas 手绘美术，WebAudio 程序化音效。`?shot=title|play|win|caught` 用真实规则自动驾驶摆拍截图场景。

`main.ts`（Node 22，仅标准库）把 `game/` 与 `screenshots/` 复制到输出目录，并用 kit 原样提供的 `vendor/makefun-game.ts` 写 `dossier.json`。

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

本地试玩：`node serve.ts`，打开 http://localhost:8080。

## License

MIT — see [LICENSE](LICENSE).
