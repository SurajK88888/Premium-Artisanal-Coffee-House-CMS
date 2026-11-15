import type {
  EmailNotificationLog,
  EmailServiceStatus,
  EmailTriggerSource,
  Order,
  ServerHealthReport,
  WebsiteContent,
} from '../types';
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
    taxRatePercent: summary.taxRatePercent,
    taxAmount: summary.taxAmount,
    grandTotal: summary.grandTotal,
    itemCount: summary.itemCount,
    htmlBody: summary.htmlBody,
    textBody: summary.textBody,
    sentAt: new Date().toISOString(),
  };
}

export async function fetchEmailServiceStatusApi(
  contactEmail?: string
): Promise<EmailServiceStatus> {
  try {
    const query = contactEmail
      ? `?contactEmail=${encodeURIComponent(contactEmail)}`
      : '';
    const res = await fetch(`/api/notifications/status${query}`);
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) {
      return {
        provider: 'preview',
        resendConfigured: false,
        smtpConfigured: false,
        fromAddress: `Aroma House Roasters <${contactEmail || 'concierge@aromahouse.com'}>`,
        usingCustomFrom: false,
        warning: 'Backend notification status unavailable; operating in Preview Mode.',
      };
    }

    const data = await res.json();
    return {
      provider: data.provider || 'preview',
      resendConfigured: Boolean(data.resendConfigured),
      smtpConfigured: Boolean(data.smtpConfigured),
      fromAddress:
        data.fromAddress ||
        `Aroma House Roasters <${contactEmail || 'concierge@aromahouse.com'}>`,
      usingCustomFrom: Boolean(data.usingCustomFrom),
      warning: data.warning,
    };
  } catch {
    return {
      provider: 'preview',
      resendConfigured: false,
      smtpConfigured: false,
      fromAddress: `Aroma House Roasters <${contactEmail || 'concierge@aromahouse.com'}>`,
      usingCustomFrom: false,
      warning: 'Unable to reach notification server; operating in Preview Mode.',
    };
  }
}

export async function dispatchOrderConfirmationEmailApi(
  order: Order,
  storeContent?: WebsiteContent,
  triggerSource: EmailTriggerSource = 'auto-confirm',
  idempotencyKey?: string
): Promise<SendOrderEmailResult> {
  const effectiveKey =
    idempotencyKey ||
    (triggerSource === 'auto-confirm'
      ? `order-confirmed/${order.id}`
      : `${triggerSource}/${order.id}/${Date.now()}`);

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
        idempotencyKey: effectiveKey,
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

export async function sendTestConfirmationEmailApi(
  recipientEmail: string,
  recipientName?: string,
  storeContent?: WebsiteContent
): Promise<SendOrderEmailResult> {
  try {
    const res = await fetch('/api/notifications/test', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        recipientEmail,
        recipientName,
        storeContent,
      }),
    });

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      const sampleOrder: Order = {
        id: `TEST-${Date.now().toString().slice(-5)}`,
        customerName: recipientName || 'Atelier Admin Test',
        customerEmail: recipientEmail,
        customerPhone: storeContent?.contactPhone || '+1 (555) 234-8910',
        deliveryType: 'pickup',
        orderStatus: 'confirmed',
        createdAt: new Date().toISOString(),
        totalAmount: 4.75,
        items: [],
      };
      return {
        success: true,
        log: buildLocalPreviewLog(sampleOrder, storeContent, 'test-dispatch'),
      };
    }

    const data = await res.json();
    if (data?.log) {
      return {
        success: Boolean(data.success),
        log: data.log as EmailNotificationLog,
        error: data.error,
      };
    }

    return {
      success: false,
      error: data?.error || 'Failed to dispatch test confirmation email.',
      log: buildLocalPreviewLog(
        {
          id: `TEST-${Date.now().toString().slice(-5)}`,
          customerName: recipientName || 'Atelier Admin Test',
          customerEmail: recipientEmail,
          customerPhone: '',
          deliveryType: 'pickup',
          orderStatus: 'confirmed',
          createdAt: new Date().toISOString(),
          totalAmount: 4.75,
          items: [],
        },
        storeContent,
        'test-dispatch',
        data?.error || 'Failed to dispatch test confirmation email.'
      ),
    };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || 'Network error while dispatching test email.',
      log: buildLocalPreviewLog(
        {
          id: `TEST-${Date.now().toString().slice(-5)}`,
          customerName: recipientName || 'Atelier Admin Test',
          customerEmail: recipientEmail,
          customerPhone: '',
          deliveryType: 'pickup',
          orderStatus: 'confirmed',
          createdAt: new Date().toISOString(),
          totalAmount: 4.75,
          items: [],
        },
        storeContent,
        'test-dispatch',
        err?.message || 'Network error while dispatching test email.'
      ),
    };
  }
}

export async function fetchServerHealthApi(
  contactEmail?: string
): Promise<ServerHealthReport> {
  try {
    const query = contactEmail
      ? `?contactEmail=${encodeURIComponent(contactEmail)}`
      : '';
    const res = await fetch(`/api/health/resend${query}`);
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) {
      return {
        serverOk: false,
        checkedAt: new Date().toISOString(),
        environment: 'unknown',
        keyPresent: false,
        keyFormatValid: false,
        keyValidity: 'unreachable',
        provider: 'preview',
        fromAddress: `Aroma House Roasters <${contactEmail || 'concierge@aromahouse.com'}>`,
        usingCustomFrom: false,
        detailMessage: 'Server health endpoint did not return a valid JSON response.',
      };
    }

    const data = await res.json();
    return {
      serverOk: Boolean(data.serverOk),
      checkedAt: data.checkedAt || new Date().toISOString(),
      environment: data.environment || 'development',
      keyPresent: Boolean(data.keyPresent),
      keyFormatValid: Boolean(data.keyFormatValid),
      keyValidity: data.keyValidity || 'missing',
      provider: data.provider || 'preview',
      fromAddress:
        data.fromAddress ||
        `Aroma House Roasters <${contactEmail || 'concierge@aromahouse.com'}>`,
      usingCustomFrom: Boolean(data.usingCustomFrom),
      verifiedDomainsCount:
        typeof data.verifiedDomainsCount === 'number' ? data.verifiedDomainsCount : undefined,
      detailMessage: data.detailMessage || 'Read-only health check completed.',
    };
  } catch {
    return {
      serverOk: false,
      checkedAt: new Date().toISOString(),
      environment: 'offline',
      keyPresent: false,
      keyFormatValid: false,
      keyValidity: 'unreachable',
      provider: 'preview',
      fromAddress: `Aroma House Roasters <${contactEmail || 'concierge@aromahouse.com'}>`,
      usingCustomFrom: false,
      detailMessage: 'Express backend server could not be reached.',
    };
  }
}

export async function sendHelloWorldEmailApi(
  recipientEmail: string,
  adminName?: string,
  storeContent?: WebsiteContent
): Promise<SendOrderEmailResult> {
  const helloOrder: Order = {
    id: `HELLO-${Date.now().toString().slice(-5)}`,
    customerName: adminName || 'Administrator',
    customerEmail: recipientEmail,
    customerPhone: '',
    deliveryType: 'pickup',
    orderStatus: 'confirmed',
    createdAt: new Date().toISOString(),
    totalAmount: 0,
    items: [],
  };

  try {
    const res = await fetch('/api/notifications/hello-world', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        recipientEmail,
        adminName,
        storeContent,
      }),
    });

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return {
        success: true,
        log: {
          ...buildLocalPreviewLog(helloOrder, storeContent, 'test-dispatch'),
          subject: 'Hello World — Aroma House Resend Server Health Test',
          htmlBody: '<p><strong>Hello World!</strong> Preview capture.</p>',
          textBody: `Hello World!\nRecipient: ${recipientEmail}`,
        },
      };
    }

    const data = await res.json();
    if (data?.log) {
      return {
        success: Boolean(data.success),
        log: data.log as EmailNotificationLog,
        error: data.error,
      };
    }

    return {
      success: false,
      error: data?.error || 'Could not dispatch Hello World test email.',
      log: buildLocalPreviewLog(
        helloOrder,
        storeContent,
        'test-dispatch',
        data?.error || 'Could not dispatch Hello World test email.'
      ),
    };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || 'Network error while sending Hello World test email.',
      log: buildLocalPreviewLog(
        helloOrder,
        storeContent,
        'test-dispatch',
        err?.message || 'Network error while sending Hello World test email.'
      ),
    };
  }
}
