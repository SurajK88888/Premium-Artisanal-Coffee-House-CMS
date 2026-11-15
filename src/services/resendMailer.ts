import { Resend } from 'resend';
import nodemailer from 'nodemailer';
import { buildOrderConfirmationEmail } from './orderEmailTemplate.ts';
import type {
  EmailDeliveryMode,
  EmailDeliveryStatus,
  EmailNotificationLog,
  EmailServiceStatus,
  EmailTriggerSource,
  Order,
  ResendKeyValidity,
  ServerHealthReport,
  WebsiteContent,
} from '../types.ts';

const PLACEHOLDER_SECRETS = new Set([
  'my_resend_api_key',
  'your_resend_api_key',
  're_xxxxxxxxx',
  'changeme',
  'placeholder',
]);

function isConfiguredSecret(value: string | undefined): value is string {
  if (!value) return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  return !PLACEHOLDER_SECRETS.has(trimmed.toLowerCase());
}

function sanitizeTagValue(value: string, fallback = 'unknown'): string {
  const cleaned = value.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 256);
  return cleaned || fallback;
}

function isRetryableResendError(err: { statusCode?: number | null; name?: string; message?: string }): boolean {
  const statusCode = typeof err.statusCode === 'number' ? err.statusCode : 0;
  if (statusCode === 429 || statusCode >= 500) return true;
  if (statusCode >= 400 && statusCode < 500) return false;
  const msg = (err.message || '').toLowerCase();
  const name = (err.name || '').toLowerCase();
  return (
    name === 'application_error' ||
    name === 'rate_limit_exceeded' ||
    msg.includes('timeout') ||
    msg.includes('network') ||
    msg.includes('econnreset') ||
    msg.includes('etimedout') ||
    msg.includes('fetch failed')
  );
}

function formatResendErrorMessage(err: { statusCode?: number | null; name?: string; message?: string }): string {
  const raw = err.message || 'Resend delivery failed.';
  if (err.statusCode === 401 || err.statusCode === 403) {
    if (raw.toLowerCase().includes('domain')) {
      return `${raw} Verify your sending domain in Resend and set EMAIL_FROM to that verified domain.`;
    }
    if (raw.toLowerCase().includes('api key') || err.statusCode === 401) {
      return `${raw} Check that RESEND_API_KEY is valid in your server Secrets.`;
    }
  }
  return raw;
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

let cachedResendKey: string | null = null;
let cachedResendClient: Resend | null = null;

function getResendClient(apiKey: string): Resend {
  if (cachedResendClient && cachedResendKey === apiKey) {
    return cachedResendClient;
  }
  cachedResendKey = apiKey;
  cachedResendClient = new Resend(apiKey);
  return cachedResendClient;
}

export function getNotificationServiceStatus(fallbackContactEmail?: string): EmailServiceStatus {
  const rawResendKey = process.env.RESEND_API_KEY;
  const resendConfigured = isConfiguredSecret(rawResendKey);

  const smtpHost = process.env.SMTP_HOST?.trim();
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  const smtpConfigured = Boolean(smtpHost && smtpUser && smtpPass);

  const customFrom = process.env.EMAIL_FROM?.trim();
  const usingCustomFrom = Boolean(customFrom);
  const defaultResendFrom = 'Aroma House Roasters <onboarding@resend.dev>';
  const defaultLocalFrom = `Aroma House Roasters <${fallbackContactEmail?.trim() || 'concierge@aromahouse.com'}>`;

  const provider: EmailDeliveryMode = resendConfigured
    ? 'resend'
    : smtpConfigured
    ? 'smtp'
    : 'preview';

  const fromAddress =
    customFrom || (resendConfigured ? defaultResendFrom : defaultLocalFrom);

  let warning: string | undefined;
  if (resendConfigured && !usingCustomFrom) {
    warning =
      'EMAIL_FROM is not configured; using Resend sandbox sender (onboarding@resend.dev). Verify your custom domain in Resend and set EMAIL_FROM for production customer delivery.';
  } else if (!resendConfigured && !smtpConfigured) {
    warning =
      'Running in Preview Mode. Add RESEND_API_KEY and EMAIL_FROM to your server Secrets to enable live customer inbox delivery.';
  }

  return {
    provider,
    resendConfigured,
    smtpConfigured,
    fromAddress,
    usingCustomFrom,
    warning,
  };
}

export async function checkResendServerHealth(
  fallbackContactEmail?: string
): Promise<ServerHealthReport> {
  const checkedAt = new Date().toISOString();
  const environment = process.env.NODE_ENV || 'development';
  const statusSnapshot = getNotificationServiceStatus(fallbackContactEmail);
  const rawKey = process.env.RESEND_API_KEY;
  const keyPresent = isConfiguredSecret(rawKey);
  const trimmedKey = keyPresent ? rawKey.trim() : '';
  const keyFormatValid = keyPresent && /^re_[A-Za-z0-9_]{8,}$/.test(trimmedKey);

  let keyValidity: ResendKeyValidity = 'missing';
  let verifiedDomainsCount: number | undefined;
  let detailMessage =
    'RESEND_API_KEY is not configured in server Secrets. Emails currently run in Preview Mode.';

  if (keyPresent && !keyFormatValid) {
    keyValidity = 'malformed';
    detailMessage =
      'RESEND_API_KEY is set, but its format looks invalid (Resend keys begin with "re_").';
  } else if (keyPresent && keyFormatValid) {
    try {
      const resend = getResendClient(trimmedKey);
      const { data, error } = await resend.domains.list();

      if (!error) {
        keyValidity = 'valid_full';
        const domainList = Array.isArray(data?.data) ? data.data : [];
        verifiedDomainsCount = domainList.filter((d) => d.status === 'verified').length;
        detailMessage =
          verifiedDomainsCount > 0
            ? `RESEND_API_KEY is valid (Full Access) with ${verifiedDomainsCount} verified sending ${
                verifiedDomainsCount === 1 ? 'domain' : 'domains'
              }.`
            : 'RESEND_API_KEY is valid (Full Access), with 0 verified custom domains found yet.';
      } else if (error.name === 'restricted_api_key') {
        keyValidity = 'valid_sending';
        detailMessage =
          'RESEND_API_KEY is valid and authenticated with Sending-Only scope. Ready to send transactional emails.';
      } else if (
        error.name === 'invalid_api_key' ||
        error.name === 'validation_error' ||
        error.statusCode === 400 ||
        error.statusCode === 401 ||
        error.statusCode === 403
      ) {
        keyValidity = 'invalid';
        detailMessage = formatResendErrorMessage(error);
      } else {
        keyValidity = 'unreachable';
        detailMessage = `Resend API returned an unexpected status (${error.message || 'unknown error'}).`;
      }
    } catch (err: any) {
      keyValidity = 'unreachable';
      detailMessage = `Unable to reach Resend API for read-only verification: ${
        err?.message || 'Network error'
      }`;
    }
  }

  return {
    serverOk: true,
    checkedAt,
    environment,
    keyPresent,
    keyFormatValid,
    keyValidity,
    provider: statusSnapshot.provider,
    fromAddress: statusSnapshot.fromAddress,
    usingCustomFrom: statusSnapshot.usingCustomFrom,
    verifiedDomainsCount,
    detailMessage,
  };
}

async function sendViaConfiguredTransport(params: {
  recipientEmail: string;
  subject: string;
  htmlBody: string;
  textBody: string;
  fallbackContactEmail?: string;
  idempotencyKey: string;
  tags: Array<{ name: string; value: string }>;
}): Promise<{
  deliveryMode: EmailDeliveryMode;
  status: EmailDeliveryStatus;
  providerMessageId?: string;
  errorMessage?: string;
}> {
  const {
    recipientEmail,
    subject,
    htmlBody,
    textBody,
    fallbackContactEmail,
    idempotencyKey,
    tags,
  } = params;

  const statusSnapshot = getNotificationServiceStatus(fallbackContactEmail);
  const fromAddress = statusSnapshot.fromAddress;
  const replyTo = fallbackContactEmail?.trim() || undefined;

  let deliveryMode: EmailDeliveryMode = 'preview';
  let status: EmailDeliveryStatus = 'preview';
  let providerMessageId: string | undefined;
  let errorMessage: string | undefined;

  if (statusSnapshot.resendConfigured && process.env.RESEND_API_KEY) {
    deliveryMode = 'resend';
    const resend = getResendClient(process.env.RESEND_API_KEY.trim());
    const maxAttempts = 3;
    const retryDelaysMs = [350, 900];

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const { data, error } = await resend.emails.send(
          {
            from: fromAddress,
            to: [recipientEmail],
            ...(replyTo ? { replyTo } : {}),
            subject,
            html: htmlBody,
            text: textBody,
            tags,
          },
          {
            idempotencyKey,
          }
        );

        if (error) {
          if (attempt < maxAttempts && isRetryableResendError(error)) {
            await sleep(retryDelaysMs[attempt - 1] ?? 600);
            continue;
          }
          status = 'failed';
          errorMessage = formatResendErrorMessage(error);
          break;
        }

        status = 'sent';
        providerMessageId = data?.id;
        errorMessage = undefined;
        break;
      } catch (err: any) {
        const errShape = {
          statusCode: err?.statusCode ?? err?.status ?? null,
          name: err?.name,
          message: err?.message,
        };
        if (attempt < maxAttempts && isRetryableResendError(errShape)) {
          await sleep(retryDelaysMs[attempt - 1] ?? 600);
          continue;
        }
        status = 'failed';
        errorMessage = formatResendErrorMessage(errShape);
        break;
      }
    }
  } else if (statusSnapshot.smtpConfigured) {
    deliveryMode = 'smtp';
    const smtpHost = process.env.SMTP_HOST!.trim();
    const smtpUser = process.env.SMTP_USER!.trim();
    const smtpPass = process.env.SMTP_PASS!.trim();
    const smtpPort = Number(process.env.SMTP_PORT) || 587;
    const smtpSecure = process.env.SMTP_SECURE === 'true' || smtpPort === 465;

    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpSecure,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });
      const info = await transporter.sendMail({
        from: fromAddress,
        ...(replyTo ? { replyTo } : {}),
        to: recipientEmail,
        subject,
        html: htmlBody,
        text: textBody,
      });
      status = 'sent';
      providerMessageId = info.messageId;
    } catch (err: any) {
      status = 'failed';
      errorMessage = err?.message || 'SMTP mail transport failed.';
    }
  }

  return { deliveryMode, status, providerMessageId, errorMessage };
}

export async function dispatchOrderConfirmationNotification(params: {
  order: Order;
  recipientEmail: string;
  storeContent?: Partial<WebsiteContent>;
  triggerSource: EmailTriggerSource;
  idempotencyKey?: string;
}): Promise<EmailNotificationLog> {
  const { order, recipientEmail, storeContent, triggerSource, idempotencyKey } = params;
  const summary = buildOrderConfirmationEmail(
    {
      ...order,
      customerEmail: recipientEmail,
    },
    storeContent
  );

  const sentAt = new Date().toISOString();
  const effectiveIdempotencyKey =
    idempotencyKey?.trim() ||
    (triggerSource === 'auto-confirm'
      ? `order-confirmed/${order.id}`
      : `${triggerSource}/${order.id}/${Date.now()}`);

  const transportResult = await sendViaConfiguredTransport({
    recipientEmail,
    subject: summary.subject,
    htmlBody: summary.htmlBody,
    textBody: summary.textBody,
    fallbackContactEmail: storeContent?.contactEmail,
    idempotencyKey: effectiveIdempotencyKey,
    tags: [
      { name: 'order_id', value: sanitizeTagValue(order.id, 'order') },
      { name: 'trigger_source', value: sanitizeTagValue(triggerSource, 'confirm') },
    ],
  });

  return {
    id: `mail-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    orderId: order.id,
    recipientEmail,
    recipientName: order.customerName || 'Valued Guest',
    subject: summary.subject,
    deliveryMode: transportResult.deliveryMode,
    status: transportResult.status,
    triggerSource,
    providerMessageId: transportResult.providerMessageId,
    errorMessage: transportResult.errorMessage,
    subtotal: summary.subtotal,
    taxRatePercent: summary.taxRatePercent,
    taxAmount: summary.taxAmount,
    grandTotal: summary.grandTotal,
    itemCount: summary.itemCount,
    htmlBody: summary.htmlBody,
    textBody: summary.textBody,
    sentAt,
  };
}

export async function dispatchHelloWorldAdminEmail(params: {
  recipientEmail: string;
  adminName?: string;
  storeContent?: Partial<WebsiteContent>;
}): Promise<EmailNotificationLog> {
  const { recipientEmail, adminName, storeContent } = params;
  const sentAt = new Date().toISOString();
  const cleanName = (adminName || 'Administrator').trim();
  const subject = 'Hello World — Aroma House Resend Server Health Test';
  const safeName = cleanName
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
  const safeEmail = recipientEmail
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  const htmlBody = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${subject}</title>
</head>
<body style="margin:0;padding:0;background-color:#F4EFE8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#180D09;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F4EFE8;padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="560" cellspacing="0" cellpadding="0" style="max-width:560px;width:100%;background-color:#FFFFFF;border:1px solid #E5D8C7;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="background-color:#180D09;padding:24px 28px;border-bottom:3px solid #D6A66A;">
              <div style="font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:#D6A66A;font-weight:700;">
                Aroma House Roasters · Server Health
              </div>
              <h1 style="margin:8px 0 0;font-size:24px;color:#F5EFE6;font-weight:600;">
                Hello World!
              </h1>
            </td>
          </tr>
          <tr>
            <td style="padding:24px 28px;">
              <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#180D09;">
                Hello <strong>${safeName}</strong>,
              </p>
              <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#3E2A1E;">
                This is a quick <strong>Hello World</strong> verification email triggered from the Aroma House Management Console Server Health panel to confirm your Resend API integration is operational.
              </p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#FAF7F2;border:1px solid #EAE1D5;border-radius:10px;padding:12px 16px;font-size:12px;color:#6E5A49;">
                <tr>
                  <td style="padding:4px 0;">Recipient</td>
                  <td style="padding:4px 0;text-align:right;font-weight:600;color:#180D09;font-family:ui-monospace,monospace;">${safeEmail}</td>
                </tr>
                <tr>
                  <td style="padding:4px 0;">Timestamp</td>
                  <td style="padding:4px 0;text-align:right;color:#180D09;font-family:ui-monospace,monospace;">${sentAt}</td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const textBody = [
    'Hello World!',
    '',
    `Hello ${cleanName},`,
    'This is a quick Hello World verification email triggered from the Aroma House Management Console Server Health panel.',
    `Recipient: ${recipientEmail}`,
    `Timestamp: ${sentAt}`,
  ].join('\n');

  const helloId = `HELLO-${Date.now().toString().slice(-5)}`;
  const transportResult = await sendViaConfiguredTransport({
    recipientEmail,
    subject,
    htmlBody,
    textBody,
    fallbackContactEmail: storeContent?.contactEmail,
    idempotencyKey: `hello-world/${helloId}`,
    tags: [
      { name: 'order_id', value: sanitizeTagValue(helloId, 'hello') },
      { name: 'trigger_source', value: 'hello_world' },
    ],
  });

  return {
    id: `mail-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    orderId: helloId,
    recipientEmail,
    recipientName: cleanName,
    subject,
    deliveryMode: transportResult.deliveryMode,
    status: transportResult.status,
    triggerSource: 'test-dispatch',
    providerMessageId: transportResult.providerMessageId,
    errorMessage: transportResult.errorMessage,
    subtotal: 0,
    taxRatePercent: 0,
    taxAmount: 0,
    grandTotal: 0,
    itemCount: 0,
    htmlBody,
    textBody,
    sentAt,
  };
}
