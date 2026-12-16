# Wordmark

[打开网站](https://wy5327.github.io/english-checkin/)

使用课本词汇、四级、六级词库翻卡背词。检测按序号抽取 10 道形近词选择和 10 道中文释义题，答中任一完整义项即可。四、六级词库来自 [ECDICT](https://github.com/skywind3000/ECDICT)，授权见 [MIT](public/ECDICT-LICENSE.txt)。词序决定历史题目的含义，已发布的序号必须保持不变。

首页「课本词汇」按 Unit 1–5 和 iExplore 1–2 划分为 10 个独立小节，源自提供的课本照片。每节按印刷顺序收录生词、短语与表达和专有名词，勾选、进度和检测序号在各节内独立计算。检测时选择「课本」可切换小节。词条见 [textbook.ts](src/textbook.ts)，不要重排已发布的词条。

## 本地运行

Node.js 22.22 或更高版本，运行 `npm ci` 和 `npm run dev`。通过 `npm test` 检查抽题、判分与数据库权限，`npm run build` 构建。

## 连接私密打卡

使用单独的 Supabase 项目。关闭公开注册，预先创建并确认 learner@wordmark.example.com 和 reader@wordmark.example.com 两个内部账号，各用独立的随机密码。前台用户名分别为 learner 和 reader，不需要个人邮箱。运行 `supabase.sql` 一次，按账号 ID 限制权限。

将项目 URL 和可公开的 publishable key 分别配置为 GitHub Actions 仓库变量 WORDMARK_URL 和 WORDMARK_PUBLISHABLE_KEY。Pages 选择 GitHub Actions，运行 Wordmark Pages 工作流。本地调试使用 .env.local 中的 VITE_SUPABASE_URL 和 VITE_SUPABASE_KEY。不得在前端写入管理密钥或密码。

未配置云服务时仅提供访客功能。学习者提交的成绩用于日常自测，客户端判分，不适合正式考试。

## AI 聊天

聊天页运行在 GitHub Pages，模型调用由独立的 Python 后端通过 [DeepSeek Harness SDK](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/user/guide/python-sdk.md) 完成。后端使用 DeepSeek 模型凭证，访客不需要登录。聊天页仅发送当前对话的最近七条消息。

在一台可访问 DeepSeek 模型服务的 Linux 主机上，从仓库根目录执行以下命令。

```sh
python -m pip install -r server/requirements.txt
gunicorn --chdir server --bind 127.0.0.1:8791 --threads 4 --timeout 65 wordmark_ai:application
```

把 `DEEPSEEK_API_KEY` 设置为后端服务密钥。用 `WORDMARK_AI_DATA` 指定后端可写的持久目录，用 `WORDMARK_AI_DAILY_LIMIT` 设置所有访客合计的每日请求上限，默认 50 次，按北京时间重置。多个进程使用同一个目录才能共享额度，部署时运行一个实例。反向代理对外提供 HTTPS 的 `/chat`，并限制请求体为 96 KB。

将公开 HTTPS 地址（含 `/chat`）保存为 GitHub Actions 仓库变量 `WORDMARK_AI_URL`，然后运行 Wordmark Pages。该变量只容纳公开地址。未配置时聊天页会提示服务尚未连接。

本地可执行 `python -B tests/harness_smoke.py`。烟雾测试启动真实 Harness SDK 并调用本地模拟模型，无需使用正式密钥。

### Linux 云服务器部署

以下配置适用于带公网 IPv4 的 Ubuntu 云主机，例如 [Oracle Cloud Always Free](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm)。需要 Docker Engine 和 Docker Compose。只对公网开放 Web 端口 TCP 80 和 443，SSH 规则限管理端地址。服务器上的 Python 容器通过内部网络被 Caddy 转发。

在服务器克隆仓库，进入 `server`，创建仅部署用户可读写的 `.env`，填入下列变量。

```dotenv
WORDMARK_AI_HOST=你的公网IPv4地址
DEEPSEEK_API_KEY=在服务器上填入真实密钥
WORDMARK_AI_DAILY_LIMIT=50
```

执行 `docker compose config --quiet` 和 `docker compose up -d --build`。Caddy 会通过 [Let's Encrypt](https://letsencrypt.org/2026/01/15/6day-and-ip-general-availability) 申请并续签公网证书。容器会随 Docker 重启，用量和证书保存在 Docker 卷中。更新代码后用同一条 `up` 命令重新构建。保留由 Compose 创建的数据卷，以延续当天的调用计数。

从公网访问 `https://你的公网IPv4地址/healthz`，查看服务是否已配置。再用允许的 Origin 发一次真实聊天请求，确认 DeepSeek 能回复，随后把 `https://你的公网IPv4地址/chat` 配置为页面的 `WORDMARK_AI_URL`。

