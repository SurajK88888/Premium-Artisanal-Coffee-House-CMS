import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Product, Category, Order, WebsiteContent, Testimonial, CartItem, AdminUser, OrderStatus, CustomerUser } from '../types';
import { StorageService } from '../services/storage';
import { syncOrderToSupabase } from '../services/supabase';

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
  loginCustomer: (email: string, pass: string) => { success: boolean; error?: string };
  registerCustomer: (data: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    deliveryAddress?: string;
  }) => { success: boolean; error?: string };
  updateCustomerProfile: (updates: Partial<CustomerUser>) => void;
  logoutCustomer: () => void;
  currentUser: AdminUser | null;
  loginAdmin: (email: string, pass: string) => { success: boolean; error?: string };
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
    window.addEventListener('aroma_storage_update', handleStorageUpdate);

    return () => {
      window.removeEventListener('hashchange', handleHash);
      window.removeEventListener('aroma_storage_update', handleStorageUpdate);
    };
  }, []);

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

  const loginAdmin = (email: string, pass: string) => {
    const res = StorageService.loginAdmin(email, pass);
    if (res.success && res.user) {
      setCurrentUser(res.user);
      navigate('admin');
      addToast('Welcome back, Atelier Manager', 'success');
      return { success: true };
    }
    return { success: false, error: res.error || 'Login failed' };
  };

  const logoutAdmin = () => {
    StorageService.logoutAdmin();
    setCurrentUser(null);
    navigate('home');
    addToast('Signed out of Admin Console', 'info');
  };

  const loginCustomer = (email: string, pass: string) => {
    const res = StorageService.loginCustomer(email, pass);
    if (res.success && res.user) {
      setCurrentCustomer(res.user);
      setCustomerEmail(res.user.email);
      setCustomerName(res.user.name);
      addToast(`Welcome back, ${res.user.name}!`, 'success');
      return { success: true };
    }
    return { success: false, error: res.error || 'Login failed' };
  };

  const registerCustomer = (data: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    deliveryAddress?: string;
  }) => {
    const res = StorageService.registerCustomer(data);
    if (res.success && res.user) {
      setCurrentCustomer(res.user);
      setCustomerEmail(res.user.email);
      setCustomerName(res.user.name);
      addToast(`Welcome to Aroma House, ${res.user.name}! +100 Welcome Points awarded!`, 'success');
      return { success: true };
    }
    return { success: false, error: res.error || 'Registration failed' };
  };

  const updateCustomerProfile = (updates: Partial<CustomerUser>) => {
    if (!currentCustomer) return;
    const updated = StorageService.updateCustomerProfile(currentCustomer.id, updates);
    if (updated) {
      setCurrentCustomer(updated);
      if (updated.email) setCustomerEmail(updated.email);
      if (updated.name) setCustomerName(updated.name);
      addToast('Profile preferences updated', 'success');
    }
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
    syncOrderToSupabase(newOrder).catch((err) => {
      console.warn('Supabase sync skipped/deferred:', err);
    });

    clearCart();
    setIsCheckoutOpen(false);
    refreshData();
    addToast(`Order #${newOrder.id} placed successfully! We are crafting your brew.`, 'success');
    return newOrder;
  };

  const updateOrderStatus = (orderId: string, status: OrderStatus) => {
    StorageService.updateOrderStatus(orderId, status);
    refreshData();
    addToast(`Order #${orderId} marked as ${status}`, 'info');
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
