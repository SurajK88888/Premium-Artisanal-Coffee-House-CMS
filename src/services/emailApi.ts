import type { EmailNotificationLog, EmailTriggerSource, Order, WebsiteContent } from '../types';
import { buildOrderConfirmationEmail } from './orderEmailTemplate';

export interface SendOrderEmailResult {
  success: boolean;
  log: EmailNotificationLog;
  error?: string;
}

function buildLocalPreviewLog(
  order: Order,
  storeContent: WebsiteContent | undefined,
  triggerSource: EmailTriggerSource,
  errorMessage?: string
): EmailNotificationLog {
  const summary = buildOrderConfirmationEmail(order, storeContent);
  return {
    id: `mail-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    orderId: order.id,
    recipientEmail: (order.customerEmail || '').trim().toLowerCase(),
    recipientName: order.customerName || 'Valued Guest',
    subject: summary.subject,
    deliveryMode: 'preview',
    status: errorMessage ? 'failed' : 'preview',
    triggerSource,
    errorMessage,
    subtotal: summary.subtotal,
    taxAmount: summary.taxAmount,
    grandTotal: summary.grandTotal,
    itemCount: summary.itemCount,
    htmlBody: summary.htmlBody,
    textBody: summary.textBody,
    sentAt: new Date().toISOString(),
  };
}

export async function dispatchOrderConfirmationEmailApi(
  order: Order,
  storeContent?: WebsiteContent,
  triggerSource: EmailTriggerSource = 'auto-confirm'
): Promise<SendOrderEmailResult> {
  try {
    const res = await fetch('/api/notifications/order-confirmed', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        order,
        storeContent,
        triggerSource,
      }),
    });

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      const fallbackLog = buildLocalPreviewLog(order, storeContent, triggerSource);
      return { success: true, log: fallbackLog };
    }

    const data = await res.json();
    if (data?.log) {
      return {
        success: Boolean(data.success),
        log: data.log as EmailNotificationLog,
        error: data.error,
      };
    }

    const failedLog = buildLocalPreviewLog(
      order,
      storeContent,
      triggerSource,
      data?.error || 'Could not dispatch order confirmation email.'
    );
    return {
      success: false,
      log: failedLog,
      error: data?.error || 'Could not dispatch order confirmation email.',
    };
  } catch (err: any) {
    const fallbackLog = buildLocalPreviewLog(
      order,
      storeContent,
      triggerSource,
      undefined
    );
    return {
      success: true,
      log: fallbackLog,
      error: err?.message,
    };
  }
}
