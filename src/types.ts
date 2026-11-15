export type ProductCategory = 
  | 'hot-coffee'
  | 'cold-coffee'
  | 'signature'
  | 'tea'
  | 'bakery';

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: ProductCategory | string;
  price: number;
  imageUrl: string;
  roastLevel?: 'Light' | 'Medium' | 'Medium-Dark' | 'Dark';
  origin?: string;
  tastingNotes?: string[];
  ingredients?: string[];
  isFeatured?: boolean;
  isAvailable: boolean;
  displayOrder: number;
  calories?: number;
  badge?: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  displayOrder: number;
  isActive: boolean;
}

export interface CartItem {
  product: Product;
  quantity: number;
  size?: 'Regular (8oz)' | 'Grande (12oz)' | 'Atelier (16oz)';
  temperature?: 'Hot' | 'Iced';
  specialNotes?: string;
}

export type OrderStatus = 'pending' | 'confirmed' | 'preparing' | 'completed' | 'cancelled';

export interface Order {
  id: string;
  customerId?: string;
  customerRole?: 'Guest' | 'Member';
  isGuest?: boolean;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryType: 'pickup' | 'delivery';
  deliveryAddress?: string;
  items: CartItem[];
  totalAmount: number;
  taxRatePercent?: number;
  taxAmount?: number;
  orderStatus: OrderStatus;
  specialNotes?: string;
  createdAt: string;
}

export interface Testimonial {
  id: string;
  customerName: string;
  role: string;
  review: string;
  rating: number;
  imageUrl?: string;
  isActive: boolean;
  displayOrder: number;
}

export interface FeatureCard {
  id: string;
  title: string;
  description: string;
  iconName: string;
}

export interface WebsiteContent {
  heroHeading: string;
  heroSubheading: string;
  heroBadge: string;
  heroCtaPrimary: string;
  heroCtaSecondary: string;
  aboutHeading: string;
  aboutSubheading: string;
  aboutStory: string;
  aboutQuote: string;
  contactEmail: string;
  contactPhone: string;
  address: string;
  openingHoursWeekdays: string;
  openingHoursWeekends: string;
  instagramUrl: string;
  twitterUrl: string;
  taxRatePercent: number;
}

export type AccountRole = 'Admin' | 'Member' | 'Guest';

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'barista';
  user_row?: string;
  token: string;
}

export interface AdminAccount {
  id: string;
  email: string;
  name: string;
  password: string;
  role: 'admin' | 'barista';
  user_row?: string;
  createdAt: string;
}

export interface CustomerUser {
  id: string;
  email: string;
  name: string;
  role?: 'customer';
  user_row?: string;
  phone?: string;
  deliveryAddress?: string;
  preferredRoast?: string;
  preferredMethod?: string;
  loyaltyPoints: number;
  memberTier: 'Atelier Member' | 'Coffee Connoisseur' | 'Master Patron';
  createdAt: string;
}

export interface CustomerAccount {
  id: string;
  email: string;
  name: string;
  password: string;
  role?: 'customer';
  user_row?: string;
  phone?: string;
  deliveryAddress?: string;
  preferredRoast?: string;
  preferredMethod?: string;
  loyaltyPoints: number;
  memberTier: 'Atelier Member' | 'Coffee Connoisseur' | 'Master Patron';
  createdAt: string;
}

export type ConversionMergeSource =
  | 'post-registration-sync'
  | 'checkout-conversion'
  | 'guest-lookup'
  | 'admin-confirm'
  | 'member-login';

export interface GuestConversionLog {
  id: string;
  orderId: string;
  customerEmail: string;
  customerName: string;
  customerId: string;
  orderTotal: number;
  convertedAt: string;
  source: ConversionMergeSource;
}

export type EmailDeliveryStatus = 'sent' | 'preview' | 'failed';

export type EmailDeliveryMode = 'resend' | 'smtp' | 'preview';

export type EmailTriggerSource = 'auto-confirm' | 'manual-resend' | 'test-dispatch';

export interface EmailServiceStatus {
  provider: EmailDeliveryMode;
  resendConfigured: boolean;
  smtpConfigured: boolean;
  fromAddress: string;
  usingCustomFrom: boolean;
  warning?: string;
}

export type ResendKeyValidity =
  | 'valid_full'
  | 'valid_sending'
  | 'invalid'
  | 'malformed'
  | 'missing'
  | 'unreachable';

export interface ServerHealthReport {
  serverOk: boolean;
  checkedAt: string;
  environment: string;
  keyPresent: boolean;
  keyFormatValid: boolean;
  keyValidity: ResendKeyValidity;
  provider: EmailDeliveryMode;
  fromAddress: string;
  usingCustomFrom: boolean;
  verifiedDomainsCount?: number;
  detailMessage: string;
}

export interface EmailNotificationLog {
  id: string;
  orderId: string;
  recipientEmail: string;
  recipientName: string;
  subject: string;
  deliveryMode: EmailDeliveryMode;
  status: EmailDeliveryStatus;
  triggerSource: EmailTriggerSource;
  providerMessageId?: string;
  errorMessage?: string;
  subtotal: number;
  taxRatePercent?: number;
  taxAmount: number;
  grandTotal: number;
  itemCount: number;
  htmlBody: string;
  textBody: string;
  sentAt: string;
}




