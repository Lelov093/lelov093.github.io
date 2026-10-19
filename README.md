# Lelov · 个人介绍

静态个人主页，提供中英文介绍、个人成果分区和项目详情。通过 GitHub Pages 发布，默认进入中文界面，可在导航栏切换英文。

## 本地预览

在本目录运行：

```powershell
python -m http.server 8767 --bind 127.0.0.1
```

打开 `http://127.0.0.1:8767/zh/`。页面使用站点根路径，请通过 HTTP 预览。

## 页面与资源

- `/`：默认跳转中文首页 `/zh/`，保留查询参数与章节锚点。
- `/zh/`、`/en/`：中文及英文个人介绍，保留原有正文；导航栏提供语言切换。英文个人成果仍使用 `/projects/`。
- `/projects/`、`/zh/projects/`：个人成果列表，包含 P（产品与项目）、A（算法与研究）、O（其他探索）分区。
- `projects/aevora/`、`projects/aetherloom/`：产品介绍与技术解读，支持 `#product`、`#technical` 直达。
- `projects/gameagent-rl/`：研究问题、算法实现、实验协议、结果与复现边界。所有详情均有中英文页面。
- `assets/site.css`、`assets/site.js`：共用样式与阅读导航交互。
- `assets/images/`、`assets/fonts/`：本地图片及字体；资源说明见 `assets/CREDITS.md`。

项目详情为基于公开资料的介绍拟稿，个人职责、需求依据与验证记录仍待确认。界面图片标注为历史隔离演示记录，不作为真实用户数据或效果指标。

GameAgent-RL 数据和图表来自公开 README、RESULTS.md 与 assets/figures，页面未重新运行实验。Track A 的冻结结果和 Development 学习效率分开表述；Track B 保留跨种子不稳定的结论。

O（其他探索）展示“后续逐步更新”的占位说明。产品体验、分析、心得和技术分享属于未来独立的 R（Reports）或 S（Share）分区，名称尚未确定；它不归属 Aevora／Aetherloom 项目报告，目前无内容、无占位入口。
