import {
  Product,
  Category,
  Order,
  WebsiteContent,
  Testimonial,
  AdminUser,
  AdminAccount,
  CustomerUser,
  CustomerAccount,
  GuestConversionLog,
  ConversionMergeSource,
  EmailNotificationLog,
} from '../types';
import { DEFAULT_TAX_RATE_PERCENT, normalizeTaxRatePercent } from '../utils/tax';

const STORAGE_KEYS = {
  PRODUCTS: 'aroma_products_v1',
  CATEGORIES: 'aroma_categories_v1',
  ORDERS: 'aroma_orders_v1',
  CONTENT: 'aroma_content_v1',
  TESTIMONIALS: 'aroma_testimonials_v1',
  ADMIN_SESSION: 'aroma_admin_session_v1',
  ADMIN_ACCOUNTS: 'aroma_admin_accounts_v1',
  CUSTOMER_SESSION: 'aroma_customer_session_v1',
  CUSTOMER_ACCOUNTS: 'aroma_customer_accounts_v1',
  CONVERSION_LOGS: 'aroma_conversion_logs_v1',
  EMAIL_LOGS: 'aroma_email_logs_v1',
};

// Initial artisanal products catalog
const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'prod-1',
    name: 'Single Origin Espresso',
    slug: 'single-origin-espresso',
    description: 'Double shot of our seasonal Guji Highlands Ethiopian roast. Notes of bergamot, dark honey, and blood orange with a velvety crema.',
    category: 'hot-coffee',
    price: 4.75,
    imageUrl: 'https://images.unsplash.com/photo-1510707577719-ae7c14805e3a?auto=format&fit=crop&w=800&q=80',
    roastLevel: 'Medium',
    origin: 'Guji, Ethiopia (2,100m)',
    tastingNotes: ['Bergamot', 'Wild Honey', 'Blood Orange'],
    ingredients: ['100% Arabica Heirloom Beans', 'Triple Filtered Artesian Water'],
    isFeatured: true,
    isAvailable: true,
    displayOrder: 1,
    calories: 5,
    badge: 'Atelier Signature',
  },
  {
    id: 'prod-2',
    name: 'Golden Caramel Latte',
    slug: 'golden-caramel-latte',
    description: 'Slow-simmered house vanilla caramel syrup, micro-textured Guernsey whole milk, and a double ristretto of dark Colombian roast.',
    category: 'signature',
    price: 6.50,
    imageUrl: 'https://images.unsplash.com/photo-1534778101976-62847782c213?auto=format&fit=crop&w=800&q=80',
    roastLevel: 'Medium-Dark',
    origin: 'Huila, Colombia',
    tastingNotes: ['Salted Toffee', 'Vanilla Bean', 'Pecan'],
    ingredients: ['Espresso', 'Micro-foamed Milk', 'House Vanilla Caramel', 'Himalayan Salt'],
    isFeatured: true,
    isAvailable: true,
    displayOrder: 2,
    calories: 240,
    badge: 'Crowd Favorite',
  },
  {
    id: 'prod-3',
    name: 'Silk Velvet Cappuccino',
    slug: 'silk-velvet-cappuccino',
    description: 'Traditional 1:1:1 proportion with dense wet foam, single-origin espresso, and a light dusting of 70% Valrhona cocoa.',
    category: 'hot-coffee',
    price: 5.25,
    imageUrl: 'https://images.unsplash.com/photo-1572442388796-11668a67e53d?auto=format&fit=crop&w=800&q=80',
    roastLevel: 'Medium',
    origin: 'Antioquia, Colombia',
    tastingNotes: ['Dark Chocolate', 'Roasted Almond', 'Brown Sugar'],
    ingredients: ['Espresso', 'Silky Steamed Milk', '70% Valrhona Cocoa Dust'],
    isFeatured: true,
    isAvailable: true,
    displayOrder: 3,
    calories: 130,
  },
  {
    id: 'prod-4',
    name: 'Kyoto 18-Hour Cold Drip',
    slug: 'kyoto-cold-drip',
    description: 'Slow cold water extracted drop-by-drop through towering Japanese glass coils over 18 hours. Ultra-smooth with zero bitterness.',
    category: 'cold-coffee',
    price: 6.75,
    imageUrl: 'https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?auto=format&fit=crop&w=800&q=80',
    roastLevel: 'Light',
    origin: 'Nyeri, Kenya',
    tastingNotes: ['Blackcurrant', 'Jasmine', 'Cane Sugar'],
    ingredients: ['Kenya AA Single Origin', 'Glacier Ice Melt Water'],
    isFeatured: true,
    isAvailable: true,
    displayOrder: 4,
    calories: 10,
    badge: 'Limited Batch',
  },
  {
    id: 'prod-5',
    name: 'Smoked Mocha Noir',
    slug: 'smoked-mocha-noir',
    description: 'Single-origin espresso married with melted Ecuadorian dark chocolate, smoked Madagascar vanilla, and steamed oat milk.',
    category: 'signature',
    price: 6.95,
    imageUrl: 'https://images.unsplash.com/photo-1578314675249-a6910f80cc4e?auto=format&fit=crop&w=800&q=80',
    roastLevel: 'Dark',
    origin: 'Chiapas, Mexico',
    tastingNotes: ['Smoked Cocoa', 'Cinnamon Bark', 'Black Cherry'],
    ingredients: ['Double Espresso', 'Ecuadorian Chocolate', 'Smoked Vanilla', 'Organic Oat Milk'],
    isFeatured: true,
    isAvailable: true,
    displayOrder: 5,
    calories: 270,
  },
  {
    id: 'prod-6',
    name: 'Madagascar Vanilla Macchiato',
    slug: 'vanilla-macchiato',
    description: 'Velvety layered steamed milk marked with bold double ristretto and pure vanilla bean syrup from Madagascar.',
    category: 'signature',
    price: 6.25,
    imageUrl: 'https://images.unsplash.com/photo-1485808191679-5f86510681a2?auto=format&fit=crop&w=800&q=80',
    roastLevel: 'Medium',
    origin: 'Tarrazú, Costa Rica',
    tastingNotes: ['Vanilla Orchid', 'Caramelized Pear', 'Toasted Hazelnut'],
    ingredients: ['Ristretto Shots', 'Whole Milk', 'Bourbon Vanilla Bean Extract'],
    isFeatured: true,
    isAvailable: true,
    displayOrder: 6,
    calories: 195,
  },
  {
    id: 'prod-7',
    name: 'Nitro Cold Brew Float',
    slug: 'nitro-cold-brew-float',
    description: 'Nitrogen-infused cold brew cascading with a Guinness-like creamy head, topped with a scoop of Tahitian vanilla bean gelato.',
    category: 'cold-coffee',
    price: 7.50,
    imageUrl: 'https://images.unsplash.com/photo-1541167760496-1628856ab772?auto=format&fit=crop&w=800&q=80',
    roastLevel: 'Medium',
    origin: 'Sumatra & Brazil Blend',
    tastingNotes: ['Creamy Malt', 'Dark Cacao', 'Sweet Vanilla'],
    ingredients: ['Nitrogenated Cold Brew', 'Artisanal Vanilla Gelato'],
    isFeatured: false,
    isAvailable: true,
    displayOrder: 7,
    calories: 210,
    badge: 'Summer Special',
  },
  {
    id: 'prod-8',
    name: 'Spanish Cortado',
    slug: 'spanish-cortado',
    description: 'Equal parts robust espresso and lightly textured warm milk served in a classic Gibraltar faceted glass.',
    category: 'hot-coffee',
    price: 4.50,
    imageUrl: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=800&q=80',
    roastLevel: 'Medium-Dark',
    origin: 'Minas Gerais, Brazil',
    tastingNotes: ['Roasted Walnut', 'Molasses', 'Cream'],
    ingredients: ['Double Espresso', 'Steamed Milk (1:1 Ratio)'],
    isFeatured: false,
    isAvailable: true,
    displayOrder: 8,
    calories: 60,
  },
  {
    id: 'prod-9',
    name: 'Ceremonial Uji Matcha Latte',
    slug: 'ceremonial-uji-matcha-latte',
    description: 'First-harvest stone-ground Kyoto matcha whisked to order with organic oat milk and a touch of raw clover honey.',
    category: 'tea',
    price: 6.25,
    imageUrl: 'https://images.unsplash.com/photo-1536256263959-770b48d82b0a?auto=format&fit=crop&w=800&q=80',
    roastLevel: 'Light',
    origin: 'Uji, Kyoto, Japan',
    tastingNotes: ['Sweet Umami', 'Fresh Spring Grass', 'Creamy Finish'],
    ingredients: ['Ceremonial Grade Matcha', 'Organic Oat Milk', 'Raw Clover Honey'],
    isFeatured: false,
    isAvailable: true,
    displayOrder: 9,
    calories: 140,
  },
  {
    id: 'prod-10',
    name: 'French Butter Croissant',
    slug: 'french-butter-croissant',
    description: 'Hand-laminated with 84% butterfat Normandy butter. Flaky crisp exterior with an airy, honeycombed center.',
    category: 'bakery',
    price: 4.95,
    imageUrl: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=800&q=80',
    tastingNotes: ['Cultured Butter', 'Toasted Flakes', 'Subtle Salt'],
    ingredients: ['French Wheat Flour', 'Normandy Butter', 'Sea Salt', 'Yeast'],
    isFeatured: false,
    isAvailable: true,
    displayOrder: 10,
    calories: 280,
    badge: 'Baked Daily 6 AM',
  },
  {
    id: 'prod-11',
    name: 'Valrhona Pain au Chocolat',
    slug: 'valrhona-pain-au-chocolat',
    description: 'Flaky golden pastry enveloping two batons of semi-sweet 64% Valrhona dark chocolate.',
    category: 'bakery',
    price: 5.50,
    imageUrl: 'https://images.unsplash.com/photo-1608198093002-ad4e005484ec?auto=format&fit=crop&w=800&q=80',
    tastingNotes: ['Bittersweet Cocoa', 'Rich Butter', 'Crisp Pastry'],
    ingredients: ['Normandy Butter Dough', 'Valrhona 64% Dark Chocolate Batons'],
    isFeatured: false,
    isAvailable: true,
    displayOrder: 11,
    calories: 340,
  },
  {
    id: 'prod-12',
    name: 'Ethiopian Gesha Pour-Over',
    slug: 'ethiopian-gesha-pour-over',
    description: 'Ultra-rare micro-lot Gesha brewed via V60. Explosive aromatic complexity with jasmine blossoms, peach nectar, and lemongrass.',
    category: 'hot-coffee',
    price: 9.50,
    imageUrl: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=800&q=80',
    roastLevel: 'Light',
    origin: 'Bench Maji, Ethiopia (1,950m)',
    tastingNotes: ['White Jasmine', 'White Peach', 'Bergamot Zest'],
    ingredients: ['Single Variety Gesha Beans', 'Pure Mineral Spring Water'],
    isFeatured: true,
    isAvailable: true,
    displayOrder: 12,
    calories: 5,
    badge: 'Rare Micro-Lot',
  }
];

const INITIAL_CATEGORIES: Category[] = [
  { id: 'cat-all', name: 'All Offerings', slug: 'all', displayOrder: 0, isActive: true },
  { id: 'cat-1', name: 'Hot Coffee', slug: 'hot-coffee', description: 'Single-origin espresso and meticulous pour-overs', displayOrder: 1, isActive: true },
  { id: 'cat-2', name: 'Cold Coffee', slug: 'cold-coffee', description: 'Slow-dripped and nitrogen-charged elixirs', displayOrder: 2, isActive: true },
  { id: 'cat-3', name: 'Signature Drinks', slug: 'signature', description: 'Crafted culinary infusions and house syrups', displayOrder: 3, isActive: true },
  { id: 'cat-4', name: 'Tea & Refreshments', slug: 'tea', description: 'Ceremonial Japanese matcha and botanical infusions', displayOrder: 4, isActive: true },
  { id: 'cat-5', name: 'Artisanal Bakery', slug: 'bakery', description: 'Daily hand-laminated French pastries', displayOrder: 5, isActive: true },
];

const INITIAL_CONTENT: WebsiteContent = {
  heroHeading: 'A slow ritual, poured with intent.',
  heroSubheading: 'Discover the art of exceptional single-origin coffee, handcrafted with precision and served in an atmosphere of refined tranquility.',
  heroBadge: 'Specialty Coffee Atelier · Est. 2026',
  heroCtaPrimary: 'Explore Collection',
  heroCtaSecondary: 'Order for Pick-up',
  aboutHeading: 'MORE THAN JUST COFFEE.',
  aboutSubheading: 'We believe great coffee begins with exceptional beans, thoughtful craftsmanship, and an obsession with every single gram and degree.',
  aboutStory: 'Founded with a singular reverence for single-origin terroirs, Aroma House is an urban sanctuary. We partner directly with smallholder farmers across Ethiopia, Colombia, and Costa Rica, paying premiums well above fair-trade to preserve generational heritage. Every bean is small-batch roasted on our vintage Probat and pulled on custom Synesso machines calibrated daily to ambient barometric pressure.',
  aboutQuote: '“Coffee is not merely fuel—it is an intimate morning ceremony, a pause in the rush of life.”',
  contactEmail: 'atelier@aromahouse.coffee',
  contactPhone: '+1 (503) 847-9201',
  address: '742 Evergreen Atelier Way, Portland, OR 97201',
  openingHoursWeekdays: 'Mon — Fri: 6:30 AM — 8:00 PM',
  openingHoursWeekends: 'Sat — Sun: 7:30 AM — 9:00 PM',
  instagramUrl: 'https://instagram.com',
  twitterUrl: 'https://x.com',
  taxRatePercent: DEFAULT_TAX_RATE_PERCENT,
};

const INITIAL_TESTIMONIALS: Testimonial[] = [
  {
    id: 'test-1',
    customerName: 'Marcus Vance',
    role: 'Architect & Daily Regular',
    review: 'The Kyoto 18-Hour Cold Drip is a revelation. Clean, crystalline floral notes with zero harsh acidity. Aroma House has redefined my workday mornings.',
    rating: 5,
    imageUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
    isActive: true,
    displayOrder: 1,
  },
  {
    id: 'test-2',
    customerName: 'Elena Rostova',
    role: 'Editorial Food Writer',
    review: 'A rare café that genuinely treats coffee like high gastronomy. The Golden Caramel Latte avoids all saccharine cliches—it is balanced, nuanced, and sublime.',
    rating: 5,
    imageUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
    isActive: true,
    displayOrder: 2,
  },
  {
    id: 'test-3',
    customerName: 'Julian Thorne',
    role: 'Coffee Sommelier',
    review: 'Their single-origin Ethiopian Gesha pour-over rivals the best micro-lots in Tokyo. The extraction precision and hospitality are peerless.',
    rating: 5,
    imageUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80',
    isActive: true,
    displayOrder: 3,
  }
];

const INITIAL_ORDERS: Order[] = [
  {
    id: 'ORD-9842',
    customerName: 'Claire Beauchamp',
    customerEmail: 'claire.b@example.com',
    customerPhone: '+1 503-555-0142',
    deliveryType: 'pickup',
    items: [
      {
        product: INITIAL_PRODUCTS[1],
        quantity: 2,
        size: 'Grande (12oz)',
        temperature: 'Hot',
      },
      {
        product: INITIAL_PRODUCTS[9],
        quantity: 2,
      }
    ],
    totalAmount: 22.90,
    orderStatus: 'preparing',
    createdAt: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
    specialNotes: 'Oat milk for the caramel latte if possible, please.'
  },
  {
    id: 'ORD-9841',
    customerName: 'David K. Liu',
    customerEmail: 'd.liu@creativeworks.org',
    customerPhone: '+1 503-555-0199',
    deliveryType: 'delivery',
    deliveryAddress: '310 NW 10th Ave, Suite 402, Portland, OR',
    items: [
      {
        product: INITIAL_PRODUCTS[3],
        quantity: 1,
        size: 'Atelier (16oz)',
        temperature: 'Iced',
      },
      {
        product: INITIAL_PRODUCTS[10],
        quantity: 1,
      }
    ],
    totalAmount: 12.25,
    orderStatus: 'confirmed',
    createdAt: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
    specialNotes: 'Please ring bell 402 upon arrival.'
  },
  {
    id: 'ORD-9839',
    customerName: 'Amara Sterling',
    customerEmail: 'amara.sterling@outlook.com',
    customerPhone: '+1 503-555-0182',
    deliveryType: 'pickup',
    items: [
      {
        product: INITIAL_PRODUCTS[0],
        quantity: 1,
        size: 'Regular (8oz)',
        temperature: 'Hot',
      }
    ],
    totalAmount: 4.75,
    orderStatus: 'completed',
    createdAt: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
  }
];

// Helper to notify all app components that storage state changed
function emitChange() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('aroma_storage_update'));
  }
}

export async function hashPassword(email: string, password: string): Promise<string> {
  const normalized = `aroma-atelier:${email.trim().toLowerCase()}:${password.trim()}`;
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const encoder = new TextEncoder();
      const buffer = await crypto.subtle.digest('SHA-256', encoder.encode(normalized));
      const hex = Array.from(new Uint8Array(buffer))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      return `sha256:${hex}`;
    }
  } catch {
    // Fallback if Web Crypto is unavailable in an insecure context
  }
  return password.trim();
}

export async function verifyPassword(email: string, password: string, storedValue: string): Promise<boolean> {
  const cleanPass = password.trim();
  if (!storedValue) return false;
  if (storedValue.startsWith('sha256:')) {
    const computed = await hashPassword(email, cleanPass);
    return computed === storedValue;
  }
  return storedValue === cleanPass;
}

export const StorageService = {
  // PRODUCTS
  getProducts(): Product[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.PRODUCTS);
      if (!data) {
        localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(INITIAL_PRODUCTS));
        return INITIAL_PRODUCTS;
      }
      return JSON.parse(data);
    } catch {
      return INITIAL_PRODUCTS;
    }
  },

  saveProduct(product: Product): Product {
    const products = this.getProducts();
    const index = products.findIndex(p => p.id === product.id);
    if (index >= 0) {
      products[index] = product;
    } else {
      products.push(product);
    }
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
    emitChange();
    return product;
  },

  deleteProduct(productId: string): boolean {
    const products = this.getProducts().filter(p => p.id !== productId);
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
    emitChange();
    return true;
  },

  // CATEGORIES
  getCategories(): Category[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
      if (!data) {
        localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(INITIAL_CATEGORIES));
        return INITIAL_CATEGORIES;
      }
      return JSON.parse(data);
    } catch {
      return INITIAL_CATEGORIES;
    }
  },

  saveCategory(category: Category): Category {
    const categories = this.getCategories();
    const index = categories.findIndex(c => c.id === category.id);
    if (index >= 0) {
      categories[index] = category;
    } else {
      categories.push(category);
    }
    localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(categories));
    emitChange();
    return category;
  },

  deleteCategory(categoryId: string): boolean {
    const categories = this.getCategories().filter(c => c.id !== categoryId);
    localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(categories));
    emitChange();
    return true;
  },

  // ORDERS
  getOrders(): Order[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.ORDERS);
      if (!data) {
        localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(INITIAL_ORDERS));
        return INITIAL_ORDERS;
      }
      return JSON.parse(data);
    } catch {
      return INITIAL_ORDERS;
    }
  },

  createOrder(orderData: Omit<Order, 'id' | 'createdAt' | 'orderStatus'>): Order {
    const orders = this.getOrders();
    const accounts = this.getCustomerAccounts();
    const matchedAccount = accounts.find(
      (a) => a.email.trim().toLowerCase() === orderData.customerEmail.trim().toLowerCase()
    );
    const resolvedCustomerId = orderData.customerId || matchedAccount?.id;
    const isGuestOrder = orderData.isGuest !== undefined ? orderData.isGuest : !resolvedCustomerId;

    const newOrder: Order = {
      ...orderData,
      customerId: resolvedCustomerId,
      customerRole: orderData.customerRole || (isGuestOrder ? 'Guest' : 'Member'),
      isGuest: isGuestOrder,
      id: `ORD-${Math.floor(1000 + Math.random() * 9000)}`,
      orderStatus: 'pending',
      createdAt: new Date().toISOString(),
    };
    orders.unshift(newOrder);
    localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
    emitChange();
    return newOrder;
  },

  updateOrderStatus(orderId: string, status: Order['orderStatus']): Order | null {
    const orders = this.getOrders();
    const order = orders.find(o => o.id === orderId);
    if (order) {
      order.orderStatus = status;
      localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
      emitChange();
      return { ...order };
    }
    return null;
  },

  getConversionLogs(): GuestConversionLog[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.CONVERSION_LOGS);
      const parsed: GuestConversionLog[] = data ? JSON.parse(data) : [];
      return parsed.sort(
        (a, b) => new Date(b.convertedAt).getTime() - new Date(a.convertedAt).getTime()
      );
    } catch {
      return [];
    }
  },

  recordGuestConversions(
    entries: Array<Omit<GuestConversionLog, 'id' | 'convertedAt'> & { convertedAt?: string }>
  ): GuestConversionLog[] {
    if (!entries || entries.length === 0) return this.getConversionLogs();

    const existing = this.getConversionLogs();
    const seenKeys = new Set(existing.map((e) => `${e.orderId}:${e.customerId}`));
    const nowIso = new Date().toISOString();
    const added: GuestConversionLog[] = [];

    for (const entry of entries) {
      const dedupeKey = `${entry.orderId}:${entry.customerId}`;
      if (seenKeys.has(dedupeKey)) continue;
      seenKeys.add(dedupeKey);
      added.push({
        id: `conv-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        orderId: entry.orderId,
        customerEmail: entry.customerEmail.trim().toLowerCase(),
        customerName: entry.customerName,
        customerId: entry.customerId,
        orderTotal: Number(entry.orderTotal) || 0,
        convertedAt: entry.convertedAt || nowIso,
        source: entry.source,
      });
    }

    if (added.length > 0) {
      const updated = [...added, ...existing]
        .sort((a, b) => new Date(b.convertedAt).getTime() - new Date(a.convertedAt).getTime())
        .slice(0, 200);
      localStorage.setItem(STORAGE_KEYS.CONVERSION_LOGS, JSON.stringify(updated));
      emitChange();
      return updated;
    }

    return existing;
  },

  // ORDER CONFIRMATION EMAIL LOGS
  getEmailLogs(): EmailNotificationLog[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.EMAIL_LOGS);
      if (!data) return [];
      const parsed = JSON.parse(data);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  },

  addEmailLog(log: EmailNotificationLog): EmailNotificationLog[] {
    const existing = this.getEmailLogs();
    const updated = [log, ...existing]
      .sort((a, b) => new Date(b.sentAt).getTime() - new Date(a.sentAt).getTime())
      .slice(0, 200);
    localStorage.setItem(STORAGE_KEYS.EMAIL_LOGS, JSON.stringify(updated));
    emitChange();
    return updated;
  },

  clearEmailLogs(): void {
    localStorage.setItem(STORAGE_KEYS.EMAIL_LOGS, JSON.stringify([]));
    emitChange();
  },

  mergeEmailLogsFromRemote(remoteLogs: EmailNotificationLog[]): EmailNotificationLog[] {
    const localLogs = this.getEmailLogs();
    const mergedMap = new Map<string, EmailNotificationLog>();

    for (const log of localLogs) {
      mergedMap.set(log.id, log);
    }
    for (const remote of remoteLogs) {
      mergedMap.set(remote.id, remote);
    }

    const merged = Array.from(mergedMap.values())
      .sort((a, b) => new Date(b.sentAt).getTime() - new Date(a.sentAt).getTime())
      .slice(0, 200);

    const prevJson = JSON.stringify(localLogs);
    const nextJson = JSON.stringify(merged);
    if (prevJson !== nextJson) {
      localStorage.setItem(STORAGE_KEYS.EMAIL_LOGS, nextJson);
      emitChange();
    }
    return merged;
  },

  linkGuestOrdersToMember(
    email: string,
    customerId: string,
    remoteOrders: Order[] = [],
    options?: { source?: ConversionMergeSource; skipLog?: boolean }
  ): Order[] {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !customerId) return [];

    const existingOrders = this.getOrders();
    const ordersById = new Map<string, Order>(existingOrders.map((o) => [o.id, o]));
    let changed = false;

    // Include any historical remote orders matching this email that aren't cached locally yet
    for (const remoteOrd of remoteOrders) {
      if (remoteOrd.customerEmail.trim().toLowerCase() === cleanEmail && !ordersById.has(remoteOrd.id)) {
        ordersById.set(remoteOrd.id, remoteOrd);
        changed = true;
      }
    }

    const linkedOrders: Order[] = [];
    const newlyConvertedOrders: Order[] = [];
    const updatedOrders = Array.from(ordersById.values()).map((order) => {
      if (order.customerEmail.trim().toLowerCase() === cleanEmail) {
        const wasGuestOrUnlinked =
          order.customerId !== customerId ||
          order.customerRole !== 'Member' ||
          order.isGuest !== false;

        const nextOrder: Order = {
          ...order,
          customerId,
          customerRole: 'Member',
          isGuest: false,
        };
        if (wasGuestOrUnlinked) {
          changed = true;
          newlyConvertedOrders.push(nextOrder);
        }
        linkedOrders.push(nextOrder);
        return nextOrder;
      }
      return order;
    });

    updatedOrders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    if (changed) {
      localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(updatedOrders));
      emitChange();
    }

    if (!options?.skipLog && newlyConvertedOrders.length > 0) {
      const mergeSource: ConversionMergeSource = options?.source || 'post-registration-sync';
      this.recordGuestConversions(
        newlyConvertedOrders.map((ord) => ({
          orderId: ord.id,
          customerEmail: ord.customerEmail,
          customerName: ord.customerName,
          customerId,
          orderTotal: ord.totalAmount,
          source: mergeSource,
        }))
      );
    }

    return linkedOrders;
  },

  mergeOrdersFromRemote(remoteOrders: Order[], pendingOrderIds?: Set<string>): Order[] {
    const localOrders = this.getOrders();
    const localMap = new Map(localOrders.map((o) => [o.id, o]));
    const remoteMap = new Map(remoteOrders.map((o) => [o.id, o]));
    const customerAccounts = this.getCustomerAccounts();
    const customerByEmail = new Map(customerAccounts.map((c) => [c.email.trim().toLowerCase(), c]));

    // Start with remote orders, preserving in-flight local updates & Member linkage metadata
    const merged: Order[] = remoteOrders.map((remoteOrd) => {
      const localOrd = localMap.get(remoteOrd.id);
      if (localOrd && pendingOrderIds && pendingOrderIds.has(remoteOrd.id)) {
        return localOrd;
      }

      const matchedAccount = customerByEmail.get(remoteOrd.customerEmail.trim().toLowerCase());
      const customerId = remoteOrd.customerId || localOrd?.customerId || matchedAccount?.id;
      const isMember =
        remoteOrd.customerRole === 'Member' ||
        remoteOrd.isGuest === false ||
        localOrd?.customerRole === 'Member' ||
        localOrd?.isGuest === false ||
        Boolean(customerId);

      return {
        ...remoteOrd,
        customerId,
        customerRole: isMember ? 'Member' : 'Guest',
        isGuest: !isMember,
      };
    });

    // Keep any local orders not yet present in remote (e.g. initial or offline pending sync)
    for (const localOrd of localOrders) {
      if (!remoteMap.has(localOrd.id)) {
        merged.push(localOrd);
      }
    }

    merged.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const prevJson = JSON.stringify(localOrders);
    const nextJson = JSON.stringify(merged);
    if (prevJson !== nextJson) {
      localStorage.setItem(STORAGE_KEYS.ORDERS, nextJson);
      emitChange();
    }
    return merged;
  },

  // WEBSITE CONTENT CMS
  getWebsiteContent(): WebsiteContent {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.CONTENT);
      if (!data) {
        localStorage.setItem(STORAGE_KEYS.CONTENT, JSON.stringify(INITIAL_CONTENT));
        return INITIAL_CONTENT;
      }
      const parsed = JSON.parse(data);
      return {
        ...INITIAL_CONTENT,
        ...parsed,
        taxRatePercent: normalizeTaxRatePercent(
          parsed?.taxRatePercent,
          INITIAL_CONTENT.taxRatePercent
        ),
      };
    } catch {
      return INITIAL_CONTENT;
    }
  },

  saveWebsiteContent(content: WebsiteContent): WebsiteContent {
    const normalized: WebsiteContent = {
      ...content,
      taxRatePercent: normalizeTaxRatePercent(content.taxRatePercent, INITIAL_CONTENT.taxRatePercent),
    };
    localStorage.setItem(STORAGE_KEYS.CONTENT, JSON.stringify(normalized));
    emitChange();
    return normalized;
  },

  // TESTIMONIALS
  getTestimonials(): Testimonial[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.TESTIMONIALS);
      if (!data) {
        localStorage.setItem(STORAGE_KEYS.TESTIMONIALS, JSON.stringify(INITIAL_TESTIMONIALS));
        return INITIAL_TESTIMONIALS;
      }
      return JSON.parse(data);
    } catch {
      return INITIAL_TESTIMONIALS;
    }
  },

  // ADMIN ACCOUNTS MANAGEMENT
  getAdminAccounts(): AdminAccount[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.ADMIN_ACCOUNTS);
      if (!data) {
        const initial = [
          {
            id: 'admin-1',
            email: 'admin@aromahouse.com',
            name: 'Head Barista & Atelier Director',
            role: 'admin' as const,
            password: 'aroma2026',
            createdAt: new Date().toISOString(),
          },
          {
            id: 'admin-2',
            email: 'surajkur3252@gmail.com',
            name: 'Atelier Owner & Administrator',
            role: 'admin' as const,
            password: 'aroma2026',
            createdAt: new Date().toISOString(),
          },
        ];
        localStorage.setItem(STORAGE_KEYS.ADMIN_ACCOUNTS, JSON.stringify(initial));
        return initial;
      }
      return JSON.parse(data);
    } catch {
      return [
        {
          id: 'admin-1',
          email: 'admin@aromahouse.com',
          name: 'Head Barista & Atelier Director',
          role: 'admin' as const,
          password: 'aroma2026',
          createdAt: new Date().toISOString(),
        },
      ];
    }
  },

  addAdminAccount(account: Omit<AdminAccount, 'id' | 'createdAt'>): AdminAccount {
    const accounts = this.getAdminAccounts();
    const newAccount: AdminAccount = {
      ...account,
      id: `admin-${Date.now()}`,
      user_row: account.role || 'admin',
      createdAt: new Date().toISOString(),
    };
    accounts.push(newAccount);
    localStorage.setItem(STORAGE_KEYS.ADMIN_ACCOUNTS, JSON.stringify(accounts));
    emitChange();
    return newAccount;
  },


  deleteAdminAccount(id: string): boolean {
    const accounts = this.getAdminAccounts().filter((a) => a.id !== id);
    localStorage.setItem(STORAGE_KEYS.ADMIN_ACCOUNTS, JSON.stringify(accounts));
    emitChange();
    return true;
  },

  // ADMIN AUTHENTICATION
  getCurrentUser(): AdminUser | null {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.ADMIN_SESSION);
      if (!data) return null;
      return JSON.parse(data);
    } catch {
      return null;
    }
  },

  loginAdmin(email: string, pass: string): { success: boolean; user?: AdminUser; error?: string } {
    const cleanEmail = email.trim().toLowerCase();
    const cleanPass = pass.trim();

    // 1. Search in local authorized admin accounts
    const accounts = this.getAdminAccounts();
    const match = accounts.find((a) => a.email.toLowerCase() === cleanEmail);

    if (!match) {
      return {
        success: false,
        error: `Access Denied: "${email}" is not an authorized administrator. Only registered managers and baristas can enter the admin console.`,
      };
    }

    if (match.password !== cleanPass) {
      return {
        success: false,
        error: 'Incorrect password for this administrator account. Please check your credentials.',
      };
    }

    const user: AdminUser = {
      id: match.id,
      email: match.email,
      name: match.name,
      role: match.role,
      token: `jwt_sim_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
    };
    localStorage.setItem(STORAGE_KEYS.ADMIN_SESSION, JSON.stringify(user));
    emitChange();
    return { success: true, user };
  },

  logoutAdmin(): void {
    localStorage.removeItem(STORAGE_KEYS.ADMIN_SESSION);
    emitChange();
  },

  // CUSTOMER AUTHENTICATION & PORTAL
  getCustomerAccounts(): CustomerAccount[] {
    const raw = localStorage.getItem(STORAGE_KEYS.CUSTOMER_ACCOUNTS);
    if (!raw) {
      const initial: CustomerAccount[] = [
        {
          id: 'cust-1',
          name: 'Claire Beauchamp',
          email: 'claire.b@example.com',
          password: 'customer123',
          phone: '+1 (555) 234-5678',
          deliveryAddress: '742 Evergreen Terrace, Seattle, WA',
          preferredRoast: 'Medium',
          preferredMethod: 'Pour-Over',
          loyaltyPoints: 240,
          memberTier: 'Atelier Member',
          createdAt: new Date().toISOString(),
        },
      ];
      localStorage.setItem(STORAGE_KEYS.CUSTOMER_ACCOUNTS, JSON.stringify(initial));
      return initial;
    }
    try {
      return JSON.parse(raw);
    } catch {
      return [];
    }
  },

  getCustomerSession(): CustomerUser | null {
    const raw = localStorage.getItem(STORAGE_KEYS.CUSTOMER_SESSION);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },

  upsertCustomerAccount(account: CustomerAccount): CustomerUser {
    const accounts = this.getCustomerAccounts();
    const idx = accounts.findIndex((a) => a.email.toLowerCase() === account.email.toLowerCase());
    if (idx > -1) {
      accounts[idx] = { ...accounts[idx], ...account };
    } else {
      accounts.push(account);
    }
    localStorage.setItem(STORAGE_KEYS.CUSTOMER_ACCOUNTS, JSON.stringify(accounts));
    emitChange();
    return {
      id: account.id,
      email: account.email,
      name: account.name,
      role: account.role || 'customer',
      user_row: account.user_row || 'customer',
      phone: account.phone,
      deliveryAddress: account.deliveryAddress,
      preferredRoast: account.preferredRoast,
      preferredMethod: account.preferredMethod,
      loyaltyPoints: account.loyaltyPoints || 100,
      memberTier: account.memberTier || 'Atelier Member',
      createdAt: account.createdAt,
    };
  },


  setCustomerSession(account: CustomerAccount): CustomerUser {
    const user: CustomerUser = {
      id: account.id,
      email: account.email,
      name: account.name,
      role: 'customer',
      user_row: 'customer',
      phone: account.phone,
      deliveryAddress: account.deliveryAddress,
      preferredRoast: account.preferredRoast,
      preferredMethod: account.preferredMethod,
      loyaltyPoints: account.loyaltyPoints || 100,
      memberTier: account.memberTier || 'Atelier Member',
      createdAt: account.createdAt,
    };

    localStorage.setItem(STORAGE_KEYS.CUSTOMER_SESSION, JSON.stringify(user));
    localStorage.setItem('aroma_customer_email_v1', user.email);
    localStorage.setItem('aroma_customer_name_v1', user.name);
    emitChange();
    return user;
  },

  loginCustomer(email: string, pass: string): { success: boolean; user?: CustomerUser; error?: string } {
    const cleanEmail = email.trim().toLowerCase();
    const cleanPass = pass.trim();

    if (!cleanEmail || !cleanPass) {
      return { success: false, error: 'Please enter both your email address and password.' };
    }

    const accounts = this.getCustomerAccounts();
    const match = accounts.find((a) => a.email.toLowerCase() === cleanEmail);

    if (!match) {
      return {
        success: false,
        error: `No customer account found with "${email}". Please verify your email or create a new account.`,
      };
    }

    if (match.password !== cleanPass) {
      return {
        success: false,
        error: 'Incorrect password for this customer account. Please try again.',
      };
    }

    const user = this.setCustomerSession(match);
    return { success: true, user };
  },

  registerCustomer(data: {
    name: string;
    email: string;
    password: string;
    passwordHash?: string;
    phone?: string;
    deliveryAddress?: string;
  }): { success: boolean; user?: CustomerUser; passwordHash?: string; error?: string } {
    const cleanEmail = data.email.trim().toLowerCase();
    const cleanPass = data.password.trim();
    const cleanName = data.name.trim();

    if (!cleanName || !cleanEmail || !cleanPass) {
      return { success: false, error: 'Please fill in your name, email, and choose a password.' };
    }

    if (cleanPass.length < 6) {
      return { success: false, error: 'Password must be at least 6 characters long.' };
    }

    const accounts = this.getCustomerAccounts();
    if (accounts.some((a) => a.email.toLowerCase() === cleanEmail)) {
      return {
        success: false,
        error: `An account for "${data.email}" already exists. Please sign in instead.`,
      };
    }

    const storedPassword = data.passwordHash || cleanPass;

    const newAccount: CustomerAccount = {
      id: `cust-${Date.now()}`,
      name: cleanName,
      email: cleanEmail,
      password: storedPassword,
      role: 'customer',
      user_row: 'customer',
      phone: data.phone?.trim() || '',
      deliveryAddress: data.deliveryAddress?.trim() || '',
      preferredRoast: 'Medium',
      preferredMethod: 'Pour-Over',
      loyaltyPoints: 100,
      memberTier: 'Atelier Member',
      createdAt: new Date().toISOString(),
    };

    accounts.push(newAccount);
    localStorage.setItem(STORAGE_KEYS.CUSTOMER_ACCOUNTS, JSON.stringify(accounts));

    const user = this.setCustomerSession(newAccount);
    return { success: true, user, passwordHash: storedPassword };
  },

  updateCustomerProfile(id: string, updates: Partial<CustomerUser>): CustomerUser | null {
    const accounts = this.getCustomerAccounts();
    const idx = accounts.findIndex((a) => a.id === id);
    if (idx === -1) return null;

    accounts[idx] = { ...accounts[idx], ...updates };
    localStorage.setItem(STORAGE_KEYS.CUSTOMER_ACCOUNTS, JSON.stringify(accounts));

    const session = this.getCustomerSession();
    if (session && session.id === id) {
      const updatedUser: CustomerUser = { ...session, ...updates };
      localStorage.setItem(STORAGE_KEYS.CUSTOMER_SESSION, JSON.stringify(updatedUser));
      if (updatedUser.email) localStorage.setItem('aroma_customer_email_v1', updatedUser.email);
      if (updatedUser.name) localStorage.setItem('aroma_customer_name_v1', updatedUser.name);
      emitChange();
      return updatedUser;
    }
    emitChange();
    return null;
  },

  logoutCustomer(): void {
    localStorage.removeItem(STORAGE_KEYS.CUSTOMER_SESSION);
    emitChange();
  },

  // BACKUP & RESTORE
  exportDatabaseBackup(): string {
    const backup = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      products: this.getProducts(),
      categories: this.getCategories(),
      orders: this.getOrders(),
      content: this.getWebsiteContent(),
      testimonials: this.getTestimonials(),
    };
    return JSON.stringify(backup, null, 2);
  },

  importDatabaseBackup(jsonString: string): boolean {
    try {
      const parsed = JSON.parse(jsonString);
      if (parsed.products) localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(parsed.products));
      if (parsed.categories) localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(parsed.categories));
      if (parsed.orders) localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(parsed.orders));
      if (parsed.content) localStorage.setItem(STORAGE_KEYS.CONTENT, JSON.stringify(parsed.content));
      if (parsed.testimonials) localStorage.setItem(STORAGE_KEYS.TESTIMONIALS, JSON.stringify(parsed.testimonials));
      emitChange();
      return true;
    } catch (e) {
      console.error('Import failed', e);
      return false;
    }
  },

  resetToDefaults(): void {
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(INITIAL_PRODUCTS));
    localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(INITIAL_CATEGORIES));
    localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(INITIAL_ORDERS));
    localStorage.setItem(STORAGE_KEYS.CONTENT, JSON.stringify(INITIAL_CONTENT));
    localStorage.setItem(STORAGE_KEYS.TESTIMONIALS, JSON.stringify(INITIAL_TESTIMONIALS));
    emitChange();
  }
};
