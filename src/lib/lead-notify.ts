import { guardedPostJson } from "./guarded-fetch";
import { isMailEnabled, sendMail } from "./mailer";
import { checkPublicHttpUrl } from "./url-guard";

export interface LeadNotifySite {
  id: string;
  name: string;
  slug: string;
  notifyEmail: boolean;
  notifyWebhookUrl: string;
  ownerEmail: string;
}

export interface LeadNotifyPayload {
  id: string;
  visitorName: string;
  visitorContact: string;
  message: string;
  createdAt: Date;
}

/** 根据常见 Webhook 域名自动拼装飞书 / 企微 / 钉钉 / 通用 JSON 负载 */
export function buildWebhookPayload(
  webhookUrl: string,
  site: Pick<LeadNotifySite, "id" | "name" | "slug">,
  lead: LeadNotifyPayload
): Record<string, unknown> {
  const summary = [
    `📩 站点「${site.name}」收到新访客留言`,
    `称呼：${lead.visitorName}`,
    `联系方式：${lead.visitorContact}`,
    `内容：${lead.message}`,
  ].join("\n");

  const lower = webhookUrl.toLowerCase();
  if (lower.includes("feishu.cn") || lower.includes("larksuite.com")) {
    return {
      msg_type: "text",
      content: { text: summary },
    };
  }
  if (lower.includes("qyapi.weixin.qq.com") || lower.includes("oapi.dingtalk.com")) {
    return {
      msgtype: "text",
      text: { content: summary },
    };
  }
  return {
    event: "site.lead.created",
    site: { id: site.id, name: site.name, slug: site.slug },
    lead: {
      id: lead.id,
      visitorName: lead.visitorName,
      visitorContact: lead.visitorContact,
      message: lead.message,
      createdAt: lead.createdAt.toISOString(),
    },
    text: summary,
  };
}

/** 异步触发新留言提醒（SMTP 邮件 + Webhook 推送），失败仅记录告警不影响访客提交 */
export async function notifyNewLead(
  site: LeadNotifySite,
  lead: LeadNotifyPayload
): Promise<void> {
  const tasks: Promise<unknown>[] = [];

  if (site.notifyEmail && site.ownerEmail && isMailEnabled()) {
    const subject = `[灵站工坊] 你的站点「${site.name}」收到一条新访客留言`;
    const text = [
      `站点名称：${site.name} (/${site.slug})`,
      `访客称呼：${lead.visitorName}`,
      `联系方式：${lead.visitorContact}`,
      `留言内容：`,
      lead.message,
      "",
      "登录灵站工坊控制台即可查看、标记已读或导出全部留言。",
    ].join("\n");
    tasks.push(
      sendMail(site.ownerEmail, subject, text).catch((err) => {
        console.warn(
          "[lead_notify_email_failed]",
          site.id,
          err instanceof Error ? err.message : err
        );
      })
    );
  }

  const webhook = site.notifyWebhookUrl.trim();
  if (webhook) {
    tasks.push(
      (async () => {
        const urlErr = await checkPublicHttpUrl(webhook);
        if (urlErr) return;
        const payload = buildWebhookPayload(webhook, site, lead);
        await guardedPostJson(webhook, {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          timeoutMs: 8000,
          blockPrivate: true,
        });
      })().catch((err) => {
        console.warn(
          "[lead_notify_webhook_failed]",
          site.id,
          err instanceof Error ? err.message : err
        );
      })
    );
  }

  if (tasks.length > 0) {
    await Promise.allSettled(tasks);
  }
}
