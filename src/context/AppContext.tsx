import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Product, Category, Order, WebsiteContent, Testimonial, CartItem, AdminUser, OrderStatus, CustomerUser } from '../types';
import { StorageService, hashPassword, verifyPassword } from '../services/storage';
import {
  syncOrderToSupabase,
  fetchOrdersFromSupabase,
  updateOrderStatusInSupabase,
  subscribeToOrderUpdates,
  isSupabaseConfigured,
  syncCustomerToSupabase,
  fetchCustomerFromSupabase,
  syncAdminToSupabase,
  fetchAdminFromSupabase,
} from '../services/supabase';
import {
  validateRegistrationOnServer,
  validateLoginOnServer,
  validateAdminLoginOnServer,
  validateProfileOnServer,
} from '../services/validationApi';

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
  }) => Promise<{ success: boolean; error?: string; fieldErrors?: Record<string, string> }>;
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

  // Load and refresh state from StorageService
  const refreshData = () => {
    setProducts(StorageService.getProducts());
    setCategories(StorageService.getCategories());
    setOrders(StorageService.getOrders());
    setContent(StorageService.getWebsiteContent());
    setTestimonials(StorageService.getTestimonials());
    setCurrentUser(StorageService.getCurrentUser());
    setCurrentCustomer(StorageService.getCustomerSession());
  };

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

    // Sync latest orders from Supabase on mount and subscribe to live order status changes
    let unsubscribeRealtime = () => {};
    if (isSupabaseConfigured()) {
      fetchOrdersFromSupabase().catch((err) => {
        console.warn('Initial Supabase orders sync skipped:', err);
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

  // Re-sync orders from Supabase when entering Admin Console
  useEffect(() => {
    if (currentRoute === 'admin' && isSupabaseConfigured()) {
      fetchOrdersFromSupabase().catch((err) => {
        console.warn('Admin Supabase orders sync failed:', err);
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

  const addToast = (message: string, type: 'success' | 'info' | 'error' = 'success') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      removeToast(id);
    }, 4000);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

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
        setCurrentCustomer(user);
        setCustomerEmail(user.email);
        setCustomerName(user.name);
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
          setCurrentCustomer(localUser);
          setCustomerEmail(localUser.email);
          setCustomerName(localUser.name);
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
  }): Promise<{ success: boolean; error?: string; fieldErrors?: Record<string, string> }> => {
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

      // Persist account to Supabase `customers` and `profiles` tables
      if (isSupabaseConfigured()) {
        const synced = await syncCustomerToSupabase({
          ...res.user,
          password: passwordHash,
        });
        if (!synced) {
          console.warn('Customer created locally, but Supabase sync did not complete.');
        }
      }

      addToast(`Welcome to Aroma House, ${res.user.name}! +100 Welcome Points awarded!`, 'success');
      return { success: true };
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


  const logoutCustomer = () => {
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

    const newOrder = StorageService.createOrder({
      customerName: orderInfo.customerName,
      customerEmail: orderInfo.customerEmail,
      customerPhone: orderInfo.customerPhone,
      deliveryType: orderInfo.deliveryType,
      deliveryAddress: orderInfo.deliveryAddress,
      specialNotes: orderInfo.specialNotes,
      items: [...cart],
      totalAmount: Number(cartTotal.toFixed(2)),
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

  const updateOrderStatus = (orderId: string, status: OrderStatus) => {
    const updatedOrder = StorageService.updateOrderStatus(orderId, status);
    refreshData();
    addToast(`Order #${orderId} marked as ${status}`, 'info');

    if (isSupabaseConfigured()) {
      updateOrderStatusInSupabase(orderId, status, updatedOrder || undefined)
        .then((res) => {
          if (!res.success && res.error) {
            addToast(`Supabase order sync warning: ${res.error}`, 'error');
          }
        })
        .catch((err) => {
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
