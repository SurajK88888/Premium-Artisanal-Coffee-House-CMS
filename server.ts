import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  validateRegisterPayload,
  validateLoginPayload,
  validateProfilePayload,
  validateOrderPayload,
  normalizeEmail,
  validateEmail,
} from './src/utils/validation.ts';
import {
  getNotificationServiceStatus,
  checkResendServerHealth,
  dispatchOrderConfirmationNotification,
  dispatchHelloWorldAdminEmail,
} from './src/services/resendMailer.ts';
import type { EmailTriggerSource, Order, WebsiteContent } from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function resolveSupabaseClient(req: Request): SupabaseClient | null {
  const headerUrl = typeof req.headers['x-supabase-url'] === 'string' ? req.headers['x-supabase-url'].trim() : '';
  const headerKey = typeof req.headers['x-supabase-key'] === 'string' ? req.headers['x-supabase-key'].trim() : '';

  const envUrl = (process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '').trim();
  const envKey = (process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || '').trim();

  const url = envUrl || headerUrl;
  const anonKey = envKey || headerKey;

  if (!url || !anonKey) return null;
  if (!url.startsWith('https://') && !url.startsWith('http://')) return null;

  try {
    return createClient(url, anonKey);
  } catch {
    return null;
  }
}

async function isEmailRegisteredInDatabase(
  client: SupabaseClient | null,
  email: string
): Promise<{ registered: boolean; dbChecked: boolean; source?: string }> {
  if (!client) {
    return { registered: false, dbChecked: false };
  }

  const cleanEmail = normalizeEmail(email);

  try {
    const [customersRes, adminsRes, profilesRes] = await Promise.all([
      client.from('customers').select('id, email').ilike('email', cleanEmail).limit(5),
      client.from('admins').select('id, email').ilike('email', cleanEmail).limit(5),
      client.from('profiles').select('id, email').ilike('email', cleanEmail).limit(5),
    ]);

    const hasExactMatch = (rows: Array<{ email?: string }> | null | undefined) =>
      Array.isArray(rows) &&
      rows.some((row) => typeof row.email === 'string' && row.email.trim().toLowerCase() === cleanEmail);

    if (!customersRes.error && hasExactMatch(customersRes.data)) {
      return { registered: true, dbChecked: true, source: 'customers' };
    }
    if (!adminsRes.error && hasExactMatch(adminsRes.data)) {
      return { registered: true, dbChecked: true, source: 'admins' };
    }
    if (!profilesRes.error && hasExactMatch(profilesRes.data)) {
      return { registered: true, dbChecked: true, source: 'profiles' };
    }

    const dbChecked = !customersRes.error || !adminsRes.error || !profilesRes.error;
    return { registered: false, dbChecked };
  } catch (err) {
    console.warn('Server email uniqueness check warning:', err);
    return { registered: false, dbChecked: false };
  }
}

function firstErrorMessage(errors: Record<string, string>, fallback: string): string {
  const values = Object.values(errors);
  return values.length > 0 ? values[0] : fallback;
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;
  const isProduction = process.env.NODE_ENV === 'production';

  app.disable('x-powered-by');
  app.use(express.json({ limit: '256kb' }));

  // Catch malformed JSON payloads cleanly
  app.use((err: any, _req: Request, res: Response, next: NextFunction) => {
    if (err && err.type === 'entity.parse.failed') {
      res.status(400).json({
        success: false,
        error: 'Invalid JSON request payload.',
      });
      return;
    }
    next(err);
  });

  // Health check
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // 1. Customer Registration & Guest-to-Member Conversion Validation
  app.post('/api/auth/register', async (req: Request, res: Response) => {
    const result = validateRegisterPayload(req.body || {});
    if (!result.valid) {
      res.status(400).json({
        success: false,
        error: firstErrorMessage(result.errors, 'Please correct the highlighted fields.'),
        fieldErrors: result.errors,
      });
      return;
    }

    const supabase = resolveSupabaseClient(req);
    const uniqueness = await isEmailRegisteredInDatabase(supabase, result.sanitized.email);

    if (uniqueness.registered) {
      const duplicateMessage =
        uniqueness.source === 'admins'
          ? 'This email is already registered as an administrator account. Please sign in or use a different email.'
          : 'An account with this email is already registered. Please sign in instead.';

      res.status(409).json({
        success: false,
        error: duplicateMessage,
        fieldErrors: {
          email: duplicateMessage,
        },
        dbChecked: uniqueness.dbChecked,
      });
      return;
    }

    res.status(200).json({
      success: true,
      sanitized: result.sanitized,
      dbChecked: uniqueness.dbChecked,
    });
  });

  // 2. Customer Sign-In Validation
  app.post('/api/auth/login', async (req: Request, res: Response) => {
    const result = validateLoginPayload(req.body || {});
    if (!result.valid) {
      res.status(400).json({
        success: false,
        error: firstErrorMessage(result.errors, 'Please enter a valid email and password.'),
        fieldErrors: result.errors,
      });
      return;
    }

    res.status(200).json({
      success: true,
      sanitized: result.sanitized,
    });
  });

  // 3. Admin Sign-In Validation
  app.post('/api/auth/admin-login', async (req: Request, res: Response) => {
    const result = validateLoginPayload(req.body || {});
    if (!result.valid) {
      res.status(400).json({
        success: false,
        error: firstErrorMessage(result.errors, 'Please enter a valid administrator email and password.'),
        fieldErrors: result.errors,
      });
      return;
    }

    res.status(200).json({
      success: true,
      sanitized: result.sanitized,
    });
  });

  // 4. Customer Profile & Preferences Update Validation
  app.post('/api/customers/profile', async (req: Request, res: Response) => {
    const result = validateProfilePayload(req.body || {});
    if (!result.valid) {
      res.status(400).json({
        success: false,
        error: firstErrorMessage(result.errors, 'Please fix the invalid profile fields.'),
        fieldErrors: result.errors,
      });
      return;
    }

    res.status(200).json({
      success: true,
      sanitized: result.sanitized,
    });
  });

  // 5. Checkout Order Validation
  app.post('/api/orders/validate', async (req: Request, res: Response) => {
    const body = req.body || {};
    const result = validateOrderPayload(body);

    if (!Array.isArray(body.items) || body.items.length === 0) {
      res.status(400).json({
        success: false,
        error: 'Your shopping bag is empty. Please add at least one item before placing an order.',
        fieldErrors: result.errors,
      });
      return;
    }

    if (!result.valid) {
      res.status(400).json({
        success: false,
        error: firstErrorMessage(result.errors, 'Please fix the highlighted checkout fields.'),
        fieldErrors: result.errors,
      });
      return;
    }

    res.status(200).json({
      success: true,
      sanitized: result.sanitized,
    });
  });

  // 6. Read-Only Email Service Readiness Status & Live Resend Health Probe (Never exposes API secrets)
  app.get('/api/notifications/status', (req: Request, res: Response) => {
    const contactEmail =
      typeof req.query.contactEmail === 'string' ? req.query.contactEmail : undefined;
    const status = getNotificationServiceStatus(contactEmail);
    res.status(200).json({
      success: true,
      ...status,
    });
  });

  app.get('/api/health/resend', async (req: Request, res: Response) => {
    const contactEmail =
      typeof req.query.contactEmail === 'string' ? req.query.contactEmail : undefined;
    const report = await checkResendServerHealth(contactEmail);
    res.status(200).json({
      success: true,
      ...report,
    });
  });

  // 7. Automated Order Confirmation Email Notification Service (Resend SDK + Idempotency + Retries)
  app.post('/api/notifications/order-confirmed', async (req: Request, res: Response) => {
    const body = req.body || {};
    const order = body.order as Order | undefined;
    const storeContent = (body.storeContent || {}) as Partial<WebsiteContent>;
    const triggerSource: EmailTriggerSource =
      body.triggerSource === 'manual-resend'
        ? 'manual-resend'
        : body.triggerSource === 'test-dispatch'
        ? 'test-dispatch'
        : 'auto-confirm';
    const idempotencyKey =
      typeof body.idempotencyKey === 'string' ? body.idempotencyKey.trim() : undefined;

    if (!order || typeof order !== 'object' || !order.id) {
      res.status(400).json({
        success: false,
        status: 'failed',
        error: 'Valid order details are required to compose confirmation email.',
      });
      return;
    }

    const recipientEmail = normalizeEmail(order.customerEmail || '');
    const emailError = validateEmail(recipientEmail, true);
    if (emailError) {
      res.status(400).json({
        success: false,
        status: 'failed',
        error: emailError,
      });
      return;
    }

    const log = await dispatchOrderConfirmationNotification({
      order,
      recipientEmail,
      storeContent,
      triggerSource,
      idempotencyKey,
    });

    res.status(log.status === 'failed' ? 502 : 200).json({
      success: log.status !== 'failed',
      error: log.errorMessage,
      log,
    });
  });

  // 8. Admin Test Confirmation Email Dispatch Endpoint
  app.post('/api/notifications/test', async (req: Request, res: Response) => {
    const body = req.body || {};
    const recipientEmail = normalizeEmail(body.recipientEmail || '');
    const emailError = validateEmail(recipientEmail, true);
    if (emailError) {
      res.status(400).json({
        success: false,
        status: 'failed',
        error: emailError,
      });
      return;
    }

    const storeContent = (body.storeContent || {}) as Partial<WebsiteContent>;
    const testOrderId = `TEST-${Date.now().toString().slice(-5)}`;
    const sampleOrder: Order = {
      id: testOrderId,
      customerRole: 'Member',
      isGuest: false,
      customerName: typeof body.recipientName === 'string' && body.recipientName.trim()
        ? body.recipientName.trim()
        : 'Atelier Admin Test',
      customerEmail: recipientEmail,
      customerPhone: storeContent.contactPhone || '+1 (555) 234-8910',
      deliveryType: 'pickup',
      orderStatus: 'confirmed',
      specialNotes: 'Production Resend verification test order.',
      createdAt: new Date().toISOString(),
      totalAmount: 11.25,
      items: [
        {
          quantity: 1,
          size: 'Grande (12oz)',
          temperature: 'Hot',
          product: {
            id: 'test-prod-1',
            name: 'Single Origin Espresso',
            slug: 'single-origin-espresso',
            description: 'Test verification roast',
            category: 'hot-coffee',
            price: 4.75,
            imageUrl: '',
            isAvailable: true,
            displayOrder: 1,
          },
        },
        {
          quantity: 1,
          size: 'Atelier (16oz)',
          temperature: 'Iced',
          product: {
            id: 'test-prod-2',
            name: 'Ethiopian Honey Pour-Over',
            slug: 'ethiopian-honey-pour-over',
            description: 'Test verification roast',
            category: 'signature',
            price: 6.5,
            imageUrl: '',
            isAvailable: true,
            displayOrder: 2,
          },
        },
      ],
    };

    const log = await dispatchOrderConfirmationNotification({
      order: sampleOrder,
      recipientEmail,
      storeContent,
      triggerSource: 'test-dispatch',
      idempotencyKey: `test-dispatch/${testOrderId}`,
    });

    res.status(log.status === 'failed' ? 502 : 200).json({
      success: log.status !== 'failed',
      error: log.errorMessage,
      log,
    });
  });

  // 9. Admin Quick 'Hello World' Resend Verification Email Endpoint
  app.post('/api/notifications/hello-world', async (req: Request, res: Response) => {
    const body = req.body || {};
    const recipientEmail = normalizeEmail(body.recipientEmail || '');
    const emailError = validateEmail(recipientEmail, true);
    if (emailError) {
      res.status(400).json({
        success: false,
        status: 'failed',
        error: emailError,
      });
      return;
    }

    const adminName = typeof body.adminName === 'string' ? body.adminName.trim() : undefined;
    const storeContent = (body.storeContent || {}) as Partial<WebsiteContent>;

    const log = await dispatchHelloWorldAdminEmail({
      recipientEmail,
      adminName,
      storeContent,
    });

    res.status(log.status === 'failed' ? 502 : 200).json({
      success: log.status !== 'failed',
      error: log.errorMessage,
      log,
    });
  });

  // API 404 guard so unknown /api routes don't return HTML
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({
      success: false,
      error: 'API endpoint not found.',
    });
  });

  if (isProduction) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Aroma House server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
