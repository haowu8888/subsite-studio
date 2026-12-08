import type { CustomHtmlStarter } from "./types";

export const CUSTOM_HTML_STARTERS: CustomHtmlStarter[] = [
  {
    key: "cyber-launch",
    name: "霓虹科技新品倒计时页",
    description: "带动态渐变光效、实时倒计时脚本与邮件订阅交互的暗黑科幻落地页。",
    html: `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>NEBULA OS — 即将降临</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", sans-serif;
      background: radial-gradient(circle at 20% 20%, #312e81 0%, #09090b 55%, #020617 100%);
      color: #f8fafc;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
      overflow-x: hidden;
    }
    .card {
      max-width: 720px;
      width: 100%;
      background: rgba(15, 23, 42, 0.72);
      border: 1px solid rgba(99, 102, 241, 0.35);
      border-radius: 28px;
      padding: 48px 36px;
      text-align: center;
      backdrop-filter: blur(20px);
      box-shadow: 0 25px 80px -20px rgba(79, 70, 229, 0.45);
    }
    .badge {
      display: inline-block;
      padding: 6px 16px;
      border-radius: 999px;
      font-size: 13px;
      letter-spacing: 0.08em;
      background: rgba(99, 102, 241, 0.2);
      border: 1px solid rgba(129, 140, 248, 0.4);
      color: #a5b4fc;
      margin-bottom: 20px;
    }
    h1 {
      font-size: clamp(32px, 5vw, 52px);
      line-height: 1.15;
      background: linear-gradient(135deg, #ffffff 0%, #a5b4fc 50%, #38bdf8 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      margin-bottom: 16px;
    }
    p.desc {
      color: #94a3b8;
      font-size: 17px;
      line-height: 1.7;
      max-width: 540px;
      margin: 0 auto 32px;
    }
    .timer {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 12px;
      margin-bottom: 36px;
    }
    .time-box {
      background: rgba(30, 41, 59, 0.7);
      border: 1px solid rgba(148, 163, 184, 0.16);
      border-radius: 16px;
      padding: 18px 10px;
    }
    .time-val { font-size: 30px; font-weight: 700; color: #38bdf8; }
    .time-lbl { font-size: 12px; color: #64748b; margin-top: 4px; }
    .form {
      display: flex;
      gap: 10px;
      max-width: 460px;
      margin: 0 auto;
    }
    input {
      flex: 1;
      padding: 14px 18px;
      border-radius: 12px;
      border: 1px solid rgba(148, 163, 184, 0.25);
      background: rgba(2, 6, 23, 0.6);
      color: #fff;
      font-size: 15px;
      outline: none;
    }
    button {
      padding: 14px 24px;
      border-radius: 12px;
      border: none;
      background: linear-gradient(135deg, #6366f1, #0ea5e9);
      color: white;
      font-weight: 600;
      cursor: pointer;
      transition: transform 0.15s ease, opacity 0.15s ease;
    }
    button:hover { transform: translateY(-1px); opacity: 0.95; }
    #tip { margin-top: 16px; font-size: 14px; color: #34d399; min-height: 20px; }
    @media (max-width: 520px) {
      .form { flex-direction: column; }
      .card { padding: 32px 20px; }
    }
  </style>
</head>
<body>
  <main class="card">
    <span class="badge">✨ NEXT-GEN WORKSPACE 2026</span>
    <h1>全新空间操作系统即将揭晓</h1>
    <p class="desc">突破屏幕边界的灵感画布与实时 AI 副驾驶。首批内测席位限量发放中，输入邮箱锁定优先邀请码。</p>
    <div class="timer">
      <div class="time-box"><div class="time-val" id="d">07</div><div class="time-lbl">天</div></div>
      <div class="time-box"><div class="time-val" id="h">14</div><div class="time-lbl">小时</div></div>
      <div class="time-box"><div class="time-val" id="m">38</div><div class="time-lbl">分钟</div></div>
      <div class="time-box"><div class="time-val" id="s">59</div><div class="time-lbl">秒</div></div>
    </div>
    <!-- data-subsite-lead：提交内容会自动进入站点后台的「留言」收件箱 -->
    <form class="form" data-subsite-lead="#tip">
      <input type="hidden" name="name" value="预约访客" />
      <input type="hidden" name="message" value="预约内测邀请码" />
      <input name="contact" type="email" required placeholder="输入你的常用邮箱..." />
      <button type="submit">抢先预约</button>
    </form>
    <div id="tip"></div>
  </main>
  <script>
    const target = Date.now() + 7 * 86400 * 1000 + 14 * 3600 * 1000;
    setInterval(() => {
      const diff = Math.max(0, Math.floor((target - Date.now()) / 1000));
      document.getElementById('d').textContent = String(Math.floor(diff / 86400)).padStart(2, '0');
      document.getElementById('h').textContent = String(Math.floor((diff % 86400) / 3600)).padStart(2, '0');
      document.getElementById('m').textContent = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
      document.getElementById('s').textContent = String(diff % 60).padStart(2, '0');
    }, 1000);
  </script>
</body>
</html>`,
  },
  {
    key: "glass-card",
    name: "极光毛玻璃互动名片",
    description: "轻盈通透的毛玻璃个人社交卡片，内置一键复制微信号与状态切换。",
    html: `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>个人数字名片</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 24px;
      font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif;
      background: linear-gradient(135deg, #fdf2f8 0%, #eef2ff 50%, #ecfeff 100%);
      color: #0f172a;
    }
    .box {
      width: 100%;
      max-width: 440px;
      background: rgba(255, 255, 255, 0.78);
      backdrop-filter: blur(20px);
      border: 1px solid rgba(255, 255, 255, 0.9);
      border-radius: 28px;
      padding: 36px 28px;
      box-shadow: 0 20px 60px -15px rgba(15, 23, 42, 0.08);
      text-align: center;
    }
    .avatar {
      width: 80px;
      height: 80px;
      border-radius: 50%;
      margin: 0 auto 16px;
      background: linear-gradient(135deg, #6366f1, #ec4899);
      color: #fff;
      font-size: 34px;
      display: grid;
      place-items: center;
      box-shadow: 0 10px 25px -5px rgba(99, 102, 241, 0.45);
    }
    h1 { font-size: 24px; margin-bottom: 6px; }
    .role { font-size: 14px; color: #6366f1; font-weight: 600; margin-bottom: 14px; }
    .bio { font-size: 14px; color: #475569; line-height: 1.65; margin-bottom: 24px; }
    .links { display: flex; flex-direction: column; gap: 12px; }
    .btn {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 14px 18px;
      border-radius: 16px;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      color: #1e293b;
      text-decoration: none;
      font-weight: 500;
      font-size: 15px;
      cursor: pointer;
      transition: all 0.18s ease;
    }
    .btn:hover { border-color: #6366f1; transform: translateY(-2px); box-shadow: 0 8px 20px -8px rgba(99,102,241,0.25); }
    .toast { margin-top: 16px; font-size: 13px; color: #059669; min-height: 18px; }
  </style>
</head>
<body>
  <div class="box">
    <div class="avatar">🌟</div>
    <h1>陈星河 Xinghe</h1>
    <div class="role">AI 产品经理 · 独立创作者</div>
    <p class="bio">热爱把复杂的技术变成人人可用的温暖小工具。欢迎交流产品增长、独立变现与效率工作流。</p>
    <div class="links">
      <a class="btn" href="https://github.com" target="_blank" rel="noreferrer"><span>💻 GitHub 开源主页</span><span>→</span></a>
      <a class="btn" href="https://juejin.cn" target="_blank" rel="noreferrer"><span>✍️ 技术专栏与随笔</span><span>→</span></a>
      <button class="btn" onclick="navigator.clipboard?.writeText('Xinghe_AI'); document.getElementById('msg').textContent='✅ 已复制微信号：Xinghe_AI';">
        <span>💬 点击复制微信联系</span><span>复制</span>
      </button>
    </div>
    <div class="toast" id="msg"></div>
  </div>
</body>
</html>`,
  },
];
