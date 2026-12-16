# Wordmark

[打开网站](https://wy5327.github.io/english-checkin/)

使用高考、四级、六级词库翻卡背词。检测按序号抽取 10 道形近词选择和 10 道中文释义题，答中任一完整义项即可。词库来自 [ECDICT](https://github.com/skywind3000/ECDICT)，授权见 [MIT](public/ECDICT-LICENSE.txt)。词序决定历史题目的含义，已发布的序号必须保持不变。

## 本地运行

Node.js 22.22 或更高版本，运行 `npm ci` 和 `npm run dev`。通过 `npm test` 检查抽题、判分与数据库权限，`npm run build` 构建。

## 连接私密打卡

使用单独的 Supabase 项目。关闭公开注册，预先创建并确认 learner@wordmark.example.com 和 reader@wordmark.example.com 两个内部账号，各用独立的随机密码。前台用户名分别为 learner 和 reader，不需要个人邮箱。运行 `supabase.sql` 一次，按账号 ID 限制权限。

将项目 URL 和可公开的 publishable key 分别配置为 GitHub Actions 仓库变量 WORDMARK_URL 和 WORDMARK_PUBLISHABLE_KEY。Pages 选择 GitHub Actions，运行 Wordmark Pages 工作流。本地调试使用 .env.local 中的 VITE_SUPABASE_URL 和 VITE_SUPABASE_KEY。不得在前端写入管理密钥或密码。

未配置云服务时仅提供访客功能。学习者提交的成绩用于日常自测，客户端判分，不适合正式考试。

