# Olist 电商增长诊断 · 数据分析项目展示页

一个纯静态的单页数据报告，复现 Olist 巴西电商 2018 年 8 月 GMV 下滑的归因分析过程：取数 → 清洗 → 拆解 → 多维下钻 → 结论。

## 打开方式

直接双击 `index.html` 即可（已本地化 GSAP 与数据，无需联网、无需服务器）。

- 正常打开：滚动时图表与内容有入场动画。
- 打印 / 截图：在地址后加 `?static=1`，跳过动画直接渲染终态，例如
  `index.html?static=1`。

## 文件结构

| 文件 | 说明 |
| --- | --- |
| `index.html` | 页面结构、全部文案与附录中的 SQL 代码块 |
| `styles.css` | 蓝白浅色编辑风设计系统（蓝/琥珀语义色） |
| `charts.js` | 手写 SVG 图表引擎（折线/堆叠面积/瀑布/帕累托/对比条） |
| `app.js` | 图表挂载、SQL 高亮、滚动动画、复制按钮 |
| `data.js` | 由 `olist_detail_wide.csv` 复算出的图表数据 |
| `lib/gsap.min.js`、`lib/ScrollTrigger.min.js` | 本地动画库 |

## 数据与口径

- 数据源：Olist Brazilian E-Commerce Public Dataset（9 张原始表，MySQL 8）。
- 分析基表：`olist_detail_wide`，一行 = 一个已送达订单，共 96,478 行。
- 关键口径：订单金额 = 整单支付额；商品属性取该单最贵商品；分析区间 2018-07 vs 2018-08。
- 页面中所有图表与文字指标均由该宽表复算，SQL 见各分析小节。

## 说明

- 图表以 Power BI 看板（`olist.pbix`）中的图为主体进行复现，并按原看板口径与结论呈现。
- 页面为蓝白浅色主题；所有图表为手写 SVG，动画用 GSAP（已本地化）。
