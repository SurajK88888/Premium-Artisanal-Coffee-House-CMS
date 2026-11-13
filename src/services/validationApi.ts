import { getSupabaseConfig } from './supabase';
import {
  validateRegisterPayload,
  validateLoginPayload,
  validateProfilePayload,
  validateOrderPayload,
} from '../utils/validation';

export interface BackendValidationResponse<T = Record<string, any>> {
  success: boolean;
  status?: number;
  error?: string;
  fieldErrors?: Record<string, string>;
  sanitized?: T;
  dbChecked?: boolean;
}

async function postValidation<T = Record<string, any>>(
  endpoint: string,
  payload: Record<string, any>,
  localFallback: () => BackendValidationResponse<T>
): Promise<BackendValidationResponse<T>> {
  const sbConfig = getSupabaseConfig();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (sbConfig.url && sbConfig.anonKey) {
    headers['x-supabase-url'] = sbConfig.url;
    headers['x-supabase-key'] = sbConfig.anonKey;
  }

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return localFallback();
    }

    const data = await res.json();
    return {
      success: Boolean(data.success),
      status: res.status,
      error: data.error,
      fieldErrors: data.fieldErrors || undefined,
      sanitized: data.sanitized,
      dbChecked: data.dbChecked,
    };
  } catch {
    return localFallback();
  }
}

export async function validateRegistrationOnServer(payload: {
  name: string;
  email: string;
  password: string;
  phone?: string;
  deliveryAddress?: string;
}) {
  return postValidation('/api/auth/register', payload, () => {
    const local = validateRegisterPayload(payload);
    return {
      success: local.valid,
      error: Object.values(local.errors)[0],
      fieldErrors: local.valid ? undefined : local.errors,
      sanitized: local.sanitized,
    };
  });
}

export async function validateLoginOnServer(payload: { email: string; password: string }) {
  return postValidation('/api/auth/login', payload, () => {
    const local = validateLoginPayload(payload);
    return {
      success: local.valid,
      error: Object.values(local.errors)[0],
      fieldErrors: local.valid ? undefined : local.errors,
      sanitized: local.sanitized,
    };
  });
}

export async function validateAdminLoginOnServer(payload: { email: string; password: string }) {
  return postValidation('/api/auth/admin-login', payload, () => {
    const local = validateLoginPayload(payload);
    return {
      success: local.valid,
      error: Object.values(local.errors)[0],
      fieldErrors: local.valid ? undefined : local.errors,
      sanitized: local.sanitized,
    };
  });
}

export async function validateProfileOnServer(payload: {
  name: string;
  phone?: string;
  deliveryAddress?: string;
  preferredRoast?: string;
  preferredMethod?: string;
}) {
  return postValidation('/api/customers/profile', payload, () => {
    const local = validateProfilePayload(payload);
    return {
      success: local.valid,
      error: Object.values(local.errors)[0],
      fieldErrors: local.valid ? undefined : local.errors,
      sanitized: local.sanitized,
    };
  });
}

export async function validateOrderOnServer(payload: {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryType: 'pickup' | 'delivery';
  deliveryAddress?: string;
  specialNotes?: string;
  isGuest: boolean;
  items: any[];
}) {
  return postValidation('/api/orders/validate', payload, () => {
    const local = validateOrderPayload(payload);
    return {
      success: local.valid,
      error: Object.values(local.errors)[0],
      fieldErrors: local.valid ? undefined : local.errors,
      sanitized: local.sanitized,
    };
  });
}
