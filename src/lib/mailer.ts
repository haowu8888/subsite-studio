// SMTP 发信：配置 SMTP_HOST / SMTP_USER / SMTP_PASS 后启用（未配置时注册不要求邮箱验证码，也没有找回密码）
import { createTransport, type Transporter } from "nodemailer";

interface MailConfig {
  host: string;
  port: number;
  user: string;
  pass: string;
  from: string;
}

function readConfig(): MailConfig | null {
  const host = (process.env.SMTP_HOST || "").trim();
  const user = (process.env.SMTP_USER || "").trim();
  const pass = process.env.SMTP_PASS || "";
  if (!host || !user || !pass) return null;
  const port = Number(process.env.SMTP_PORT) || 465;
  // QQ / 163 等邮箱要求发件人与登录账号一致，默认用账号本身
  const from = (process.env.SMTP_FROM || "").trim() || `"灵站工坊" <${user}>`;
  return { host, port, user, pass, from };
}

export function isMailEnabled(): boolean {
  return readConfig() !== null;
}

let transporter: Transporter | null = null;

function getTransporter(config: MailConfig) {
  if (!transporter) {
    transporter = createTransport({
      host: config.host,
      port: config.port,
      secure: config.port === 465,
      auth: { user: config.user, pass: config.pass },
      connectionTimeout: 15_000,
      greetingTimeout: 10_000,
      socketTimeout: 30_000,
    });
  }
  return transporter;
}

export async function sendMail(to: string, subject: string, text: string, html?: string) {
  const config = readConfig();
  if (!config) throw new Error("SMTP 未配置");
  await getTransporter(config).sendMail({ from: config.from, to, subject, text, html });
}
