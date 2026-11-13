export interface ValidationResult<T extends Record<string, any> = Record<string, string>> {
  valid: boolean;
  errors: Record<string, string>;
  sanitized: T;
}

export function sanitizeText(value: unknown): string {
  if (typeof value !== 'string') return '';
  // Remove null bytes and control characters, trim outer whitespace
  return value.replace(/[\u0000-\u001F\u007F]/g, '').trim();
}

export function normalizeEmail(value: unknown): string {
  return sanitizeText(value).toLowerCase();
}

export function validateName(value: unknown, required = true): string | null {
  const clean = sanitizeText(value).replace(/\s+/g, ' ');
  if (!clean) {
    return required ? 'Full name is required.' : null;
  }
  if (clean.length < 2) {
    return 'Name must be at least 2 characters.';
  }
  if (clean.length > 80) {
    return 'Name must be 80 characters or fewer.';
  }
  if (/[<>]/.test(clean)) {
    return 'Name contains invalid characters.';
  }
  if (!/^[\p{L}\s'.-]+$/u.test(clean)) {
    return 'Name may only contain letters, spaces, apostrophes, periods, and hyphens.';
  }
  const letterCount = (clean.match(/\p{L}/gu) || []).length;
  if (letterCount < 2) {
    return 'Please enter at least 2 alphabetic characters.';
  }
  return null;
}

export function validateEmail(value: unknown, required = true): string | null {
  const clean = normalizeEmail(value);
  if (!clean) {
    return required ? 'Email address is required.' : null;
  }
  if (clean.length > 254) {
    return 'Email address must be 254 characters or fewer.';
  }
  if (/\s/.test(clean) || clean.includes('..')) {
    return 'Please enter a valid email address (e.g. name@example.com).';
  }
  const emailRegex =
    /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
  if (!emailRegex.test(clean)) {
    return 'Please enter a valid email address (e.g. name@example.com).';
  }
  return null;
}

export function validatePhone(value: unknown, required = true): string | null {
  const clean = sanitizeText(value);
  if (!clean) {
    return required ? 'Phone number is required.' : null;
  }
  if (!/^[+\d\s().-]+$/.test(clean)) {
    return 'Phone number may only contain digits, spaces, +, -, and ( ).';
  }
  const digits = clean.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) {
    return 'Phone number must contain between 7 and 15 digits.';
  }
  if (/^(\d)\1+$/.test(digits)) {
    return 'Please enter a valid phone number.';
  }
  return null;
}

export function validatePassword(
  value: unknown,
  options: { required?: boolean; isLogin?: boolean } = {}
): string | null {
  const { required = true, isLogin = false } = options;
  const raw = typeof value === 'string' ? value.replace(/[\u0000-\u001F\u007F]/g, '') : '';
  const trimmed = raw.trim();

  if (!trimmed) {
    return required ? 'Password is required.' : null;
  }
  if (trimmed.length > 128) {
    return 'Password must be 128 characters or fewer.';
  }
  if (!isLogin) {
    if (raw !== trimmed) {
      return 'Password cannot start or end with spaces.';
    }
    if (trimmed.length < 6) {
      return 'Password must be at least 6 characters long.';
    }
  }
  return null;
}

export function validateDeliveryAddress(value: unknown, required = true): string | null {
  const clean = sanitizeText(value).replace(/\s+/g, ' ');
  if (!clean) {
    return required ? 'Delivery address is required.' : null;
  }
  if (clean.length < 8) {
    return 'Please enter a complete address (at least 8 characters).';
  }
  if (clean.length > 200) {
    return 'Delivery address must be 200 characters or fewer.';
  }
  if (!/\p{L}/u.test(clean)) {
    return 'Please enter a valid street address.';
  }
  return null;
}

export function validateSpecialNotes(value: unknown): string | null {
  const clean = sanitizeText(value);
  if (clean.length > 300) {
    return 'Special notes must be 300 characters or fewer.';
  }
  return null;
}

export function validateRegisterPayload(input: {
  name?: unknown;
  email?: unknown;
  password?: unknown;
  phone?: unknown;
  deliveryAddress?: unknown;
}): ValidationResult<{
  name: string;
  email: string;
  password: string;
  phone: string;
  deliveryAddress: string;
}> {
  const errors: Record<string, string> = {};

  const nameErr = validateName(input.name, true);
  if (nameErr) errors.name = nameErr;

  const emailErr = validateEmail(input.email, true);
  if (emailErr) errors.email = emailErr;

  const passErr = validatePassword(input.password, { required: true, isLogin: false });
  if (passErr) errors.password = passErr;

  const phoneErr = validatePhone(input.phone, false);
  if (phoneErr) errors.phone = phoneErr;

  const addrErr = validateDeliveryAddress(input.deliveryAddress, false);
  if (addrErr) errors.deliveryAddress = addrErr;

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    sanitized: {
      name: sanitizeText(input.name).replace(/\s+/g, ' '),
      email: normalizeEmail(input.email),
      password: typeof input.password === 'string' ? input.password.trim() : '',
      phone: sanitizeText(input.phone),
      deliveryAddress: sanitizeText(input.deliveryAddress).replace(/\s+/g, ' '),
    },
  };
}

export function validateLoginPayload(input: {
  email?: unknown;
  password?: unknown;
}): ValidationResult<{
  email: string;
  password: string;
}> {
  const errors: Record<string, string> = {};

  const emailErr = validateEmail(input.email, true);
  if (emailErr) errors.email = emailErr;

  const passErr = validatePassword(input.password, { required: true, isLogin: true });
  if (passErr) errors.password = passErr;

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    sanitized: {
      email: normalizeEmail(input.email),
      password: typeof input.password === 'string' ? input.password.trim() : '',
    },
  };
}

export function validateProfilePayload(input: {
  name?: unknown;
  phone?: unknown;
  deliveryAddress?: unknown;
  preferredRoast?: unknown;
  preferredMethod?: unknown;
}): ValidationResult<{
  name: string;
  phone: string;
  deliveryAddress: string;
  preferredRoast: string;
  preferredMethod: string;
}> {
  const errors: Record<string, string> = {};

  const nameErr = validateName(input.name, true);
  if (nameErr) errors.name = nameErr;

  const phoneErr = validatePhone(input.phone, false);
  if (phoneErr) errors.phone = phoneErr;

  const addrErr = validateDeliveryAddress(input.deliveryAddress, false);
  if (addrErr) errors.deliveryAddress = addrErr;

  const allowedRoasts = ['Light', 'Medium', 'Dark'];
  const allowedMethods = ['Pour-Over', 'Espresso', 'ColdDrip', 'Cortado'];
  const roast = sanitizeText(input.preferredRoast) || 'Medium';
  const method = sanitizeText(input.preferredMethod) || 'Pour-Over';

  if (!allowedRoasts.includes(roast)) {
    errors.preferredRoast = 'Please select a valid roast profile.';
  }
  if (!allowedMethods.includes(method)) {
    errors.preferredMethod = 'Please select a valid extraction method.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    sanitized: {
      name: sanitizeText(input.name).replace(/\s+/g, ' '),
      phone: sanitizeText(input.phone),
      deliveryAddress: sanitizeText(input.deliveryAddress).replace(/\s+/g, ' '),
      preferredRoast: allowedRoasts.includes(roast) ? roast : 'Medium',
      preferredMethod: allowedMethods.includes(method) ? method : 'Pour-Over',
    },
  };
}

export function validateOrderPayload(input: {
  customerName?: unknown;
  customerEmail?: unknown;
  customerPhone?: unknown;
  deliveryType?: unknown;
  deliveryAddress?: unknown;
  specialNotes?: unknown;
  isGuest?: unknown;
}): ValidationResult<{
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryType: 'pickup' | 'delivery';
  deliveryAddress: string;
  specialNotes: string;
}> {
  const errors: Record<string, string> = {};
  const isGuest = Boolean(input.isGuest);
  const rawDelivery = sanitizeText(input.deliveryType) === 'delivery' ? 'delivery' : 'pickup';

  if (isGuest && rawDelivery === 'delivery') {
    errors.deliveryType = 'Eco Delivery is only available for signed-in Member accounts.';
  }

  const nameErr = validateName(input.customerName, true);
  if (nameErr) errors.name = nameErr;

  const phoneErr = validatePhone(input.customerPhone, true);
  if (phoneErr) errors.phone = phoneErr;

  const emailErr = validateEmail(input.customerEmail, true);
  if (emailErr) errors.email = emailErr;

  const deliveryType: 'pickup' | 'delivery' = isGuest ? 'pickup' : rawDelivery;
  const addrErr = validateDeliveryAddress(input.deliveryAddress, deliveryType === 'delivery');
  if (addrErr) errors.address = addrErr;

  const notesErr = validateSpecialNotes(input.specialNotes);
  if (notesErr) errors.specialNotes = notesErr;

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    sanitized: {
      customerName: sanitizeText(input.customerName).replace(/\s+/g, ' '),
      customerEmail: normalizeEmail(input.customerEmail),
      customerPhone: sanitizeText(input.customerPhone),
      deliveryType,
      deliveryAddress: deliveryType === 'delivery' ? sanitizeText(input.deliveryAddress).replace(/\s+/g, ' ') : '',
      specialNotes: sanitizeText(input.specialNotes),
    },
  };
}
