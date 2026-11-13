import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Order, OrderStatus } from '../types';
import { StorageService } from './storage';

const STORAGE_KEY_SUPABASE_CONFIG = 'aroma_supabase_config_v1';

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

export function getSupabaseConfig(): SupabaseConfig {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_SUPABASE_CONFIG);
    if (saved) {
      return JSON.parse(saved);
    }
  } catch (e) {
    console.error('Failed to read Supabase config', e);
  }

  return {
    url: (import.meta as any).env?.VITE_SUPABASE_URL || '',
    anonKey: (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || '',
  };
}

export function saveSupabaseConfig(config: SupabaseConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY_SUPABASE_CONFIG, JSON.stringify(config));
    // Reset client cache
    cachedClient = null;
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('aroma_storage_update'));
    }
  } catch (e) {
    console.error('Failed to save Supabase config', e);
  }
}

let cachedClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (cachedClient) return cachedClient;

  const config = getSupabaseConfig();
  if (config.url && config.anonKey && config.url.startsWith('http')) {
    try {
      cachedClient = createClient(config.url, config.anonKey);
      return cachedClient;
    } catch (e) {
      console.warn('Failed to initialize Supabase client:', e);
      return null;
    }
  }
  return null;
}

export function isSupabaseConfigured(): boolean {
  const client = getSupabaseClient();
  return client !== null;
}

function mapSupabaseOrderRow(row: any): Order {
  return {
    id: row.id,
    customerName: row.customer_name,
    customerEmail: row.customer_email,
    customerPhone: row.customer_phone,
    deliveryType: row.delivery_type || 'pickup',
    deliveryAddress: row.delivery_address,
    totalAmount: parseFloat(row.total_amount) || 0,
    orderStatus: (row.order_status as OrderStatus) || 'pending',
    specialNotes: row.special_notes,
    createdAt: row.created_at,
    items: (row.order_items || []).map((item: any) => ({
      product: {
        id: item.product_id,
        name: item.product_name,
        slug: item.product_name?.toLowerCase().replace(/\s+/g, '-'),
        category: 'hot-coffee',
        price: parseFloat(item.unit_price) || 0,
        imageUrl:
          item.image_url ||
          'https://images.unsplash.com/photo-1510707577719-ae7c14805e3a?auto=format&fit=crop&w=800&q=80',
        description: '',
        isAvailable: true,
        displayOrder: 1,
      },
      quantity: item.quantity,
      size: item.size || 'Grande (12oz)',
      temperature: item.temperature || 'Hot',
      specialNotes: item.special_notes,
    })),
  };
}

/**
 * Fetches all orders from Supabase (used by Admin Console & global sync).
 */
export async function fetchOrdersFromSupabase(): Promise<{
  orders: Order[];
  isUsingSupabase: boolean;
  error?: string;
}> {
  const client = getSupabaseClient();
  if (!client) {
    return { orders: StorageService.getOrders(), isUsingSupabase: false };
  }

  try {
    const { data, error } = await client
      .from('orders')
      .select(`
        id,
        customer_name,
        customer_email,
        customer_phone,
        delivery_type,
        delivery_address,
        total_amount,
        order_status,
        special_notes,
        created_at,
        order_items (
          id,
          product_id,
          product_name,
          quantity,
          unit_price,
          size,
          temperature,
          special_notes,
          image_url
        )
      `)
      .order('created_at', { ascending: false });

    if (!error && data) {
      const mappedOrders = data.map(mapSupabaseOrderRow);
      const merged = StorageService.mergeOrdersFromRemote(mappedOrders);
      return { orders: merged, isUsingSupabase: true };
    }

    return {
      orders: StorageService.getOrders(),
      isUsingSupabase: false,
      error: error?.message,
    };
  } catch (e: any) {
    console.warn('Supabase orders fetch failed:', e?.message || e);
    return {
      orders: StorageService.getOrders(),
      isUsingSupabase: false,
      error: e?.message,
    };
  }
}

/**
 * Fetches past orders for the customer.
 * Queries Supabase `orders` and `order_items` tables if configured and merges any unsynced local orders;
 * gracefully falls back to local persistence engine if Supabase is offline or unconfigured.
 */
export async function fetchCustomerOrders(customerEmail?: string): Promise<{
  orders: Order[];
  isUsingSupabase: boolean;
  error?: string;
}> {
  const client = getSupabaseClient();
  const cleanEmail = customerEmail?.trim().toLowerCase();

  if (client) {
    try {
      let query = client
        .from('orders')
        .select(`
          id,
          customer_name,
          customer_email,
          customer_phone,
          delivery_type,
          delivery_address,
          total_amount,
          order_status,
          special_notes,
          created_at,
          order_items (
            id,
            product_id,
            product_name,
            quantity,
            unit_price,
            size,
            temperature,
            special_notes,
            image_url
          )
        `)
        .order('created_at', { ascending: false });

      if (cleanEmail) {
        query = query.ilike('customer_email', cleanEmail);
      }

      const { data, error } = await query;

      if (!error && data) {
        const mappedOrders: Order[] = data
          .map(mapSupabaseOrderRow)
          .filter((o) => !cleanEmail || o.customerEmail.trim().toLowerCase() === cleanEmail);

        // Keep localStorage reconciled with latest Supabase order statuses
        if (mappedOrders.length > 0) {
          StorageService.mergeOrdersFromRemote(mappedOrders);
        }

        // Also include any matching local orders not yet pushed to Supabase
        const remoteIds = new Set(mappedOrders.map((o) => o.id));
        const localMatching = StorageService.getOrders().filter(
          (o) =>
            !remoteIds.has(o.id) &&
            (!cleanEmail || o.customerEmail.trim().toLowerCase() === cleanEmail)
        );

        const combined = [...mappedOrders, ...localMatching].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );

        return { orders: combined, isUsingSupabase: true };
      }
    } catch (e: any) {
      console.warn('Supabase query failed, falling back to local storage:', e?.message || e);
    }
  }

  // Graceful LocalStorage fallback:
  const localOrders = StorageService.getOrders();
  const filtered = cleanEmail
    ? localOrders.filter((o) => o.customerEmail.trim().toLowerCase() === cleanEmail)
    : localOrders;

  return {
    orders: filtered,
    isUsingSupabase: false,
  };
}

/**
 * Push order to Supabase if connected (idempotent upsert)
 */
export async function syncOrderToSupabase(order: Order): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client) return false;

  try {
    const { error: orderError } = await client.from('orders').upsert(
      [
        {
          id: order.id,
          customer_name: order.customerName.trim(),
          customer_email: order.customerEmail.trim().toLowerCase(),
          customer_phone: order.customerPhone.trim(),
          delivery_type: order.deliveryType,
          delivery_address: order.deliveryAddress || null,
          total_amount: order.totalAmount,
          order_status: order.orderStatus,
          special_notes: order.specialNotes || null,
          created_at: order.createdAt,
        },
      ],
      { onConflict: 'id' }
    );

    if (orderError) {
      console.warn('Supabase order upsert error:', orderError);
      return false;
    }

    if (order.items && order.items.length > 0) {
      const { data: existingItems } = await client
        .from('order_items')
        .select('id')
        .eq('order_id', order.id)
        .limit(1);

      if (!existingItems || existingItems.length === 0) {
        const itemsPayload = order.items.map((item) => ({
          order_id: order.id,
          product_id: item.product.id,
          product_name: item.product.name,
          quantity: item.quantity,
          unit_price: item.product.price,
          size: item.size,
          temperature: item.temperature,
          special_notes: item.specialNotes,
          image_url: item.product.imageUrl,
        }));

        await client.from('order_items').insert(itemsPayload);
      }
    }

    return true;
  } catch (err) {
    console.error('Failed to sync order to Supabase:', err);
    return false;
  }
}

/**
 * Update an order's status in Supabase `orders` table (and insert full order if missing)
 */
export async function updateOrderStatusInSupabase(
  orderId: string,
  status: OrderStatus,
  fallbackOrder?: Order
): Promise<{ success: boolean; error?: string }> {
  const client = getSupabaseClient();
  if (!client) return { success: false };

  try {
    const { data, error } = await client
      .from('orders')
      .update({ order_status: status })
      .eq('id', orderId)
      .select('id');

    if (error) {
      console.warn('Supabase order status update error:', error.message || error);
      return { success: false, error: error.message };
    }

    if (!data || data.length === 0) {
      if (fallbackOrder) {
        const synced = await syncOrderToSupabase({ ...fallbackOrder, orderStatus: status });
        return {
          success: synced,
          error: synced ? undefined : 'Order row not found in Supabase and could not be synced.',
        };
      }
      return { success: false, error: 'Order not found in Supabase.' };
    }

    return { success: true };
  } catch (err: any) {
    console.warn('Failed to update order status in Supabase:', err);
    return { success: false, error: err?.message || 'Network error' };
  }
}

/**
 * Subscribe to real-time order INSERT/UPDATE changes in Supabase
 */
export function subscribeToOrderUpdates(onOrderChange: () => void): () => void {
  const client = getSupabaseClient();
  if (!client) return () => {};

  const channel = client
    .channel(`orders-sync-${Date.now()}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'orders' },
      () => {
        onOrderChange();
      }
    )
    .subscribe();

  return () => {
    try {
      client.removeChannel(channel);
    } catch {
      // Ignore cleanup errors
    }
  };
}

/**
 * Live test connection diagnostic for Supabase credentials
 */
export async function testSupabaseConnection(overrideUrl?: string, overrideKey?: string): Promise<{
  connected: boolean;
  message: string;
  tablesFound?: boolean;
}> {
  const url = (overrideUrl || getSupabaseConfig().url || '').trim();
  const anonKey = (overrideKey || getSupabaseConfig().anonKey || '').trim();

  if (!url || !anonKey) {
    return {
      connected: false,
      message: 'Supabase URL and Anon Public Key have not been provided yet. The application is running in local persistent storage mode.',
    };
  }

  if (!url.startsWith('http://') && !url.startsWith('https://')) {
    return {
      connected: false,
      message: 'Invalid URL format. Supabase Project URL must start with https:// (e.g. https://your-project.supabase.co).',
    };
  }

  try {
    const testClient = createClient(url, anonKey);
    const { error } = await testClient.from('orders').select('id').limit(1);

    if (error) {
      if (error.code === '42P01') {
        return {
          connected: true,
          tablesFound: false,
          message: 'Connected to your Supabase project, but tables do not exist yet. Run src/supabase_schema.sql in your Supabase SQL Editor.',
        };
      }
      return {
        connected: false,
        message: `Connection returned an error: ${error.message} (${error.code || 'Check credentials'})`,
      };
    }

    return {
      connected: true,
      tablesFound: true,
      message: 'Supabase is connected properly! PostgreSQL database and tables are verified live.',
    };
  } catch (err: any) {
    return {
      connected: false,
      message: `Connection check failed: ${err?.message || 'Network error'}`,
    };
  }
}

/**
 * Sync customer membership account to Supabase `customers` and `profiles` tables
 */
export async function syncCustomerToSupabase(customer: {
  id: string;
  email: string;
  name: string;
  password?: string;
  role?: string;
  phone?: string;
  deliveryAddress?: string;
  preferredRoast?: string;
  preferredMethod?: string;
  loyaltyPoints?: number;
  memberTier?: string;
  createdAt?: string;
}): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client) return false;

  try {
    const payload: Record<string, any> = {
      id: customer.id,
      email: customer.email.trim().toLowerCase(),
      name: customer.name.trim(),
      role: 'customer',
      user_row: 'customer',
      phone: customer.phone || '',
      delivery_address: customer.deliveryAddress || '',
      preferred_roast: customer.preferredRoast || 'Medium',
      preferred_method: customer.preferredMethod || 'Pour-Over',
      loyalty_points: customer.loyaltyPoints ?? 100,
      member_tier: customer.memberTier || 'Atelier Member',
      created_at: customer.createdAt || new Date().toISOString(),
    };

    if (customer.password !== undefined) {
      payload.password = customer.password;
    }

    const { error } = await client.from('customers').upsert([payload], {
      onConflict: 'email',
    });

    if (error) {
      console.warn('Supabase customer upsert warning:', error.message || error);
    }

    // Mirror to profiles table for unified role lookup
    try {
      await client.from('profiles').upsert([
        {
          id: customer.id,
          email: customer.email.trim().toLowerCase(),
          name: customer.name.trim(),
          role: 'customer',
          user_row: 'customer',
        },
      ], { onConflict: 'email' });
    } catch {
      // profiles table is optional
    }

    return !error;
  } catch (err) {
    console.warn('Failed to sync customer to Supabase:', err);
    return false;
  }
}

/**
 * Fetch a customer record from Supabase if not found locally
 */
export async function fetchCustomerFromSupabase(email: string): Promise<any | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  try {
    const cleanEmail = email.trim().toLowerCase();
    const { data, error } = await client
      .from('customers')
      .select('*')
      .ilike('email', cleanEmail)
      .limit(1)
      .maybeSingle();

    if (error || !data) return null;

    return {
      id: data.id,
      email: data.email,
      name: data.name,
      password: data.password || '',
      role: data.role || 'customer',
      user_row: data.user_row || 'customer',
      phone: data.phone || '',
      deliveryAddress: data.delivery_address || '',
      preferredRoast: data.preferred_roast || 'Medium',
      preferredMethod: data.preferred_method || 'Pour-Over',
      loyaltyPoints: data.loyalty_points || 100,
      memberTier: data.member_tier || 'Atelier Member',
      createdAt: data.created_at,
    };
  } catch (err) {
    console.warn('Failed to fetch customer from Supabase:', err);
    return null;
  }
}


/**
 * Sync an administrator account to Supabase `admins` and `profiles` tables
 */
export async function syncAdminToSupabase(admin: {
  id: string;
  email: string;
  name: string;
  password?: string;
  role: 'admin' | 'barista';
  createdAt?: string;
}): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client) return false;

  try {
    const payload = {
      id: admin.id,
      email: admin.email.trim().toLowerCase(),
      name: admin.name.trim(),
      password: admin.password || '',
      role: admin.role || 'admin',
      user_row: admin.role || 'admin',
      created_at: admin.createdAt || new Date().toISOString(),
    };

    const { error } = await client.from('admins').upsert([payload], {
      onConflict: 'email',
    });

    if (error) {
      console.warn('Supabase admin upsert warning:', error.message || error);
    }

    // Mirror to profiles table for unified role lookup
    try {
      await client.from('profiles').upsert([
        {
          id: admin.id,
          email: admin.email.trim().toLowerCase(),
          name: admin.name.trim(),
          role: admin.role || 'admin',
          user_row: admin.role || 'admin',
        },
      ], { onConflict: 'email' });
    } catch {
      // profiles table is optional
    }

    return !error;
  } catch (err) {
    console.warn('Failed to sync admin to Supabase:', err);
    return false;
  }
}

/**
 * Fetch an admin record from Supabase `admins` table
 */
export async function fetchAdminFromSupabase(email: string): Promise<any | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  try {
    const cleanEmail = email.trim().toLowerCase();
    const { data, error } = await client
      .from('admins')
      .select('*')
      .ilike('email', cleanEmail)
      .limit(1)
      .maybeSingle();

    if (error || !data) return null;

    return {
      id: data.id,
      email: data.email,
      name: data.name,
      password: data.password || '',
      role: data.role || 'admin',
      user_row: data.user_row || 'admin',
      createdAt: data.created_at,
    };
  } catch (err) {
    console.warn('Failed to fetch admin from Supabase:', err);
    return null;
  }
}


/**
 * Sync entire catalog (categories, products, customers, and admins) to Supabase
 */
export async function syncCatalogToSupabase(): Promise<{
  success: boolean;
  productsCount: number;
  categoriesCount: number;
  customersCount: number;
  adminsCount: number;
  error?: string;
}> {
  const client = getSupabaseClient();
  if (!client) {
    return {
      success: false,
      productsCount: 0,
      categoriesCount: 0,
      customersCount: 0,
      adminsCount: 0,
      error: 'Supabase credentials are not configured. Please save your URL and Anon Key first.',
    };
  }

  try {
    const categories = StorageService.getCategories();
    const products = StorageService.getProducts();
    const customerAccounts = StorageService.getCustomerAccounts();
    const adminAccounts = StorageService.getAdminAccounts();

    // 1. Upsert Categories
    const categoriesPayload = categories.map((cat) => ({
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      description: cat.description || '',
      display_order: cat.displayOrder || 1,
      is_active: cat.isActive !== false,
    }));

    const { error: catError } = await client
      .from('categories')
      .upsert(categoriesPayload, { onConflict: 'id' });

    if (catError) {
      return {
        success: false,
        productsCount: 0,
        categoriesCount: 0,
        customersCount: 0,
        adminsCount: 0,
        error: `Failed to sync categories: ${catError.message}. Make sure to run src/supabase_schema.sql first!`,
      };
    }

    // 2. Upsert Products
    const productsPayload = products.map((prod) => ({
      id: prod.id,
      name: prod.name,
      slug: prod.slug,
      description: prod.description || '',
      ingredients: prod.ingredients || [],
      tasting_notes: prod.tastingNotes || [],
      price: prod.price,
      category_id: prod.category,
      image_url: prod.imageUrl,
      roast_level: prod.roastLevel || null,
      origin: prod.origin || null,
      badge: prod.badge || null,
      is_featured: prod.isFeatured || false,
      is_available: prod.isAvailable !== false,
      display_order: prod.displayOrder || 1,
      calories: prod.calories || null,
    }));

    const { error: prodError } = await client
      .from('products')
      .upsert(productsPayload, { onConflict: 'id' });

    if (prodError) {
      return {
        success: false,
        productsCount: 0,
        categoriesCount: categoriesPayload.length,
        customersCount: 0,
        adminsCount: 0,
        error: `Failed to sync products: ${prodError.message}`,
      };
    }

    // 3. Upsert Customer accounts (with role = 'customer')
    let syncedCustomers = 0;
    const profilesPayload: any[] = [];

    if (customerAccounts && customerAccounts.length > 0) {
      const customersPayload = customerAccounts.map((acc) => {
        const item = {
          id: acc.id,
          email: acc.email.toLowerCase(),
          name: acc.name,
          password: acc.password || '',
          role: 'customer',
          user_row: 'customer',
          phone: acc.phone || '',
          delivery_address: acc.deliveryAddress || '',
          preferred_roast: acc.preferredRoast || 'Medium',
          preferred_method: acc.preferredMethod || 'Pour-Over',
          loyalty_points: acc.loyaltyPoints ?? 100,
          member_tier: acc.memberTier || 'Atelier Member',
          created_at: acc.createdAt || new Date().toISOString(),
        };

        profilesPayload.push({
          id: item.id,
          email: item.email,
          name: item.name,
          role: 'customer',
          user_row: 'customer',
        });

        return item;
      });

      const { error: custError } = await client
        .from('customers')
        .upsert(customersPayload, { onConflict: 'email' });

      if (!custError) {
        syncedCustomers = customersPayload.length;
      }
    }

    // 4. Upsert Admin accounts (with role = 'admin' or 'barista')
    let syncedAdmins = 0;
    if (adminAccounts && adminAccounts.length > 0) {
      const adminsPayload = adminAccounts.map((acc) => {
        const item = {
          id: acc.id,
          email: acc.email.toLowerCase(),
          name: acc.name,
          password: acc.password || '',
          role: acc.role || 'admin',
          user_row: acc.role || 'admin',
          created_at: acc.createdAt || new Date().toISOString(),
        };

        profilesPayload.push({
          id: item.id,
          email: item.email,
          name: item.name,
          role: item.role,
          user_row: item.role || 'admin',
        });

        return item;
      });


      const { error: adminError } = await client
        .from('admins')
        .upsert(adminsPayload, { onConflict: 'email' });

      if (!adminError) {
        syncedAdmins = adminsPayload.length;
      }
    }

    // 5. Mirror to profiles table for unified role directory
    if (profilesPayload.length > 0) {
      try {
        await client
          .from('profiles')
          .upsert(profilesPayload, { onConflict: 'email' });
      } catch {
        // profiles table is optional
      }
    }


    return {
      success: true,
      categoriesCount: categoriesPayload.length,
      productsCount: productsPayload.length,
      customersCount: syncedCustomers,
      adminsCount: syncedAdmins,
    };
  } catch (err: any) {
    return {
      success: false,
      productsCount: 0,
      categoriesCount: 0,
      customersCount: 0,
      adminsCount: 0,
      error: err?.message || 'Unknown error during Supabase sync',
    };
  }
}


