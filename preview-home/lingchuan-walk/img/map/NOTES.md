# 城区高清图说明（G5）

## 诊断（线上 duomei.site，chromium 1440，2026-11-29）
- 叠层有显示：z12、z20 都请求了 `img/map/city-core-l.webp`（425336 字节），无报错。z20 在七星公园一带能看到叠层的路和绿地。
- 不是没显示，也不是范围不够：叠层覆盖 lon 110.2781-110.3079、lat 25.2625-25.2895，象鼻山、王城、双塔、两江四湖都在里面。
- 叠层 1.46 m/像素；屏幕上 z20 约 3.5 m/像素、z12 约 5 m/像素，所以像素够用，再提分辨率看不出差别。
- 还糊的原因：
  1. 叠层的小路只画 2-6 米宽，到屏幕上 1-2 像素，颜色和底色接近，对比低。
  2. 画面有远近虚化（上下渐变），加上相机斜看，远处更糊。
  3. 重点处被立绘盖住（象鼻山、王城门楼、双塔）。
  4. OSM 本身在公园、水边很空。
- 做法：只给四块重点小地方各烘一张图，路加宽 1.45 倍、边更深。不全城一张。

## 新增文件
- `city-hd-{xiangbi,wangcheng,shuangta,ronghu}-{l,m}.webp`，`city-hd.json`
- 生成：`python3.13 scripts/build-city-core.py --patch <名> <lon> <lat> <半宽米>`
- 每块约 700-760 米见方；l=1536 px，m=800 px。只在镜头靠近且 zoom 6.5 以上才下载。
- 范围同步在 `map-street.js` 的 `HD_PATCHES`。

## 署名
底图数据 © OpenStreetMap contributors (ODbL)。不含店名。

## 首屏体积（桌面 1440×900，线上 `?tour=0`，加载后 6 秒内，按压缩后传输体积）
瘦身前共 95 个请求、10.03 MB。前 15 大：

| 字节 | 请求 |
|---|---|
| 972092 | img/map/lingchuan-dem-l0.webp |
| 644912 | storybook/img/gr-guilin.webp |
| 521778 | storybook/img/gr-lingchuan.webp |
| 278043 | storybook/vendor/three.core.js |
| 269456 | f/msz-lc-3.woff2 |
| 244376 | storybook/img/bd-lingchuan.webp |
| 227548 | f/msz-lc-2.woff2 |
| 219024 | storybook/img/cut-ginkgo.webp |
| 209576 | storybook/img/cut-mifen-stove.webp |
| 205456 | storybook/img/cut-mifen-bowl.webp |
| 200206 | storybook/img/cut-ginkgo-shaiqiu.webp |
| 191112 | storybook/img/cut-pomelo.webp |
| 182909 | img/map/lingchuan-dem-height.png |
| 178114 | storybook/img/cut-ginkgo-leaning.webp |
| 176884 | img/lc-13.webp |

按目录：`storybook/img` 4.96 MB（28 张）、`img` 3.19 MB（36 张）、`f` 1.19 MB（8 个）、three 0.41 MB。手机瘦身前 94 个请求、6.12 MB（用 `img/m/` 小图，本次没动）。
做法见手册；清单可用 `scripts/recompress-firstscreen.py <请求清单>` 重跑。

## I2：#267 灵川高清图在 lingtian z12 看不到（2026-11-29）
### 诊断（线上 duomei.site，chromium 1440，flyToTown('lingtian', z)）
- 图有下载：`city-hd-lingtian-l.webp` 200，37536 字节；getState 无报错。
- 图覆盖机位：灵田镇 110.4723/25.3441 在范围 lon 110.46733-110.47727、lat 25.3396-25.3486 之内。
- 没被地形盖住：z20 能在走牌灯立绘下看到那块浅色小路。
- 真正原因：小块只有约 700m 见方。z12 屏幕比例尺 500 米≈85 像素，一屏约 6km；z20 一屏仍约 3.5km（200 米≈57 像素）。
  小块在屏幕上只有 120-200 像素宽，一半被立绘挡住，四周全是全县 30m/像素底图的橙色糊块。
- 不是层级问题：HD_ZOOM_A/B 6.5/9，z12 已完全显示。
### 做法
- 每镇再烘一张约 6km 的「中景」叠层 `city-mid-<名>-{l,m}.webp`（2.9 m/像素）：DEM 山影与等高线、平地田块、OSM 的路/水/房、村团（place 点）。同市区配色。
- 生成：`python3.13 scripts/build-town-mid.py`（数据 ~/.gb/city-core/raw-mid-<名>.json，DEM ~/.gb/lingchuan-dem-cache/dem_z12.npz）。范围写在 `city-mid.json`，同步到 map-street.js 的 `MID_PATCHES`。
- 只在镜头靠近该镇且 zoom>4.5 才下载；首屏不变。
- 山地起伏大，叠层网格抬高 MID_LIFT=0.085 才不被地形戳穿（市区块是 0.009）。
- 原 700m 小块在中景上改半透明 0.6，让两层融合。
- 新增体积：桌面约 582KB，手机约 210KB。
