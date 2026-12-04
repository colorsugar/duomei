# 多美早报（zaobao）操作手册

> 这份文档也放在共享 agent box 的 **`/workspace/zaobao-kit/README.md`**，与可执行脚本（`new_issue.py` / `build.py` / `deploy.py` / `verify.sh`）在一起。每日发布发生在该 box 上，目标是 Vercel 项目 `zaobao`，**不是**把早报源码提交进本仓库。本仓库（`colorsugar/duomei`，EdgeOne 站点 duomei.site）只提供阅读页 `/zaobao` 和同源代理 `/zaobao-src`。
>
> 不要回补 2026-11-25 至 2026-11-29。不要把密钥写进本文件或任何提交。


给**任何 AI**（本 box 上的其他 Grok bot、Claude、Codex 等）用的自包含手册：怎么生成、构建、发布多美タミ的每日早报。不必找「那个做早报的 bot」。

- 工具包目录（本文件所在处）：`/workspace/zaobao-kit/`
- 本 box 是共享的；历史构建产物也在 `/workspace/`。
- **不要回补 2026-11-25 至 2026-11-29 的缺期**（档案里本来就没有这几天，保持缺口）。
- **不要覆盖正在线上的今日首页**，除非你就是在发今日新版或按规则做午间重排。
- **任何文件都不要写入密钥。**

读者链接（发给用户用这些，不要发 Vercel 源站）：

- 今日：https://duomei.site/zaobao
- 往期：https://duomei.site/zaobao/archive

---

## 0. 先读：30 秒流程

每日约 **05:00 JST（含周末）**：

1. 读近 7 天投票  
   `python3 /workspace/zaobao-feedback-read.py --json --days 7`
2. 脚手架（把 `DATE` 换成当天，例如 `2026-12-05`）  
   `python3 /workspace/zaobao-kit/new_issue.py DATE`
3. 选题、写 `/workspace/zMMDD/content.py` + `h1.txt` + `lede.txt`，配官方/新闻图到 `/workspace/imgMMDD/`
4. 构建  
   `python3 /workspace/zaobao-kit/build.py DATE`
5. 先空跑，再发布  
   `python3 /workspace/zaobao-kit/deploy.py DATE`  
   `python3 /workspace/zaobao-kit/deploy.py DATE --prod`
6. 验证（本地 + 线上）  
   `/workspace/zaobao-kit/verify.sh DATE --live`
7. 在聊天里把 https://duomei.site/zaobao 和 https://duomei.site/zaobao/archive 连同今日要点发给用户。不发完聊天等于没做完。

约 **12:03 JST** 按当天投票重排（见第 9 节）。box 上**没有**现成的午间自动 routine，需代理人手做。

---

## 1. 线上是什么、不要破坏什么

| 项 | 值 |
| --- | --- |
| Vercel 团队 | DUOMEI，`team_bRRNuxR092kXDUG2M9AYhDHk`（slug `duomei`） |
| 项目 | `zaobao`，`prj_ZIcD0Rc8JuXn5YhU8Ql90ASB3fxB` |
| 源站（生产别名） | https://zaobao-six.vercel.app |
| 首页 `/` | **当天**这一期（与 `/YYYY-MM-DD/` 内容相同） |
| 按日归档 | `/YYYY-MM-DD/` 必须一直保留 |
| 往期列表 | `/archive/` ，数据 `/archive/manifest.json`（**最新日期必须排第一**） |
| 投票 API | `POST/GET https://zaobao-six.vercel.app/api/feedback` |
| 用户侧站点 | `duomei.site`（仓库 `colorsugar/duomei`，腾讯 EdgeOne） |
| 同源代理 | `https://duomei.site/zaobao-src/` 原样代理源站（中国访问用这个，不要让用户开源站） |
| React 阅读页 | `https://duomei.site/zaobao` 、`/zaobao/archive` |

硬规则：

- **绝不能只部署今天的文件夹。** 生产部署必须带着历史文件的 SHA 列表（见第 6 节）。`vercel --prod` 对着只含今日文件的目录上传，会把往期全部掉光。
- 不要只改首页而不写 `/YYYY-MM-DD/`，也不要覆盖旧日路径。
- 不要回补 11/25–11/29。
- 前端投票必须 POST 到**绝对地址** `https://zaobao-six.vercel.app/api/feedback`（页面会嵌在 `duomei.site` 上，相对路径会打到主站）。

发完后这条命令的前约 120 字节应出现**今天的日期**（已验证 2026-12-04 如此）：

```bash
curl -s https://duomei.site/zaobao-src/archive/manifest.json | head -c 120
```

---

## 2. 目录地图（以 2026-12-04 为例）

历史手写脚本仍然在，和工具包是同一套逻辑；新期请用工具包，不必再复制一份 `build-zaobao-DATE.py`。

| 路径 | 作用 |
| --- | --- |
| `/workspace/zaobao-kit/` | 本工具包：`new_issue.py` `build.py` `deploy.py` `verify.sh` `titles.py` `README.md` |
| `/workspace/z1204/` | 当日稿件目录。关键文件：`content.py`、`h1.txt`、`lede.txt` |
| `/workspace/img1204/` | 当日配图（文件名 = `content.py` 里的 `img` 字段，常见后缀 `.jpg`） |
| `/workspace/zaobao-deploy-2026-12-04/` | 构建输出：`index.html`、`2026-12-04/index.html`、`archive/`、`img/1204/`、`api/feedback.js` |
| `/workspace/zaobao-deploy-args-2026-12-04.json` | **部署文件 SHA 清单**（明天的增量必须基于这一份） |
| `/workspace/zaobao-last-deploy-2026-12-04.json` | 最近一次部署 id / alias / readyState |
| `/workspace/zaobao-notes-2026-12-04.md` | 当天笔记（已见报列表、验证结果） |
| `/workspace/zaobao-history-raw/2026-12-04.html` | 构建时另存的原文 |
| `/workspace/zaobao-feedback-read.py` | 读近 N 天投票 |
| `/workspace/build-zaobao-2026-12-04.py` | 历史手写构建（已固化日期；新期不要再抄） |
| `/workspace/deploy_zaobao_2026-12-04.py` | 历史手写部署（一运行就会打生产，慎用） |

`zMMDD` / `imgMMDD` 的 `MMDD` 是月日，例如 12 月 5 日 → `z1205`、`img1205`、线上图片路径 `/img/1205/`。

`content.py` 定义列表 `A`。每条字段：

- `sec`：栏目，必须是 `头条 / 国际 / 国内 / 日本 / 科技 / AI / 新品 / 兴趣 / 日常` 之一
- `aid`：全期唯一 id，建议 `slug-MMDD`
- `img`：**不带扩展名**的文件名，对应 `/workspace/imgMMDD/<img>.*`，且文件必须 **>3000 字节**，否则该条会被跳过
- `title` `cap` `s1` `s2` `src` `url` `paras`（`paras` 是详情抽屉里的完整段落，可用 `<b>小节标题</b>`）

构建会从**上一期**的 `index.html` 拆出 `<head>…<body>` 和文末 `<div id="sheet">…`（样式、详情抽屉、投票 JS），所以必须能找到上一期的 `zaobao-deploy-YYYY-MM-DD` 目录。

---

## 3. 内容规则

- **只用中文**正文（日文活动名、专有名词可保留原文，并加中文说明）。
- 主标题（`h1.txt`）钉在页顶，**靠判断力**选：Apple 发布、Epic 免费 AAA 级等重大新闻上头条；不要把流水账堆成主标题。
- 每条：标题 + 两段卡片摘要（`s1`/`s2`）+ 可点开的详情抽屉（完整综述 + 来源链接 + 真实新闻/官方图）。
- **禁止 AI 生成假照片。** 只用报道或官方页的实图（og:image 或官方新闻图）。
- 底部粘性栏目 tab（头条→日常）。
- 每条三个投票按钮：感兴趣 / 不感兴趣 / 喜欢（`up` / `down` / `love`），POST 到绝对地址 `/api/feedback`（见上）。
- **选题前先读近 7 天投票**，按口味调整，被点「不感兴趣」的题材降权。
- 先扫 [rebang.today](https://rebang.today) 的科技/开发/社区向榜（IT之家、36氪、少数派、GitHub、知乎）。近年 API 常 **403 或 SSL 失败**，则改用 IT之家 RSS、BBC、The Verge、Yahoo 等，并网搜核实原文。工具包里的 `templates/rss.py` 会拉这些源。跳过娱乐八卦。
- 兴趣取向：能上手的 AI 工具、开源、3D/动效、语音/视频、中文模型、独立开发、小米/硬件、游戏、日本生活。
- **国内栏**：2 条**实用桂林**（停水停电、交通、活动、出行等）+ 1 条全国；不要会议/政绩空话。来源可用桂林生活网、桂林晚报、官方通知。
- **日本栏**：大阪 / 堺 活动（祭、演唱会、展览含军事展、电影、乐队），提前约 **两周到一个月**；写清**日期、场地、最近车站**。**永远不要写 Stray Kids**（其他厅演照常）。
- **不要重复已见报标题。** 先跑 `python3 /workspace/zaobao-kit/titles.py`，并看 `zMMDD/seen-titles.txt` 和最近的 `zaobao-notes-*.md`。
- 体量约 **24–27 条**（配图缺失被跳过后的净数量；2026-12-04 写了 26 条、上线 25 条）。
- 每天约 05:00 JST 发布，**周末也发**。
- 发布后必须在聊天里推送链接和要点（见第 8 节）。

栏目标配没有死规定，近年常见：头条 3–5，国际 2–3，国内 3（含 2 桂林），日本 2–4，其余科技/AI/新品/兴趣/日常各 2–4。

---

## 4. 投票怎么读、怎么存

```bash
python3 /workspace/zaobao-feedback-read.py --json --days 7
# 只要人读摘要，去掉 --json
# 测试票默认排除；若要看测试票加 --include-test
```

脚本请求 `GET https://zaobao-six.vercel.app/api/feedback?days=7`（可用 `--url` 改）。测试票判定：`test: true` 或 `id` 以 `test` 开头。

实现：`api/feedback.js`（随每日部署树一起带上）。它把每票写成 Vercel Blob，前缀 `fb/YYYY-MM-DD/`（**JST 日期**）。项目使用名为 **`zaobao-feedback`** 的 Blob store（store id `store_1VCzF6Ter3hDuINO`）。函数通过环境变量 **`BLOB_READ_WRITE_TOKEN`** 访问（配在 Vercel 项目环境变量里，**不要把 token 写进仓库或手册**）。没有这个变量时，POST 仍可能返回 200，但票存不住。

页面里的投票 JS 会 `POST https://zaobao-six.vercel.app/api/feedback`，JSON 为 `{id, title, vote}`，`vote` ∈ `up|down|love`。本地验证时可发一条 `id` 以 `test` 开头或带 `"test": true` 的票，以免污染选题。

近期多次出现「近 7 天只有 verify-test 测试票」——没有真实票时按兴趣取向选题即可，不要编造投票。

---

## 5. 配图

两种做法（可混用）：

1. 手工把官方/新闻图存到 `/workspace/imgMMDD/<stem>.jpg`（或 `.png` 等；构建按**主文件名**匹配，忽略后缀）。
2. 写 `zMMDD/jobs.json`，格式 `{ "stem": "https://文章URL", ... }`，然后：

```bash
python3 /workspace/zMMDD/fetch.py /workspace/zMMDD/jobs.json /workspace/imgMMDD 2000
```

`fetch.py` 会抓 og:image（IT之家再加正文图回退）并写出 `<stem>.jpg`，同时打印正文段落供写 `paras`。

没有图或 ≤3000 字节的条目会在构建时被跳过（12/4 的 Anthropic 印度实验室就因此没上）。不要用生成图凑数，宁肯少一条或换有图的来源。

---

## 6. 构建与部署（精确命令）

假设日期是 `2026-12-05`（请换成你要发的那天）：

```bash
# 脚手架：z1205/、img1205/、content.py 模板、seen-titles.txt
python3 /workspace/zaobao-kit/new_issue.py 2026-12-05

# 写稿：编辑 z1205/content.py、h1.txt、lede.txt；放图到 img1205/

# 构建 → /workspace/zaobao-deploy-2026-12-05/
python3 /workspace/zaobao-kit/build.py 2026-12-05
# 如需指定上一期目录：
# python3 /workspace/zaobao-kit/build.py 2026-12-05 --from /workspace/zaobao-deploy-2026-12-04

# 本地检查
 /workspace/zaobao-kit/verify.sh 2026-12-05

# 部署空跑（写 /workspace/zaobao-kit/_dry/args-2026-12-05.json，不调 API，不改今日 args）
python3 /workspace/zaobao-kit/deploy.py 2026-12-05

# 确认 overrides 无误后再上生产
python3 /workspace/zaobao-kit/deploy.py 2026-12-05 --prod

 /workspace/zaobao-kit/verify.sh 2026-12-05 --live
```

### 构建实际做了什么

- 输入：`zMMDD/{content.py,h1.txt,lede.txt}` + `imgMMDD/*` + **上一期** `zaobao-deploy-*` 的 `index.html`（head/tail）和 `archive/manifest.json`、`api/`。
- 输出：`index.html`（今日首页）、`YYYY-MM-DD/index.html`（同内容）、更新后的 `archive/manifest.json`（今日插到数组最前）和 `archive/index.html`、拷贝图片到 `img/MMDD/`、另存 `zaobao-history-raw/YYYY-MM-DD.html`。
- 打印 `articles`、`bytes`、`manifest entries`。

### 部署实际做了什么（增量，不是整夹覆盖）

1. 读取**上一期** ` /workspace/zaobao-deploy-args-YYYY-MM-DD.json` 的 `files` 列表（2026-12-04 这一份大约 **1631** 个文件，含 2026-08-26 起的按日页面和所有历史图）。
2. 用今天这些本地文件的 SHA **覆盖**对应条目：`index.html`、`YYYY-MM-DD/index.html`、`archive/index.html`、`archive/manifest.json`、`api/feedback.js`、`img/MMDD/*`（>3000 字节）。
3. 把完整 payload 写到 `/workspace/zaobao-deploy-args-今日.json`（**明天必须用这份**）。
4. `POST https://api.vercel.com/v13/deployments?teamId=team_bRRNuxR092kXDUG2M9AYhDHk&skipAutoDetectionConfirmation=1`，`target: production`，项目 `prj_ZIcD0Rc8JuXn5YhU8Ql90ASB3fxB`。
5. 若 API 返回 missing SHA：把缺失文件 `POST` 到 `https://api.vercel.com/v2/files?teamId=…`（header `x-vercel-digest` = sha1）。
6. 轮询到 `READY` / `ERROR`，结果写入 `zaobao-last-deploy-今日.json`。

**不要**用 Vercel MCP 的 `deploy_to_vercel` 传全量 payload（以前试过，太大，会失败）。**不要**对「只有今日文件」的目录跑 `vercel --prod`。Vercel CLI 可以装来做登录或查项目，但发布早报请用本 `deploy.py`（或等价的 REST 增量逻辑）。

历史脚本 ` /workspace/deploy_zaobao_DATE.py` 与上面相同，但**没有空跑开关**，一执行就发生产。新期请用工具包。

### 鉴权：这个 box 上的 Grok / 其他能读到同一密钥的代理

当前生产脚本读的是 Vercel 连接器密钥文件（JSON，键名 `token`），路径：

`/home/box/agent-data/connector-secrets/02da1f16-f9e9-4ce7-9741-dcfd3184da4b/vercel.json`

同内容还可能出现在 `/home/box/sand-data/connector-secrets/` 下同一 UUID 目录。box 上装了 Vercel CLI（`/home/box/.local/bin/vercel`），但发布早报不依赖 CLI 登录态。

**永远不要把 token 写进聊天、README、git 或笔记。**

### 非本 box / 没有连接器文件的 AI 需要什么

1. **Vercel 访问**：团队 DUOMEI 的 token，能部署项目 `zaobao`。把 token 放到环境变量 `VERCEL_TOKEN`（`deploy.py` 会读），或自己走 Vercel REST。不要把 token 写进文件仓库。
2. **本手册 + 工具包**（这份 README 和脚本）。若只在 GitHub 看到手册：真正的构建还依赖 box 上的**上一期部署目录**和 **`zaobao-deploy-args-最近一天.json`**。没有这份 args，不要从空目录发布。
3. 投票只读不需要 Blob token（走公开 GET `/api/feedback`）。只有改 `api/feedback.js` 或查 Blob 才需要项目环境里的 `BLOB_READ_WRITE_TOKEN`。
4. `duomei.site` 的 EdgeOne / `colorsugar/duomei` **不是**每日早报的发布目标。发早报只部署 Vercel 项目 `zaobao`；主站通过 `/zaobao-src` 代理读取。不要为了发一篇早报去改主站仓库，除非在修代理本身。
5. 发布后在**用户所在的聊天**里推送链接。能发消息就发；不能发就把稿写好交给能发的代理。

---

## 7. 发布后验证清单

```bash
 /workspace/zaobao-kit/verify.sh DATE --live
```

手工再确认：

- `https://duomei.site/zaobao-src/` 与 `/YYYY-MM-DD/` 均为 200，正文含「YYYY年M月D日」
- `https://duomei.site/zaobao-src/archive/manifest.json` **第一条**是今天
- 至少抽查一个更早的日期（例如上一期、11-30）`/YYYY-MM-DD/` 仍是 200
- `data-vote` 数量约为「上线条数 × 6」（卡片 3 个 + 详情模板 3 个）
- 需要时 `POST /api/feedback` 一条 test 票，应为 200
- 写 `/workspace/zaobao-notes-DATE.md`：部署 id、条数、已见报列表、反馈摘要、验证结果

---

## 8. 发给用户的聊天稿（发布后必做）

用中文，带这两条链接和今日要点。源站 `zaobao-six.vercel.app` 在中国常打不开或被 WAF 拦，**不要作为主链接**。模板：

```
今日早报已上线：
https://duomei.site/zaobao
往期：https://duomei.site/zaobao/archive

今日要点：
- （主标题／头条 1–3 条短句）
- （桂林／大阪各一句实用信息亦可）
```

---

## 9. 午间约 12:03 JST 重排

自 2026-10-14 起的既定规则：中午大约 12:03 读**当天这期**的投票，按口味重排，换掉明显「不感兴趣」的题材，重新上线，并在聊天里告诉用户（不能拖到之后几天才生效）。

**缺口：本 box 上没有现成的午间自动脚本或 routine。** 需要时由值班 AI 手工：读 `zaobao-feedback-read.py`（可看当天）、改 `content.py` 顺序或换条、`build.py` + `deploy.py --prod`、再发一条聊天说明。不要为了重排而丢掉 `/YYYY-MM-DD/` 或往期。

---

## 10. 禁忌与已知缺口

- 不要回补 2026-11-25–11-29（本地 `z*`、部署目录、线上 manifest 都没有这几天，这是故意留空）。
- 不要覆盖今日已上线的首页，除非你在发今日新版或做第 9 节的午间重排。
- 不要对缺历史 SHA 列表的目录做 `vercel --prod`。
- 不要写 Stray Kids；不要生成假图；不要娱乐八卦；国内栏不要会议空话。
- 早报 Vercel 项目**没有**作为源的 Git 仓库；源就是 box 上的 `zaobao-deploy-*` 和每日脚本。`colorsugar/duomei` 只提供阅读页和 `/zaobao-src` 代理。
- 午间重排没有自动化（见第 9 节）。
- `rebang.today` 经常 403/SSL 失败，备好 RSS 回退。
- 历史 `deploy_zaobao_*.py` 没有 dry-run，勿误跑。

---

## 11. 工具包命令速查

```bash
python3 /workspace/zaobao-kit/new_issue.py DATE           # 脚手架
python3 /workspace/zaobao-kit/new_issue.py DATE --sample  # 仅本地试构建（不要 --prod）
python3 /workspace/zaobao-kit/titles.py                   # 近几期标题（去重）
python3 /workspace/zaobao-feedback-read.py --json --days 7
python3 /workspace/zaobao-kit/build.py DATE
python3 /workspace/zaobao-kit/deploy.py DATE              # 默认空跑
python3 /workspace/zaobao-kit/deploy.py DATE --prod
 /workspace/zaobao-kit/verify.sh DATE [--live]
```

本地试构建（本手册编写时用 `2099-01-01 --sample`，输出在 `/workspace/zaobao-kit/_dry/`，**从未部署**）：

```bash
python3 /workspace/zaobao-kit/new_issue.py 2099-01-01 --sample --force
# --sample 把稿件和样例图放在 /workspace/zaobao-kit/_dry/z0101 与 img0101，不污染 /workspace/z*
python3 /workspace/zaobao-kit/build.py 2099-01-01 \
  --zdir /workspace/zaobao-kit/_dry/z0101 \
  --imgdir /workspace/zaobao-kit/_dry/img0101 \
  --out /workspace/zaobao-kit/_dry/2099-01-01
 /workspace/zaobao-kit/verify.sh 2099-01-01 /workspace/zaobao-kit/_dry/2099-01-01
python3 /workspace/zaobao-kit/deploy.py 2099-01-01 --root /workspace/zaobao-kit/_dry/2099-01-01
# 上面最后一步仍是空跑；年分 ≥2090 或标题含「试构建」时 --prod 会被拒绝。
```

