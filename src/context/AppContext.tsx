import React, { createContext, useContext, useState, useEffect, useCallback, useRef, ReactNode } from 'react';
import {
  Product,
  Category,
  Order,
  WebsiteContent,
  Testimonial,
  CartItem,
  AdminUser,
  OrderStatus,
  CustomerUser,
  AccountRole,
  GuestConversionLog,
  EmailNotificationLog,
  EmailTriggerSource,
} from '../types';
import { StorageService, hashPassword, verifyPassword } from '../services/storage';
import { computeTaxBreakdown, normalizeTaxRatePercent } from '../utils/tax';
import {
  dispatchOrderConfirmationEmailApi,
  sendTestConfirmationEmailApi,
  sendHelloWorldEmailApi,
} from '../services/emailApi';
import {
  syncOrderToSupabase,
  fetchOrdersFromSupabase,
  fetchCustomerOrders,
  fetchHistoricalGuestOrdersByEmail,
  updateOrderStatusInSupabase,
  linkGuestOrdersToMemberInSupabase,
  subscribeToOrderUpdates,
  isSupabaseConfigured,
  syncCustomerToSupabase,
  fetchCustomerFromSupabase,
  syncAdminToSupabase,
  fetchAdminFromSupabase,
  syncEmailLogToSupabase,
  fetchEmailLogsFromSupabase,
  clearEmailLogsInSupabase,
} from '../services/supabase';
import {
  validateRegistrationOnServer,
  validateLoginOnServer,
  validateAdminLoginOnServer,
  validateProfileOnServer,
} from '../services/validationApi';
import {
  CHECKOUT_GUEST_REGISTERED_EVENT,
  POST_REGISTRATION_SYNC_EVENT,
  emitPostRegistrationSync,
  type CheckoutGuestRegisteredDetail,
  type PostRegistrationSyncDetail,
} from '../hooks/useCheckoutAccountSync';

interface Toast {
  id: string;
  message: string;
  type: 'success' | 'info' | 'error';
}

interface AppContextType {
  currentRoute: 'home' | 'menu' | 'admin' | 'admin-login';
  navigate: (route: 'home' | 'menu' | 'admin' | 'admin-login') => void;
  products: Product[];
  categories: Category[];
  orders: Order[];
  conversionLogs: GuestConversionLog[];
  emailLogs: EmailNotificationLog[];
  sendingEmailOrderIds: string[];
  isSendingTestEmail: boolean;
  isSendingHelloWorld: boolean;
  content: WebsiteContent;
  testimonials: Testimonial[];
  cart: CartItem[];
  cartCount: number;
  cartTotal: number;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  addToCart: (product: Product, quantity?: number, size?: CartItem['size'], temperature?: CartItem['temperature'], specialNotes?: string) => void;
  updateCartQuantity: (productId: string, delta: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  isCheckoutOpen: boolean;
  setIsCheckoutOpen: (open: boolean) => void;
  selectedProduct: Product | null;
  setSelectedProduct: (product: Product | null) => void;
  isProfileOpen: boolean;
  setIsProfileOpen: (open: boolean) => void;
  customerEmail: string;
  setCustomerEmail: (email: string) => void;
  customerName: string;
  setCustomerName: (name: string) => void;
  currentCustomer: CustomerUser | null;
  userRole: AccountRole;
  syncCustomerAccount: (options?: {
    sourceOrder?: Order | null;
    email?: string;
  }) => Promise<CustomerUser | null>;
  loginCustomer: (
    email: string,
    pass: string
  ) => Promise<{ success: boolean; error?: string; fieldErrors?: Record<string, string> }>;
  registerCustomer: (data: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    deliveryAddress?: string;
    sourceOrderId?: string;
  }) => Promise<{ success: boolean; user?: CustomerUser; error?: string; fieldErrors?: Record<string, string> }>;
  updateCustomerProfile: (
    updates: Partial<CustomerUser>
  ) => Promise<{ success: boolean; error?: string; fieldErrors?: Record<string, string> }>;
  logoutCustomer: () => void;
  currentUser: AdminUser | null;
  loginAdmin: (
    email: string,
    pass: string
  ) => Promise<{ success: boolean; error?: string; fieldErrors?: Record<string, string> }>;
  logoutAdmin: () => void;
  toasts: Toast[];
  addToast: (message: string, type?: 'success' | 'info' | 'error') => void;
  removeToast: (id: string) => void;
  refreshData: () => void;
  submitOrder: (orderInfo: {
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    deliveryType: 'pickup' | 'delivery';
    deliveryAddress?: string;
    specialNotes?: string;
  }) => Order;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  resendOrderConfirmationEmail: (orderId: string) => Promise<EmailNotificationLog | null>;
  sendTestConfirmationEmail: (recipientEmail: string) => Promise<EmailNotificationLog | null>;
  sendHelloWorldEmail: (recipientEmail: string, adminName?: string) => Promise<EmailNotificationLog | null>;
  clearEmailLogs: () => void;
  saveProduct: (prod: Product) => void;
  deleteProduct: (id: string) => void;
  saveCategory: (cat: Category) => void;
  deleteCategory: (id: string) => void;
  saveContent: (content: WebsiteContent) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // Navigation / Routing based on hash or state
  const [currentRoute, setCurrentRoute] = useState<'home' | 'menu' | 'admin' | 'admin-login'>('home');
  
  // Data state
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [conversionLogs, setConversionLogs] = useState<GuestConversionLog[]>([]);
  const [emailLogs, setEmailLogs] = useState<EmailNotificationLog[]>([]);
  const [sendingEmailOrderIds, setSendingEmailOrderIds] = useState<string[]>([]);
  const [isSendingTestEmail, setIsSendingTestEmail] = useState<boolean>(false);
  const [isSendingHelloWorld, setIsSendingHelloWorld] = useState<boolean>(false);
  const [content, setContent] = useState<WebsiteContent>(StorageService.getWebsiteContent());
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  
  // Cart & UI modals
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('aroma_cart_v1');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [customerEmail, setCustomerEmailState] = useState<string>(() => {
    try {
      return localStorage.getItem('aroma_customer_email_v1') || 'claire.b@example.com';
    } catch {
      return 'claire.b@example.com';
    }
  });
  const [customerName, setCustomerNameState] = useState<string>(() => {
    try {
      return localStorage.getItem('aroma_customer_name_v1') || 'Claire Beauchamp';
    } catch {
      return 'Claire Beauchamp';
    }
  });

  const setCustomerEmail = (email: string) => {
    setCustomerEmailState(email);
    try {
      localStorage.setItem('aroma_customer_email_v1', email);
    } catch (e) {
      console.error('Failed to save email', e);
    }
  };

  const setCustomerName = (name: string) => {
    setCustomerNameState(name);
    try {
      localStorage.setItem('aroma_customer_name_v1', name);
    } catch (e) {
      console.error('Failed to save name', e);
    }
  };

  const [currentCustomer, setCurrentCustomer] = useState<CustomerUser | null>(() => {
    return StorageService.getCustomerSession();
  });
  const [currentUser, setCurrentUser] = useState<AdminUser | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const lastAccountSyncKeyRef = useRef<string | null>(null);
  const inFlightPostRegSyncRef = useRef<Map<string, Promise<number>>>(new Map());
  const lastCompletedPostRegSyncRef = useRef<{ key: string; at: number } | null>(null);

  const userRole: AccountRole = currentUser ? 'Admin' : currentCustomer ? 'Member' : 'Guest';

  // Load and refresh state from StorageService
  const refreshData = useCallback(() => {
    setProducts(StorageService.getProducts());
    setCategories(StorageService.getCategories());
    setOrders(StorageService.getOrders());
    setConversionLogs(StorageService.getConversionLogs());
    setEmailLogs(StorageService.getEmailLogs());
    setContent(StorageService.getWebsiteContent());
    setTestimonials(StorageService.getTestimonials());
    setCurrentUser(StorageService.getCurrentUser());
    setCurrentCustomer(StorageService.getCustomerSession());
  }, []);

  useEffect(() => {
    refreshData();

    // Check hash on mount for deep linking e.g. #/admin or #/menu
    const handleHash = () => {
      const hash = window.location.hash.replace('#/', '').replace('#', '');
      if (hash === 'admin') {
        const user = StorageService.getCurrentUser();
        setCurrentRoute(user ? 'admin' : 'admin-login');
      } else if (hash === 'admin/login' || hash === 'admin-login') {
        setCurrentRoute('admin-login');
      } else if (hash === 'menu') {
        setCurrentRoute('menu');
      } else {
        setCurrentRoute('home');
      }
    };

    handleHash();
    window.addEventListener('hashchange', handleHash);

    // Listen to custom cross-tab / cross-component storage changes
    const handleStorageUpdate = () => refreshData();
    const handleCrossTabStorage = (e: StorageEvent) => {
      if (!e.key || e.key.startsWith('aroma_')) {
        refreshData();
      }
    };
    window.addEventListener('aroma_storage_update', handleStorageUpdate);
    window.addEventListener('storage', handleCrossTabStorage);

    // Sync latest orders and email logs from Supabase on mount and subscribe to live order status changes
    let unsubscribeRealtime = () => {};
    if (isSupabaseConfigured()) {
      fetchOrdersFromSupabase().catch((err) => {
        console.warn('Initial Supabase orders sync skipped:', err);
      });
      fetchEmailLogsFromSupabase().catch((err) => {
        console.warn('Initial Supabase email logs sync skipped:', err);
      });
      unsubscribeRealtime = subscribeToOrderUpdates(() => {
        fetchOrdersFromSupabase().catch((err) => {
          console.warn('Realtime Supabase orders sync failed:', err);
        });
      });
    }

    return () => {
      window.removeEventListener('hashchange', handleHash);
      window.removeEventListener('aroma_storage_update', handleStorageUpdate);
      window.removeEventListener('storage', handleCrossTabStorage);
      unsubscribeRealtime();
    };
  }, []);

  // Re-sync orders and email logs from Supabase when entering Admin Console
  useEffect(() => {
    if (currentRoute === 'admin' && isSupabaseConfigured()) {
      fetchOrdersFromSupabase().catch((err) => {
        console.warn('Admin Supabase orders sync failed:', err);
      });
      fetchEmailLogsFromSupabase().catch((err) => {
        console.warn('Admin Supabase email logs sync failed:', err);
      });
    }
  }, [currentRoute]);

  // Save cart to local storage
  useEffect(() => {
    try {
      localStorage.setItem('aroma_cart_v1', JSON.stringify(cart));
    } catch (e) {
      console.error('Failed to save cart', e);
    }
  }, [cart]);

  const navigate = (route: 'home' | 'menu' | 'admin' | 'admin-login') => {
    setCurrentRoute(route);
    window.location.hash = route === 'home' ? '' : `#/${route}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback((message: string, type: 'success' | 'info' | 'error' = 'success') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      removeToast(id);
    }, 4000);
  }, [removeToast]);

  const addToCart = (
    product: Product,
    quantity = 1,
    size: CartItem['size'] = 'Grande (12oz)',
    temperature: CartItem['temperature'] = 'Hot',
    specialNotes = ''
  ) => {
    setCart((prev) => {
      const existingIndex = prev.findIndex(
        (item) => item.product.id === product.id && item.size === size && item.temperature === temperature
      );
      if (existingIndex > -1) {
        const updated = [...prev];
        updated[existingIndex].quantity += quantity;
        return updated;
      }
      return [...prev, { product, quantity, size, temperature, specialNotes }];
    });
    addToast(`Added ${quantity}× ${product.name} to your bag`);
  };

  const updateCartQuantity = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product.id === productId) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
    addToast('Item removed from bag', 'info');
  };

  const clearCart = () => {
    setCart([]);
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartTotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  const loginAdmin = async (
    email: string,
    pass: string
  ): Promise<{ success: boolean; error?: string; fieldErrors?: Record<string, string> }> => {
    const serverCheck = await validateAdminLoginOnServer({ email, password: pass });
    if (!serverCheck.success) {
      return {
        success: false,
        error: serverCheck.error || 'Please enter valid credentials.',
        fieldErrors: serverCheck.fieldErrors,
      };
    }

    const cleanEmail = serverCheck.sanitized?.email || email.trim().toLowerCase();
    const cleanPass = serverCheck.sanitized?.password || pass.trim();

    const res = StorageService.loginAdmin(cleanEmail, cleanPass);
    if (res.success && res.user) {
      setCurrentUser(res.user);
      navigate('admin');
      addToast('Welcome back, Atelier Manager', 'success');
      return { success: true };
    }

    // Check Supabase admins table for remote administrators
    try {
      const remoteAdmin = await fetchAdminFromSupabase(cleanEmail);
      if (remoteAdmin && remoteAdmin.password === cleanPass) {
        StorageService.addAdminAccount({
          email: remoteAdmin.email,
          name: remoteAdmin.name,
          role: remoteAdmin.role,
          password: remoteAdmin.password,
        });

        const user: AdminUser = {
          id: remoteAdmin.id,
          email: remoteAdmin.email,
          name: remoteAdmin.name,
          role: remoteAdmin.role,
          token: `jwt_sim_${Date.now()}`,
        };
        localStorage.setItem('aroma_admin_session_v1', JSON.stringify(user));
        setCurrentUser(user);
        navigate('admin');
        addToast('Welcome back, Atelier Manager', 'success');
        return { success: true };
      }
    } catch (e) {
      console.warn('Supabase admin lookup check:', e);
    }

    return { success: false, error: res.error || 'Login failed' };
  };


  const logoutAdmin = () => {
    StorageService.logoutAdmin();
    setCurrentUser(null);
    navigate('home');
    addToast('Signed out of Admin Console', 'info');
  };

  const loginCustomer = async (
    email: string,
    pass: string
  ): Promise<{ success: boolean; error?: string; fieldErrors?: Record<string, string> }> => {
    const serverCheck = await validateLoginOnServer({ email, password: pass });
    if (!serverCheck.success) {
      return {
        success: false,
        error: serverCheck.error || 'Please enter a valid email and password.',
        fieldErrors: serverCheck.fieldErrors,
      };
    }

    const cleanEmail = serverCheck.sanitized?.email || email.trim().toLowerCase();
    const cleanPass = serverCheck.sanitized?.password || pass.trim();

    // 1. Verify against local customer accounts (supports both sha256: hashes and legacy plaintext)
    const accounts = StorageService.getCustomerAccounts();
    const localMatch = accounts.find((a) => a.email.toLowerCase() === cleanEmail);

    if (localMatch) {
      const valid = await verifyPassword(cleanEmail, cleanPass, localMatch.password);
      if (valid) {
        const user = StorageService.setCustomerSession(localMatch);
        const linkedLocal = StorageService.linkGuestOrdersToMember(user.email, user.id, [], {
          source: 'member-login',
        });
        setCurrentCustomer(user);
        setCustomerEmail(user.email);
        setCustomerName(user.name);
        if (isSupabaseConfigured()) {
          linkGuestOrdersToMemberInSupabase(user.email, user.id, linkedLocal)
            .then(() => fetchCustomerOrders(user.email))
            .then(() => refreshData())
            .catch(console.warn);
        }
        refreshData();
        addToast(`Welcome back, ${user.name}!`, 'success');
        return { success: true };
      }
      return {
        success: false,
        error: 'Incorrect password for this customer account. Please try again.',
        fieldErrors: { password: 'Incorrect password for this account.' },
      };
    }

    // 2. Check Supabase if account exists in database but not in local storage
    try {
      const remote = await fetchCustomerFromSupabase(cleanEmail);
      if (remote) {
        const validRemote = !remote.password || (await verifyPassword(cleanEmail, cleanPass, remote.password));
        if (validRemote) {
          const passwordToStore = remote.password || (await hashPassword(cleanEmail, cleanPass));
          const localUser = StorageService.upsertCustomerAccount({
            id: remote.id,
            email: remote.email,
            name: remote.name,
            password: passwordToStore,
            role: 'customer',
            user_row: 'customer',
            phone: remote.phone,
            deliveryAddress: remote.deliveryAddress,
            preferredRoast: remote.preferredRoast,
            preferredMethod: remote.preferredMethod,
            loyaltyPoints: remote.loyaltyPoints || 100,
            memberTier: remote.memberTier || 'Atelier Member',
            createdAt: remote.createdAt,
          });
          localStorage.setItem('aroma_customer_session_v1', JSON.stringify(localUser));
          localStorage.setItem('aroma_customer_email_v1', localUser.email);
          localStorage.setItem('aroma_customer_name_v1', localUser.name);
          const linkedLocal = StorageService.linkGuestOrdersToMember(localUser.email, localUser.id, [], {
            source: 'member-login',
          });
          setCurrentCustomer(localUser);
          setCustomerEmail(localUser.email);
          setCustomerName(localUser.name);
          if (isSupabaseConfigured()) {
            linkGuestOrdersToMemberInSupabase(localUser.email, localUser.id, linkedLocal)
              .then(() => fetchCustomerOrders(localUser.email))
              .then(() => refreshData())
              .catch(console.warn);
          }
          refreshData();
          addToast(`Welcome back, ${localUser.name}!`, 'success');
          return { success: true };
        }
        return {
          success: false,
          error: 'Incorrect password for this customer account.',
          fieldErrors: { password: 'Incorrect password for this account.' },
        };
      }
    } catch (e) {
      console.warn('Supabase customer login lookup failed:', e);
    }

    return {
      success: false,
      error: `No customer account found with "${email}". Please verify your email or create a new account.`,
      fieldErrors: { email: 'No account found with this email address.' },
    };
  };

  const registerCustomer = async (data: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    deliveryAddress?: string;
    sourceOrderId?: string;
  }): Promise<{ success: boolean; user?: CustomerUser; error?: string; fieldErrors?: Record<string, string> }> => {
    // 1. Server-side validation & Supabase database email uniqueness check
    const serverCheck = await validateRegistrationOnServer(data);
    if (!serverCheck.success) {
      return {
        success: false,
        error: serverCheck.error || 'Please correct the highlighted fields.',
        fieldErrors: serverCheck.fieldErrors,
      };
    }

    const cleanName = serverCheck.sanitized?.name || data.name.trim();
    const cleanEmail = serverCheck.sanitized?.email || data.email.trim().toLowerCase();
    const cleanPass = serverCheck.sanitized?.password || data.password.trim();
    const cleanPhone = serverCheck.sanitized?.phone ?? data.phone?.trim();
    const cleanAddress = serverCheck.sanitized?.deliveryAddress ?? data.deliveryAddress?.trim();

    // 2. Fallback remote check if server route couldn't reach Supabase
    if (!serverCheck.dbChecked && isSupabaseConfigured()) {
      try {
        const existingRemote = await fetchCustomerFromSupabase(cleanEmail);
        if (existingRemote) {
          const msg = `An account for "${data.email}" already exists. Please sign in instead.`;
          return {
            success: false,
            error: msg,
            fieldErrors: { email: msg },
          };
        }
      } catch {
        // Proceed with local uniqueness check if offline
      }
    }

    const passwordHash = await hashPassword(cleanEmail, cleanPass);
    const res = StorageService.registerCustomer({
      name: cleanName,
      email: cleanEmail,
      password: cleanPass,
      passwordHash,
      phone: cleanPhone,
      deliveryAddress: cleanAddress,
    });

    if (res.success && res.user) {
      setCurrentCustomer(res.user);
      setCustomerEmail(res.user.email);
      setCustomerName(res.user.name);

      // Persist account in Supabase `customers` and `profiles` tables before syncing historical guest orders
      if (isSupabaseConfigured()) {
        const synced = await syncCustomerToSupabase({
          ...res.user,
          password: passwordHash,
        });
        if (!synced) {
          console.warn('Customer created locally, but Supabase sync did not complete.');
        }
      }

      // Emit 'post-registration-sync' so the auth provider fetches and re-assigns historical guest orders to res.user.id
      emitPostRegistrationSync({
        userId: res.user.id,
        email: res.user.email,
        name: res.user.name,
        sourceOrderId: data.sourceOrderId,
      });

      const syncKey = `${res.user.id}:${res.user.email.trim().toLowerCase()}`;
      const pendingSync = inFlightPostRegSyncRef.current.get(syncKey);
      if (pendingSync) {
        await pendingSync;
      }

      refreshData();
      addToast(`Welcome to Aroma House, ${res.user.name}! +100 Welcome Points awarded!`, 'success');
      return { success: true, user: res.user };
    }

    const errMsg = res.error || 'Registration failed';
    const fieldErrors: Record<string, string> | undefined = errMsg.toLowerCase().includes('already exists')
      ? { email: errMsg }
      : undefined;

    return { success: false, error: errMsg, fieldErrors };
  };

  const updateCustomerProfile = async (
    updates: Partial<CustomerUser>
  ): Promise<{ success: boolean; error?: string; fieldErrors?: Record<string, string> }> => {
    if (!currentCustomer) {
      return { success: false, error: 'Please sign in to update your profile.' };
    }

    const serverCheck = await validateProfileOnServer({
      name: updates.name ?? currentCustomer.name,
      phone: updates.phone ?? currentCustomer.phone ?? '',
      deliveryAddress: updates.deliveryAddress ?? currentCustomer.deliveryAddress ?? '',
      preferredRoast: updates.preferredRoast ?? currentCustomer.preferredRoast ?? 'Medium',
      preferredMethod: updates.preferredMethod ?? currentCustomer.preferredMethod ?? 'Pour-Over',
    });

    if (!serverCheck.success) {
      return {
        success: false,
        error: serverCheck.error || 'Please fix the highlighted profile fields.',
        fieldErrors: serverCheck.fieldErrors,
      };
    }

    const sanitizedUpdates: Partial<CustomerUser> = {
      ...updates,
      name: serverCheck.sanitized?.name ?? updates.name,
      phone: serverCheck.sanitized?.phone ?? updates.phone,
      deliveryAddress: serverCheck.sanitized?.deliveryAddress ?? updates.deliveryAddress,
      preferredRoast: serverCheck.sanitized?.preferredRoast ?? updates.preferredRoast,
      preferredMethod: serverCheck.sanitized?.preferredMethod ?? updates.preferredMethod,
    };

    const updated = StorageService.updateCustomerProfile(currentCustomer.id, sanitizedUpdates);
    if (updated) {
      setCurrentCustomer(updated);
      if (updated.email) setCustomerEmail(updated.email);
      if (updated.name) setCustomerName(updated.name);
      syncCustomerToSupabase(updated).catch(console.warn);
      addToast('Profile preferences updated', 'success');
      return { success: true };
    }
    return { success: false, error: 'Could not update profile.' };
  };


  const syncCustomerAccount = useCallback(
    async (options?: { sourceOrder?: Order | null; email?: string }): Promise<CustomerUser | null> => {
      const targetEmail = (options?.email || options?.sourceOrder?.customerEmail || '').trim().toLowerCase();
      const accounts = StorageService.getCustomerAccounts();
      const session = StorageService.getCustomerSession();
      const matchedAccount =
        (targetEmail ? accounts.find((a) => a.email.toLowerCase() === targetEmail) : undefined) ||
        (session ? accounts.find((a) => a.id === session.id || a.email.toLowerCase() === session.email.toLowerCase()) : undefined);

      const syncDedupeKey = `${matchedAccount?.id || session?.id || targetEmail}:${options?.sourceOrder?.id || 'session'}`;
      if (lastAccountSyncKeyRef.current === syncDedupeKey && session) {
        setCurrentCustomer(session);
        return session;
      }
      lastAccountSyncKeyRef.current = syncDedupeKey;

      let activeCustomer: CustomerUser | null = null;
      if (matchedAccount) {
        activeCustomer = StorageService.setCustomerSession({
          ...matchedAccount,
          role: 'customer',
          user_row: 'customer',
          memberTier: matchedAccount.memberTier || 'Atelier Member',
        });
      } else if (session) {
        activeCustomer = StorageService.setCustomerSession({
          ...session,
          password: '',
          role: 'customer',
          user_row: 'customer',
          memberTier: session.memberTier || 'Atelier Member',
        });
      }

      if (!activeCustomer) {
        return null;
      }

      // Immediately update React session state & contact fields so role becomes 'Member'
      setCurrentCustomer(activeCustomer);
      setCustomerEmail(activeCustomer.email);
      setCustomerName(activeCustomer.name);

      // Transition all matching guest orders locally to the Member record
      const linkedLocalOrders = StorageService.linkGuestOrdersToMember(
        activeCustomer.email,
        activeCustomer.id,
        [],
        { source: options?.sourceOrder ? 'checkout-conversion' : 'post-registration-sync' }
      );

      if (isSupabaseConfigured()) {
        try {
          if (matchedAccount) {
            await syncCustomerToSupabase({
              ...matchedAccount,
              role: 'customer',
            });
          }

          if (options?.sourceOrder) {
            await syncOrderToSupabase({
              ...options.sourceOrder,
              customerId: activeCustomer.id,
              customerRole: 'Member',
              isGuest: false,
            });
          }

          await linkGuestOrdersToMemberInSupabase(activeCustomer.email, activeCustomer.id, linkedLocalOrders);

          const remoteCustomer = await fetchCustomerFromSupabase(activeCustomer.email);
          if (remoteCustomer) {
            const reconciled = StorageService.upsertCustomerAccount({
              ...matchedAccount,
              ...remoteCustomer,
              password: matchedAccount?.password || remoteCustomer.password || '',
              role: 'customer',
              user_row: 'customer',
            });
            activeCustomer = StorageService.setCustomerSession({
              ...reconciled,
              password: matchedAccount?.password || remoteCustomer.password || '',
              role: 'customer',
              user_row: 'customer',
            });
            setCurrentCustomer(activeCustomer);
          }

          await fetchCustomerOrders(activeCustomer.email);
        } catch (err) {
          console.warn('Automatic Member account sync warning:', err);
        }
      }

      refreshData();
      return activeCustomer;
    },
    [refreshData]
  );

  const runPostRegistrationSync = useCallback(
    (detail: PostRegistrationSyncDetail): Promise<number> => {
      const cleanEmail = (detail?.email || '').trim().toLowerCase();
      const userId = (detail?.userId || '').trim();
      if (!cleanEmail || !userId) {
        return Promise.resolve(0);
      }

      const syncKey = `${userId}:${cleanEmail}`;
      const existingPromise = inFlightPostRegSyncRef.current.get(syncKey);
      if (existingPromise) {
        return existingPromise;
      }

      const lastCompleted = lastCompletedPostRegSyncRef.current;
      if (lastCompleted && lastCompleted.key === syncKey && Date.now() - lastCompleted.at < 3000) {
        return Promise.resolve(0);
      }

      const syncPromise = (async (): Promise<number> => {
        try {
          const { allOrders, guestOrders } = await fetchHistoricalGuestOrdersByEmail(cleanEmail, userId);

          const ordersToReassign = [...guestOrders];
          if (detail.sourceOrderId) {
            const sourceOrd = allOrders.find((o) => o.id === detail.sourceOrderId);
            if (sourceOrd && !ordersToReassign.some((o) => o.id === sourceOrd.id)) {
              ordersToReassign.push(sourceOrd);
            }
          }

          // Re-assign historical guest orders to the new user's profile ID only (no retroactive loyalty points)
          const linkedLocalOrders = StorageService.linkGuestOrdersToMember(
            cleanEmail,
            userId,
            allOrders,
            { source: detail.sourceOrderId ? 'checkout-conversion' : 'post-registration-sync' }
          );

          if (isSupabaseConfigured()) {
            const ordersForRemote =
              ordersToReassign.length > 0 ? ordersToReassign : linkedLocalOrders;
            await linkGuestOrdersToMemberInSupabase(cleanEmail, userId, ordersForRemote);
            await fetchCustomerOrders(cleanEmail);
          }

          refreshData();

          const syncedCount = ordersToReassign.length;
          lastCompletedPostRegSyncRef.current = { key: syncKey, at: Date.now() };

          if (syncedCount > 0) {
            addToast(
              `Synced ${syncedCount} historical guest ${syncedCount === 1 ? 'order' : 'orders'} to your Member profile.`,
              'success'
            );
          }

          return syncedCount;
        } catch (err) {
          console.warn('post-registration-sync failed:', err);
          return 0;
        } finally {
          inFlightPostRegSyncRef.current.delete(syncKey);
        }
      })();

      inFlightPostRegSyncRef.current.set(syncKey, syncPromise);
      return syncPromise;
    },
    [refreshData, addToast]
  );

  // Listen for 'post-registration-sync' events across all sign-up and guest conversion flows
  useEffect(() => {
    const handlePostRegistrationSync = (event: Event) => {
      const customEvent = event as CustomEvent<PostRegistrationSyncDetail>;
      if (!customEvent.detail?.userId || !customEvent.detail?.email) return;
      runPostRegistrationSync(customEvent.detail);
    };

    window.addEventListener(POST_REGISTRATION_SYNC_EVENT, handlePostRegistrationSync);
    return () => {
      window.removeEventListener(POST_REGISTRATION_SYNC_EVENT, handlePostRegistrationSync);
    };
  }, [runPostRegistrationSync]);

  // Listen for guest registration events triggered during checkout to automatically sync account & Member role
  useEffect(() => {
    const handleCheckoutGuestRegistered = (event: Event) => {
      const customEvent = event as CustomEvent<CheckoutGuestRegisteredDetail>;
      const detail = customEvent.detail;
      syncCustomerAccount({
        sourceOrder: detail?.sourceOrder || null,
        email: detail?.customer?.email || detail?.sourceOrder?.customerEmail,
      }).catch((err) => {
        console.warn('Checkout guest registration sync listener failed:', err);
      });
    };

    window.addEventListener(CHECKOUT_GUEST_REGISTERED_EVENT, handleCheckoutGuestRegistered);
    return () => {
      window.removeEventListener(CHECKOUT_GUEST_REGISTERED_EVENT, handleCheckoutGuestRegistered);
    };
  }, [syncCustomerAccount]);

  const logoutCustomer = () => {
    lastAccountSyncKeyRef.current = null;
    lastCompletedPostRegSyncRef.current = null;
    StorageService.logoutCustomer();
    setCurrentCustomer(null);
    addToast('Signed out of Member Portal', 'info');
  };

  const submitOrder = (orderInfo: {
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    deliveryType: 'pickup' | 'delivery';
    deliveryAddress?: string;
    specialNotes?: string;
  }) => {
    setCustomerName(orderInfo.customerName);
    setCustomerEmail(orderInfo.customerEmail);

    const latestContent = StorageService.getWebsiteContent();
    const appliedTaxRate = normalizeTaxRatePercent(latestContent.taxRatePercent);
    const { subtotal: cleanSubtotal, taxAmount } = computeTaxBreakdown(cartTotal, appliedTaxRate);

    const newOrder = StorageService.createOrder({
      customerId: currentCustomer?.id,
      customerRole: currentCustomer ? 'Member' : 'Guest',
      isGuest: !currentCustomer,
      customerName: orderInfo.customerName,
      customerEmail: orderInfo.customerEmail,
      customerPhone: orderInfo.customerPhone,
      deliveryType: orderInfo.deliveryType,
      deliveryAddress: orderInfo.deliveryAddress,
      specialNotes: orderInfo.specialNotes,
      items: [...cart],
      totalAmount: cleanSubtotal,
      taxRatePercent: appliedTaxRate,
      taxAmount,
    });

    // Award loyalty points to logged in customer
    if (currentCustomer) {
      const earnedPoints = Math.max(10, Math.round(cartTotal * 10));
      StorageService.updateCustomerProfile(currentCustomer.id, {
        loyaltyPoints: (currentCustomer.loyaltyPoints || 0) + earnedPoints,
        phone: orderInfo.customerPhone || currentCustomer.phone,
        deliveryAddress: orderInfo.deliveryAddress || currentCustomer.deliveryAddress,
      });
      setCurrentCustomer(StorageService.getCustomerSession());
    }

    // Asynchronously sync to Supabase if configured
    syncOrderToSupabase(newOrder)
      .then((ok) => {
        if (!ok && isSupabaseConfigured()) {
          console.warn(`Order #${newOrder.id} could not be synced to Supabase.`);
        }
      })
      .catch((err) => {
        console.warn('Supabase sync skipped/deferred:', err);
      });

    clearCart();
    refreshData();
    addToast(`Order #${newOrder.id} placed successfully! We are crafting your brew.`, 'success');
    return newOrder;
  };

  const dispatchConfirmationEmail = useCallback(
    async (order: Order, triggerSource: EmailTriggerSource): Promise<EmailNotificationLog | null> => {
      if (!order || !order.customerEmail) {
        addToast(`Cannot send confirmation email for #${order?.id || ''}: missing recipient email.`, 'error');
        return null;
      }

      setSendingEmailOrderIds((prev) => (prev.includes(order.id) ? prev : [...prev, order.id]));
      try {
        const latestContent = StorageService.getWebsiteContent();
        const result = await dispatchOrderConfirmationEmailApi(order, latestContent, triggerSource);
        StorageService.addEmailLog(result.log);
        syncEmailLogToSupabase(result.log).catch(console.warn);
        refreshData();

        if (result.log.status === 'sent') {
          addToast(`Confirmation email sent to ${result.log.recipientEmail}`, 'success');
        } else if (result.log.status === 'preview') {
          addToast(
            `Confirmation email logged for ${result.log.recipientEmail} (Preview Mode)`,
            'success'
          );
        } else {
          addToast(
            `Confirmation email failed for ${result.log.recipientEmail}: ${result.error || 'Delivery error'}`,
            'error'
          );
        }

        return result.log;
      } finally {
        setSendingEmailOrderIds((prev) => prev.filter((id) => id !== order.id));
      }
    },
    [addToast, refreshData]
  );

  const resendOrderConfirmationEmail = useCallback(
    async (orderId: string): Promise<EmailNotificationLog | null> => {
      const targetOrder =
        orders.find((o) => o.id === orderId) ||
        StorageService.getOrders().find((o) => o.id === orderId);
      if (!targetOrder) {
        addToast(`Order #${orderId} was not found.`, 'error');
        return null;
      }
      return dispatchConfirmationEmail(targetOrder, 'manual-resend');
    },
    [orders, dispatchConfirmationEmail, addToast]
  );

  const sendTestConfirmationEmail = useCallback(
    async (recipientEmail: string): Promise<EmailNotificationLog | null> => {
      const cleanEmail = recipientEmail.trim().toLowerCase();
      if (!cleanEmail) {
        addToast('Please enter a recipient email address for the test email.', 'error');
        return null;
      }

      setIsSendingTestEmail(true);
      try {
        const latestContent = StorageService.getWebsiteContent();
        const result = await sendTestConfirmationEmailApi(
          cleanEmail,
          currentUser?.name || 'Atelier Admin Test',
          latestContent
        );
        StorageService.addEmailLog(result.log);
        syncEmailLogToSupabase(result.log).catch(console.warn);
        refreshData();

        if (result.log.status === 'sent') {
          addToast(
            `Live Resend test email sent to ${result.log.recipientEmail}${
              result.log.providerMessageId ? ` (ID: ${result.log.providerMessageId})` : ''
            }`,
            'success'
          );
        } else if (result.log.status === 'preview') {
          addToast(
            `Test email captured in Preview Mode for ${result.log.recipientEmail}`,
            'info'
          );
        } else {
          addToast(
            `Resend test failed: ${result.error || result.log.errorMessage || 'Check Resend domain or API key'}`,
            'error'
          );
        }

        return result.log;
      } finally {
        setIsSendingTestEmail(false);
      }
    },
    [addToast, currentUser?.name, refreshData]
  );

  const sendHelloWorldEmail = useCallback(
    async (recipientEmail: string, adminName?: string): Promise<EmailNotificationLog | null> => {
      const cleanEmail = recipientEmail.trim().toLowerCase();
      if (!cleanEmail) {
        addToast('Administrator email address is required to send a Hello World test.', 'error');
        return null;
      }

      setIsSendingHelloWorld(true);
      try {
        const latestContent = StorageService.getWebsiteContent();
        const result = await sendHelloWorldEmailApi(
          cleanEmail,
          adminName || currentUser?.name || 'Administrator',
          latestContent
        );
        StorageService.addEmailLog(result.log);
        syncEmailLogToSupabase(result.log).catch(console.warn);
        refreshData();

        if (result.log.status === 'sent') {
          addToast(
            `Hello World email sent to ${result.log.recipientEmail}${
              result.log.providerMessageId ? ` (ID: ${result.log.providerMessageId})` : ''
            }`,
            'success'
          );
        } else if (result.log.status === 'preview') {
          addToast(
            `Hello World email logged in Preview Mode for ${result.log.recipientEmail}`,
            'info'
          );
        } else {
          addToast(
            `Hello World email failed: ${result.error || result.log.errorMessage || 'Check Resend API key or domain'}`,
            'error'
          );
        }

        return result.log;
      } finally {
        setIsSendingHelloWorld(false);
      }
    },
    [addToast, currentUser?.name, refreshData]
  );

  const clearEmailLogs = useCallback(() => {
    StorageService.clearEmailLogs();
    clearEmailLogsInSupabase().catch(console.warn);
    refreshData();
    addToast('Email notification log cleared', 'info');
  }, [refreshData, addToast]);

  const updateOrderStatus = (orderId: string, status: OrderStatus) => {
    const previousOrder =
      orders.find((o) => o.id === orderId) ||
      StorageService.getOrders().find((o) => o.id === orderId);
    const wasAlreadyConfirmed = previousOrder?.orderStatus === 'confirmed';

    let updatedOrder = StorageService.updateOrderStatus(orderId, status);

    // If the order's email matches a registered Member account, link it automatically
    let matchedMember = updatedOrder
      ? StorageService.getCustomerAccounts().find(
          (acc) => acc.email.trim().toLowerCase() === updatedOrder!.customerEmail.trim().toLowerCase()
        )
      : undefined;

    if (updatedOrder && matchedMember) {
      const linked = StorageService.linkGuestOrdersToMember(
        updatedOrder.customerEmail,
        matchedMember.id,
        [],
        { source: 'admin-confirm' }
      );
      const refreshedMatch = linked.find((o) => o.id === orderId);
      if (refreshedMatch) {
        updatedOrder = refreshedMatch;
      }
    }

    refreshData();
    addToast(`Order #${orderId} marked as ${status}`, 'info');

    // Trigger automated confirmation email when order transitions to confirmed
    if (status === 'confirmed' && !wasAlreadyConfirmed && updatedOrder) {
      dispatchConfirmationEmail(updatedOrder, 'auto-confirm').catch((err) => {
        console.warn('Automated confirmation email dispatch warning:', err);
      });
    }

    if (isSupabaseConfigured()) {
      (async () => {
        let memberId = matchedMember?.id;
        if (!memberId && updatedOrder) {
          const remoteMember = await fetchCustomerFromSupabase(updatedOrder.customerEmail);
          if (remoteMember?.id) {
            memberId = remoteMember.id;
            StorageService.linkGuestOrdersToMember(updatedOrder.customerEmail, remoteMember.id, [], {
              source: 'admin-confirm',
            });
          }
        }

        const res = await updateOrderStatusInSupabase(
          orderId,
          status,
          updatedOrder || undefined,
          memberId ? { customerId: memberId } : undefined
        );
        if (!res.success && res.error) {
          addToast(`Supabase order sync warning: ${res.error}`, 'error');
        } else {
          refreshData();
        }
      })().catch((err) => {
        console.warn('Supabase status sync failed:', err);
      });
    }
  };

  const saveProduct = (prod: Product) => {
    StorageService.saveProduct(prod);
    refreshData();
    addToast(`Product "${prod.name}" updated`, 'success');
  };

  const deleteProduct = (id: string) => {
    StorageService.deleteProduct(id);
    refreshData();
    addToast('Product deleted', 'info');
  };

  const saveCategory = (cat: Category) => {
    StorageService.saveCategory(cat);
    refreshData();
    addToast(`Category "${cat.name}" updated`, 'success');
  };

  const deleteCategory = (id: string) => {
    StorageService.deleteCategory(id);
    refreshData();
    addToast('Category removed', 'info');
  };

  const saveContent = (newContent: WebsiteContent) => {
    StorageService.saveWebsiteContent(newContent);
    refreshData();
    addToast('Website content updated live', 'success');
  };

  return (
    <AppContext.Provider
      value={{
        currentRoute,
        navigate,
        products,
        categories,
        orders,
        conversionLogs,
        emailLogs,
        sendingEmailOrderIds,
        isSendingTestEmail,
        isSendingHelloWorld,
        content,
        testimonials,
        cart,
        cartCount,
        cartTotal,
        isCartOpen,
        setIsCartOpen,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        isCheckoutOpen,
        setIsCheckoutOpen,
        selectedProduct,
        setSelectedProduct,
        isProfileOpen,
        setIsProfileOpen,
        customerEmail,
        setCustomerEmail,
        customerName,
        setCustomerName,
        currentCustomer,
        userRole,
        syncCustomerAccount,
        loginCustomer,
        registerCustomer,
        updateCustomerProfile,
        logoutCustomer,
        currentUser,
        loginAdmin,
        logoutAdmin,
        toasts,
        addToast,
        removeToast,
        refreshData,
        submitOrder,
        updateOrderStatus,
        resendOrderConfirmationEmail,
        sendTestConfirmationEmail,
        sendHelloWorldEmail,
        clearEmailLogs,
        saveProduct,
        deleteProduct,
        saveCategory,
        deleteCategory,
        saveContent,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
