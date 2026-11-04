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

/**
 * Fetches past orders for the customer.
 * Queries Supabase `orders` and `order_items` tables if configured;
 * gracefully falls back to local persistence engine if Supabase is offline or unconfigured.
 */
export async function fetchCustomerOrders(customerEmail?: string): Promise<{
  orders: Order[];
  isUsingSupabase: boolean;
  error?: string;
}> {
  const client = getSupabaseClient();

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

      if (customerEmail) {
        query = query.ilike('customer_email', customerEmail);
      }

      const { data, error } = await query;

      if (!error && data && data.length > 0) {
        // Map Supabase snake_case schema to frontend Order interface
        const mappedOrders: Order[] = data.map((row: any) => ({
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
              imageUrl: item.image_url || 'https://images.unsplash.com/photo-1510707577719-ae7c14805e3a?auto=format&fit=crop&w=800&q=80',
              description: '',
              isAvailable: true,
              displayOrder: 1,
            },
            quantity: item.quantity,
            size: item.size || 'Grande (12oz)',
            temperature: item.temperature || 'Hot',
            specialNotes: item.special_notes,
          })),
        }));

        return { orders: mappedOrders, isUsingSupabase: true };
      }
    } catch (e: any) {
      console.warn('Supabase query failed, falling back to local storage:', e?.message || e);
    }
  }

  // Graceful LocalStorage fallback:
  const localOrders = StorageService.getOrders();
  const filtered = customerEmail
    ? localOrders.filter((o) => o.customerEmail.toLowerCase() === customerEmail.toLowerCase())
    : localOrders;

  return {
    orders: filtered,
    isUsingSupabase: false,
  };
}

/**
 * Push order to Supabase if connected
 */
export async function syncOrderToSupabase(order: Order): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client) return false;

  try {
    const { error: orderError } = await client.from('orders').insert([
      {
        id: order.id,
        customer_name: order.customerName,
        customer_email: order.customerEmail,
        customer_phone: order.customerPhone,
        delivery_type: order.deliveryType,
        delivery_address: order.deliveryAddress,
        total_amount: order.totalAmount,
        order_status: order.orderStatus,
        special_notes: order.specialNotes,
        created_at: order.createdAt,
      },
    ]);

    if (orderError) {
      console.warn('Supabase order insert error:', orderError);
      return false;
    }

    if (order.items && order.items.length > 0) {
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

    return true;
  } catch (err) {
    console.error('Failed to sync order to Supabase:', err);
    return false;
  }
}
