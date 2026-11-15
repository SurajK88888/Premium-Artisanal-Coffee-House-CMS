import React, { useState, useEffect, useCallback } from 'react';
import {
  X,
  User,
  Coffee,
  ShoppingBag,
  Clock,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  Sparkles,
  Search,
  ChevronRight,
  MapPin,
  Flame,
  Award,
  RefreshCw,
  LogIn,
  UserPlus,
  LogOut,
  Lock,
  Phone,
  Gift,
  ArrowRight,
  ShieldCheck,
  Eye,
  EyeOff,
  Download,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Order, OrderStatus } from '../types';
import { MonthlySpendingChart } from './MonthlySpendingChart';
import { fetchCustomerOrders } from '../services/supabase';
import {
  CHECKOUT_GUEST_REGISTERED_EVENT,
  POST_REGISTRATION_SYNC_EVENT,
} from '../hooks/useCheckoutAccountSync';
import { useTaxCalculation, type OrderTaxSummary } from '../hooks/useTaxCalculation';
import { downloadOrderInvoicePdf } from '../utils/invoicePdf';
import {
  validateName,
  validateEmail,
  validatePhone,
  validatePassword,
  validateDeliveryAddress,
  validateLoginPayload,
  validateRegisterPayload,
  validateProfilePayload,
} from '../utils/validation';

export const CustomerProfileModal: React.FC = () => {
  const {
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
    addToCart,
    addToast,
    navigate,
    orders: globalOrders,
    content,
  } = useApp();

  const { calculateForOrder } = useTaxCalculation();

  // Authentication State
  const [authMode, setAuthMode] = useState<'signin' | 'signup' | 'guest'>('signin');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authPhone, setAuthPhone] = useState('');
  const [authAddress, setAuthAddress] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authFieldErrors, setAuthFieldErrors] = useState<Record<string, string>>({});
  const [authTouched, setAuthTouched] = useState<Record<string, boolean>>({});
  const [isSubmittingAuth, setIsSubmittingAuth] = useState(false);

  // Profile Tabs for logged in / guest state
  const [activeTab, setActiveTab] = useState<'history' | 'rewards' | 'preferences'>('history');
  const [emailInput, setEmailInput] = useState(currentCustomer?.email || customerEmail || 'claire.b@example.com');
  const [lookupEmailError, setLookupEmailError] = useState<string | null>(null);
  const [lookupEmailTouched, setLookupEmailTouched] = useState(false);
  const [customerOrders, setCustomerOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [downloadingPdfOrderId, setDownloadingPdfOrderId] = useState<string | null>(null);

  // Preferred Coffee settings
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [preferredRoast, setPreferredRoast] = useState<string>('Medium');
  const [preferredMethod, setPreferredMethod] = useState<string>('Pour-Over');
  const [profileFieldErrors, setProfileFieldErrors] = useState<Record<string, string>>({});
  const [profileTouched, setProfileTouched] = useState<Record<string, boolean>>({});
  const [profileFormError, setProfileFormError] = useState<string | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Guest-to-Member account conversion inside Guest Lookup
  const [showGuestConvertForm, setShowGuestConvertForm] = useState(false);
  const [guestConvertPassword, setGuestConvertPassword] = useState('');
  const [showGuestConvertPassword, setShowGuestConvertPassword] = useState(false);
  const [guestConvertError, setGuestConvertError] = useState<string | null>(null);
  const [guestConvertTouched, setGuestConvertTouched] = useState(false);
  const [isConvertingGuest, setIsConvertingGuest] = useState(false);

  // Sync profile data when customer changes
  useEffect(() => {
    if (currentCustomer) {
      setEmailInput(currentCustomer.email);
      setEditName(currentCustomer.name);
      setEditPhone(currentCustomer.phone || '');
      setEditAddress(currentCustomer.deliveryAddress || '');
      setPreferredRoast(currentCustomer.preferredRoast || 'Medium');
      setPreferredMethod(currentCustomer.preferredMethod || 'Pour-Over');
      setProfileFieldErrors({});
      setProfileTouched({});
      setProfileFormError(null);
      setLookupEmailError(null);
    } else {
      setEditName(customerName || 'Claire Beauchamp');
      setEmailInput(customerEmail || 'claire.b@example.com');
    }
  }, [currentCustomer, customerName, customerEmail]);

  // Track last loaded key so initial open / customer switch shows spinner while live updates refresh silently
  const lastLoadKeyRef = React.useRef<string | null>(null);

  // Load orders from Supabase / Storage
  const loadOrders = useCallback(async (emailToSearch: string, silent = false): Promise<Order[]> => {
    if (!silent) setIsLoading(true);
    try {
      const res = await fetchCustomerOrders(emailToSearch);
      setCustomerOrders(res.orders);
      if (res.orders.length > 0) {
        setExpandedOrderId((prev) =>
          prev && res.orders.some((o) => o.id === prev) ? prev : res.orders[0].id
        );
      } else {
        setExpandedOrderId(null);
      }
      return res.orders;
    } catch (e) {
      console.error('Failed to fetch orders', e);
      return [];
    } finally {
      if (!silent) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isProfileOpen) {
      lastLoadKeyRef.current = null;
      return;
    }
    const targetEmail = currentCustomer?.email || customerEmail || 'claire.b@example.com';
    const key = `${targetEmail.toLowerCase()}:${currentCustomer?.id || 'guest'}`;
    const isSameContext = lastLoadKeyRef.current === key;
    lastLoadKeyRef.current = key;
    loadOrders(targetEmail, isSameContext);
  }, [isProfileOpen, currentCustomer, customerEmail, loadOrders, globalOrders]);

  // Live poll & listen for checkout account sync while profile modal is open
  useEffect(() => {
    if (!isProfileOpen) return;
    if (!currentCustomer && authMode !== 'guest') return;

    const targetEmail = currentCustomer?.email || customerEmail;
    if (!targetEmail) return;

    const handleAccountSyncEvent = () => {
      loadOrders(targetEmail, true);
    };

    window.addEventListener(CHECKOUT_GUEST_REGISTERED_EVENT, handleAccountSyncEvent);
    window.addEventListener(POST_REGISTRATION_SYNC_EVENT, handleAccountSyncEvent);
    const intervalId = window.setInterval(() => {
      loadOrders(targetEmail, true);
    }, 5000);

    return () => {
      window.removeEventListener(CHECKOUT_GUEST_REGISTERED_EVENT, handleAccountSyncEvent);
      window.removeEventListener(POST_REGISTRATION_SYNC_EVENT, handleAccountSyncEvent);
      window.clearInterval(intervalId);
    };
  }, [isProfileOpen, currentCustomer, authMode, customerEmail, loadOrders]);

  if (!isProfileOpen) return null;

  const clearAuthValidation = () => {
    setAuthError(null);
    setAuthFieldErrors({});
    setAuthTouched({});
  };

  const runAuthFieldValidation = (
    field: 'name' | 'email' | 'password' | 'phone' | 'deliveryAddress',
    value: string,
    mode: 'signin' | 'signup' | 'guest' = authMode
  ): string | null => {
    switch (field) {
      case 'name':
        return validateName(value, true);
      case 'email':
        return validateEmail(value, true);
      case 'password':
        return validatePassword(value, { required: true, isLogin: mode === 'signin' });
      case 'phone':
        return validatePhone(value, false);
      case 'deliveryAddress':
        return validateDeliveryAddress(value, false);
      default:
        return null;
    }
  };

  const handleAuthFieldChange = (
    field: 'name' | 'email' | 'password' | 'phone' | 'deliveryAddress',
    value: string
  ) => {
    if (field === 'name') setAuthName(value);
    if (field === 'email') setAuthEmail(value);
    if (field === 'password') setAuthPassword(value);
    if (field === 'phone') setAuthPhone(value);
    if (field === 'deliveryAddress') setAuthAddress(value);

    setAuthError(null);
    setAuthTouched((prev) => ({ ...prev, [field]: true }));
    const err = runAuthFieldValidation(field, value);
    setAuthFieldErrors((prev) => {
      const next = { ...prev };
      if (err) {
        next[field] = err;
      } else {
        delete next[field];
      }
      return next;
    });
  };

  const handleAuthFieldBlur = (
    field: 'name' | 'email' | 'password' | 'phone' | 'deliveryAddress',
    value: string
  ) => {
    setAuthTouched((prev) => ({ ...prev, [field]: true }));
    const err = runAuthFieldValidation(field, value);
    setAuthFieldErrors((prev) => {
      const next = { ...prev };
      if (err) {
        next[field] = err;
      } else {
        delete next[field];
      }
      return next;
    });
  };

  const runProfileFieldValidation = (
    field: 'name' | 'email' | 'phone' | 'deliveryAddress',
    value: string
  ): string | null => {
    switch (field) {
      case 'name':
        return validateName(value, true);
      case 'email':
        return validateEmail(value, !currentCustomer);
      case 'phone':
        return validatePhone(value, false);
      case 'deliveryAddress':
        return validateDeliveryAddress(value, false);
      default:
        return null;
    }
  };

  const handleProfileFieldChange = (
    field: 'name' | 'email' | 'phone' | 'deliveryAddress',
    value: string
  ) => {
    if (field === 'name') setEditName(value);
    if (field === 'email') setEmailInput(value);
    if (field === 'phone') setEditPhone(value);
    if (field === 'deliveryAddress') setEditAddress(value);

    setProfileFormError(null);
    setProfileTouched((prev) => ({ ...prev, [field]: true }));
    const err = runProfileFieldValidation(field, value);
    setProfileFieldErrors((prev) => {
      const next = { ...prev };
      if (err) {
        next[field] = err;
      } else {
        delete next[field];
      }
      return next;
    });
  };

  const handleProfileFieldBlur = (
    field: 'name' | 'email' | 'phone' | 'deliveryAddress',
    value: string
  ) => {
    setProfileTouched((prev) => ({ ...prev, [field]: true }));
    const err = runProfileFieldValidation(field, value);
    setProfileFieldErrors((prev) => {
      const next = { ...prev };
      if (err) {
        next[field] = err;
      } else {
        delete next[field];
      }
      return next;
    });
  };

  // Handle Login
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    const validation = validateLoginPayload({ email: authEmail, password: authPassword });
    if (!validation.valid) {
      setAuthTouched({ email: true, password: true });
      setAuthFieldErrors(validation.errors);
      setAuthError(Object.values(validation.errors)[0] || 'Please enter a valid email and password.');
      return;
    }

    setIsSubmittingAuth(true);

    try {
      const res = await loginCustomer(authEmail, authPassword);
      setIsSubmittingAuth(false);
      if (!res.success) {
        setAuthError(res.error || 'Authentication failed');
        if (res.fieldErrors) {
          setAuthFieldErrors(res.fieldErrors);
          const touched: Record<string, boolean> = {};
          Object.keys(res.fieldErrors).forEach((k) => {
            touched[k] = true;
          });
          setAuthTouched((prev) => ({ ...prev, ...touched }));
        }
      } else {
        setAuthEmail('');
        setAuthPassword('');
        clearAuthValidation();
        setActiveTab('history');
      }
    } catch (err: any) {
      setIsSubmittingAuth(false);
      setAuthError(err?.message || 'Login failed');
    }
  };

  // Handle Register
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    const validation = validateRegisterPayload({
      name: authName,
      email: authEmail,
      password: authPassword,
      phone: authPhone,
      deliveryAddress: authAddress,
    });
    if (!validation.valid) {
      setAuthTouched({
        name: true,
        email: true,
        password: true,
        phone: true,
        deliveryAddress: true,
      });
      setAuthFieldErrors(validation.errors);
      setAuthError(Object.values(validation.errors)[0] || 'Please fix the highlighted fields.');
      return;
    }

    setIsSubmittingAuth(true);

    try {
      const registeredEmail = authEmail.trim().toLowerCase();
      const res = await registerCustomer({
        name: authName,
        email: authEmail,
        password: authPassword,
        phone: authPhone,
        deliveryAddress: authAddress,
      });
      setIsSubmittingAuth(false);
      if (!res.success) {
        setAuthError(res.error || 'Registration failed');
        if (res.fieldErrors) {
          setAuthFieldErrors(res.fieldErrors);
          const touched: Record<string, boolean> = {};
          Object.keys(res.fieldErrors).forEach((k) => {
            touched[k] = true;
          });
          setAuthTouched((prev) => ({ ...prev, ...touched }));
        }
      } else {
        setAuthEmail('');
        setAuthPassword('');
        setAuthName('');
        setAuthPhone('');
        setAuthAddress('');
        clearAuthValidation();
        const linkedOrders = await loadOrders(registeredEmail, true);
        const hasLinkedOrders =
          linkedOrders.length > 0 ||
          globalOrders.some((o) => o.customerEmail.toLowerCase() === registeredEmail);
        setActiveTab(hasLinkedOrders ? 'history' : 'rewards');
      }
    } catch (err: any) {
      setIsSubmittingAuth(false);
      setAuthError(err?.message || 'Registration failed');
    }
  };

  // Quick autofill sample customer
  const fillSampleCustomer = () => {
    setAuthEmail('claire.b@example.com');
    setAuthPassword('customer123');
    clearAuthValidation();
  };

  // Handle search email for guest lookup
  const handleSearchEmail = (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateEmail(emailInput, true);
    setLookupEmailTouched(true);
    setLookupEmailError(err);
    if (err) {
      return;
    }
    const cleanEmail = emailInput.trim().toLowerCase();
    setCustomerEmail(cleanEmail);
    loadOrders(cleanEmail);
    addToast(`Retrieved order history for ${cleanEmail}`, 'info');
  };

  const handleSaveProfile = async () => {
    setProfileFormError(null);
    const validation = validateProfilePayload({
      name: editName,
      phone: editPhone,
      deliveryAddress: editAddress,
      preferredRoast,
      preferredMethod,
    });

    const errors: Record<string, string> = { ...validation.errors };
    if (!currentCustomer) {
      const emailErr = validateEmail(emailInput, true);
      if (emailErr) errors.email = emailErr;
    }

    if (Object.keys(errors).length > 0) {
      setProfileTouched({ name: true, email: true, phone: true, deliveryAddress: true });
      setProfileFieldErrors(errors);
      setProfileFormError(Object.values(errors)[0] || 'Please fix the highlighted profile fields.');
      return;
    }

    if (currentCustomer) {
      setIsSavingProfile(true);
      const res = await updateCustomerProfile({
        name: validation.sanitized.name,
        phone: validation.sanitized.phone,
        deliveryAddress: validation.sanitized.deliveryAddress,
        preferredRoast: validation.sanitized.preferredRoast as 'Light' | 'Medium' | 'Dark',
        preferredMethod: validation.sanitized.preferredMethod as 'Pour-Over' | 'Espresso' | 'ColdDrip' | 'Cortado',
      });
      setIsSavingProfile(false);
      if (!res.success) {
        setProfileFormError(res.error || 'Failed to update profile.');
        if (res.fieldErrors) {
          setProfileFieldErrors(res.fieldErrors);
          const touched: Record<string, boolean> = {};
          Object.keys(res.fieldErrors).forEach((k) => {
            touched[k] = true;
          });
          setProfileTouched((prev) => ({ ...prev, ...touched }));
        }
      } else {
        setProfileFieldErrors({});
        setProfileFormError(null);
      }
    } else {
      setCustomerName(validation.sanitized.name);
      setCustomerEmail(emailInput.trim().toLowerCase());
      setProfileFieldErrors({});
      setProfileFormError(null);
      addToast('Preferences saved locally', 'success');
    }
  };

  const handleReorder = (order: Order) => {
    order.items.forEach((item) => {
      addToCart(item.product, item.quantity, item.size, item.temperature, item.specialNotes);
    });
    setIsProfileOpen(false);
    addToast(`Reordered ${order.items.length} items from Order #${order.id}`, 'success');
  };

  const handleDownloadOrderPdf = (order: Order, precomputedTax?: OrderTaxSummary) => {
    if (downloadingPdfOrderId) return;
    setDownloadingPdfOrderId(order.id);
    try {
      const taxSummary = precomputedTax ?? calculateForOrder(order);
      const result = downloadOrderInvoicePdf(order, content, { taxSummary });
      addToast(`Downloaded PDF invoice ${result.invoiceNumber}`, 'success');
    } catch (err: any) {
      console.error('Customer order PDF invoice download error:', err);
      addToast('Could not generate PDF invoice right now. Please try again.', 'error');
    } finally {
      setDownloadingPdfOrderId(null);
    }
  };

  const handleConvertGuestOrderToAccount = async (e: React.FormEvent, sourceOrder: Order) => {
    e.preventDefault();
    setGuestConvertTouched(true);
    const passErr = validatePassword(guestConvertPassword, { required: true, isLogin: false });
    if (passErr) {
      setGuestConvertError(passErr);
      return;
    }
    setGuestConvertError(null);

    setIsConvertingGuest(true);
    try {
      const res = await registerCustomer({
        name: sourceOrder.customerName,
        email: sourceOrder.customerEmail,
        password: guestConvertPassword.trim(),
        phone: sourceOrder.customerPhone,
        deliveryAddress: sourceOrder.deliveryAddress,
        sourceOrderId: sourceOrder.id,
      });
      setIsConvertingGuest(false);
      if (!res.success) {
        setGuestConvertError(
          res.fieldErrors?.password ||
            res.fieldErrors?.email ||
            res.error ||
            'Could not create member account.'
        );
      } else {
        setShowGuestConvertForm(false);
        setGuestConvertPassword('');
        setGuestConvertTouched(false);
        setActiveTab('history');
        await loadOrders(sourceOrder.customerEmail, true);
      }
    } catch (err: any) {
      setIsConvertingGuest(false);
      setGuestConvertError(err?.message || 'Registration failed. Please try again.');
    }
  };

  const filteredOrders = customerOrders.filter((order) => {
    if (statusFilter === 'all') return true;
    return order.orderStatus === statusFilter;
  });

  const getStatusStep = (status: OrderStatus) => {
    switch (status) {
      case 'pending':
        return 1;
      case 'confirmed':
        return 2;
      case 'preparing':
        return 3;
      case 'completed':
        return 4;
      case 'cancelled':
        return 0;
      default:
        return 1;
    }
  };

  const getStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case 'completed':
        return {
          label: 'Completed · Delivered / Picked Up',
          classes: 'bg-emerald-950/80 text-emerald-400 border-emerald-500/40',
          dot: 'bg-emerald-400',
        };
      case 'preparing':
        return {
          label: 'Brewing on Espresso Bar',
          classes: 'bg-amber-950/80 text-amber-300 border-amber-500/40 animate-pulse',
          dot: 'bg-amber-400',
        };
      case 'confirmed':
        return {
          label: 'Confirmed · In Queue',
          classes: 'bg-blue-950/80 text-blue-300 border-blue-500/40',
          dot: 'bg-blue-400',
        };
      case 'pending':
        return {
          label: 'Received · Awaiting Barista',
          classes: 'bg-stone-900/80 text-[#D9C5AE] border-[#D6A66A]/30',
          dot: 'bg-[#D6A66A]',
        };
      case 'cancelled':
        return {
          label: 'Order Cancelled',
          classes: 'bg-rose-950/80 text-rose-300 border-rose-500/40',
          dot: 'bg-rose-400',
        };
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/85 backdrop-blur-md animate-in fade-in duration-200"
      onClick={() => setIsProfileOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-4xl glass-panel rounded-3xl overflow-hidden border border-[#D6A66A]/30 shadow-2xl max-h-[92vh] flex flex-col animate-in zoom-in-95 duration-200 text-left"
      >
        {/* Top Header */}
        <div className="p-6 border-b border-[#D6A66A]/15 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full glass-card border border-[#D6A66A]/35 flex items-center justify-center text-[#D6A66A] font-bold text-sm shadow-inner">
              {currentCustomer ? (
                <span>{currentCustomer.name.charAt(0).toUpperCase()}</span>
              ) : (
                <User className="w-5 h-5 text-[#D6A66A]" />
              )}
            </div>
            <div>
              <h3 className="font-serif text-xl sm:text-2xl text-[#F5EFE6] font-medium flex items-center gap-2">
                <span>{currentCustomer ? currentCustomer.name : 'Customer Atelier'}</span>
                {currentCustomer && (
                  <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-[#D6A66A]/20 text-[#D6A66A] border border-[#D6A66A]/30">
                    {currentCustomer.memberTier}
                  </span>
                )}
              </h3>
              <div className="flex items-center gap-2 text-[11px] font-mono text-[#D9C5AE]/70">
                {currentCustomer ? (
                  <>
                    <span className="text-[#D6A66A]">{currentCustomer.email}</span>
                    <span aria-hidden="true" className="text-[#76513C]">·</span>
                    <span className="text-amber-300 font-semibold">⭐ {currentCustomer.loyaltyPoints} Beans</span>
                  </>
                ) : (
                  <span>Sign in to access your saved orders, rewards, and preferences</span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {currentCustomer && (
              <button
                onClick={logoutCustomer}
                title="Sign out of customer account"
                className="px-3 py-1.5 text-xs text-[#D9C5AE]/70 hover:text-rose-400 hover:bg-rose-950/40 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer font-mono"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            )}

            <button
              onClick={() => loadOrders(emailInput)}
              title="Refresh order status from Supabase"
              className="p-2 text-[#D9C5AE] hover:text-[#D6A66A] rounded-full transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>

            <button
              onClick={() => setIsProfileOpen(false)}
              aria-label="Close"
              className="p-2 text-[#D9C5AE] hover:text-[#D6A66A] rounded-full transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* AUTH SCREEN FOR NON-LOGGED-IN USERS (unless they switched to guest order lookup) */}
        {!currentCustomer && authMode !== 'guest' ? (
          <div className="p-6 sm:p-10 overflow-y-auto flex-1 space-y-6">
            {/* Auth Mode Toggle */}
            <div className="flex items-center justify-center p-1 bg-[#180D09]/80 rounded-2xl border border-[#D6A66A]/20 max-w-md mx-auto">
              <button
                onClick={() => {
                  setAuthMode('signin');
                  clearAuthValidation();
                }}
                className={`flex-1 py-2 text-xs font-mono uppercase tracking-wider rounded-xl transition-all cursor-pointer ${
                  authMode === 'signin'
                    ? 'bg-[#D6A66A] text-[#180D09] font-bold shadow-md'
                    : 'text-[#D9C5AE] hover:text-[#F5EFE6]'
                }`}
              >
                Sign In
              </button>
              <button
                onClick={() => {
                  setAuthMode('signup');
                  clearAuthValidation();
                }}
                className={`flex-1 py-2 text-xs font-mono uppercase tracking-wider rounded-xl transition-all cursor-pointer ${
                  authMode === 'signup'
                    ? 'bg-[#D6A66A] text-[#180D09] font-bold shadow-md'
                    : 'text-[#D9C5AE] hover:text-[#F5EFE6]'
                }`}
              >
                Create Account
              </button>
            </div>

            {/* Error Message if any */}
            {authError && (
              <div className="max-w-md mx-auto p-3.5 bg-rose-950/60 border border-rose-500/40 rounded-xl text-rose-300 text-xs flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                  <span>{authError}</span>
                </div>
                {authMode === 'signup' &&
                  (authError.toLowerCase().includes('already registered') ||
                    authError.toLowerCase().includes('already exists')) && (
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode('signin');
                        clearAuthValidation();
                      }}
                      className="text-[11px] font-mono underline text-[#D6A66A] hover:text-[#F5EFE6] whitespace-nowrap cursor-pointer"
                    >
                      Sign In
                    </button>
                  )}
              </div>
            )}

            {/* SIGN IN FORM */}
            {authMode === 'signin' && (
              <form noValidate onSubmit={handleLoginSubmit} className="max-w-md mx-auto glass-card p-6 rounded-2xl border border-[#D6A66A]/25 space-y-4">
                <div className="text-center space-y-1 pb-2">
                  <h4 className="font-serif text-xl text-[#F5EFE6]">Welcome Back to Atelier</h4>
                  <p className="text-xs text-[#D9C5AE]/70 font-light">
                    Enter your email and password to access your coffee rewards and live order history.
                  </p>
                </div>

                <div>
                  <label htmlFor="signin-email" className="block text-[11px] font-mono text-[#D9C5AE] mb-1.5">
                    Customer Email *
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#D6A66A]/60 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="signin-email"
                      type="email"
                      placeholder="e.g. claire.b@example.com"
                      value={authEmail}
                      onChange={(e) => handleAuthFieldChange('email', e.target.value)}
                      onBlur={(e) => handleAuthFieldBlur('email', e.target.value)}
                      aria-invalid={Boolean(authTouched.email && authFieldErrors.email)}
                      aria-describedby={authTouched.email && authFieldErrors.email ? 'signin-email-err' : undefined}
                      className={`w-full text-xs pl-9 pr-3.5 py-2.5 bg-[#180D09]/80 border rounded-xl text-[#F5EFE6] focus:outline-none transition-colors ${
                        authTouched.email && authFieldErrors.email
                          ? 'border-rose-500/80 focus:border-rose-400'
                          : 'border-[#D6A66A]/25 focus:border-[#D6A66A]'
                      }`}
                    />
                  </div>
                  {authTouched.email && authFieldErrors.email && (
                    <p id="signin-email-err" role="alert" className="mt-1 text-[11px] text-rose-400 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{authFieldErrors.email}</span>
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="signin-password" className="block text-[11px] font-mono text-[#D9C5AE] mb-1.5">
                    Account Password *
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#D6A66A]/60 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="signin-password"
                      type="password"
                      placeholder="••••••••"
                      value={authPassword}
                      onChange={(e) => handleAuthFieldChange('password', e.target.value)}
                      onBlur={(e) => handleAuthFieldBlur('password', e.target.value)}
                      aria-invalid={Boolean(authTouched.password && authFieldErrors.password)}
                      aria-describedby={authTouched.password && authFieldErrors.password ? 'signin-password-err' : undefined}
                      className={`w-full text-xs pl-9 pr-3.5 py-2.5 bg-[#180D09]/80 border rounded-xl text-[#F5EFE6] focus:outline-none transition-colors ${
                        authTouched.password && authFieldErrors.password
                          ? 'border-rose-500/80 focus:border-rose-400'
                          : 'border-[#D6A66A]/25 focus:border-[#D6A66A]'
                      }`}
                    />
                  </div>
                  {authTouched.password && authFieldErrors.password && (
                    <p id="signin-password-err" role="alert" className="mt-1 text-[11px] text-rose-400 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{authFieldErrors.password}</span>
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingAuth}
                  className="w-full py-3 text-xs uppercase tracking-wider font-semibold text-[#180D09] bg-[#D6A66A] hover:bg-[#c99557] rounded-xl transition-all cursor-pointer shadow-lg active:scale-98 flex items-center justify-center gap-2 mt-4"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{isSubmittingAuth ? 'Authenticating...' : 'Sign In to Member Portal'}</span>
                </button>

                {/* Quick Autofill Helper for Sample Account */}
                <div className="pt-3 border-t border-[#D6A66A]/15 text-center space-y-2">
                  <button
                    type="button"
                    onClick={fillSampleCustomer}
                    className="text-[11px] font-mono text-[#D6A66A] hover:underline cursor-pointer"
                  >
                    Auto-fill demo member (claire.b@example.com)
                  </button>
                  <div>
                    <button
                      type="button"
                      onClick={() => {
                        clearAuthValidation();
                        setAuthMode('guest');
                      }}
                      className="text-xs text-[#D9C5AE]/70 hover:text-[#D6A66A] transition-colors cursor-pointer"
                    >
                      Just want to track a guest order? <span className="underline">Guest Lookup</span>
                    </button>
                  </div>
                </div>
              </form>
            )}

            {/* SIGN UP FORM */}
            {authMode === 'signup' && (
              <form noValidate onSubmit={handleRegisterSubmit} className="max-w-md mx-auto glass-card p-6 rounded-2xl border border-[#D6A66A]/25 space-y-3.5">
                <div className="text-center space-y-1 pb-1">
                  <h4 className="font-serif text-xl text-[#F5EFE6]">Join Aroma House Atelier</h4>
                  <p className="text-xs text-[#D9C5AE]/70 font-light">
                    Create an account to save your favorite roasts, get live brew tracking, and earn beans.
                  </p>
                </div>

                {/* Welcome Perk Callout */}
                <div className="p-3 bg-[#D6A66A]/10 border border-[#D6A66A]/30 rounded-xl text-[11px] text-[#D9C5AE] flex items-center gap-2.5">
                  <Gift className="w-4 h-4 text-[#D6A66A] shrink-0" />
                  <span>
                    <strong>Member Bonus:</strong> Join today and automatically receive <span className="text-[#D6A66A] font-semibold">+100 Welcome Beans</span>!
                  </span>
                </div>

                <div>
                  <label htmlFor="signup-name" className="block text-[11px] font-mono text-[#D9C5AE] mb-1">
                    Full Name *
                  </label>
                  <input
                    id="signup-name"
                    type="text"
                    placeholder="e.g. Julian Vance"
                    value={authName}
                    onChange={(e) => handleAuthFieldChange('name', e.target.value)}
                    onBlur={(e) => handleAuthFieldBlur('name', e.target.value)}
                    aria-invalid={Boolean(authTouched.name && authFieldErrors.name)}
                    aria-describedby={authTouched.name && authFieldErrors.name ? 'signup-name-err' : undefined}
                    className={`w-full text-xs px-3.5 py-2.5 bg-[#180D09]/80 border rounded-xl text-[#F5EFE6] focus:outline-none transition-colors ${
                      authTouched.name && authFieldErrors.name
                        ? 'border-rose-500/80 focus:border-rose-400'
                        : 'border-[#D6A66A]/25 focus:border-[#D6A66A]'
                    }`}
                  />
                  {authTouched.name && authFieldErrors.name && (
                    <p id="signup-name-err" role="alert" className="mt-1 text-[11px] text-rose-400 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{authFieldErrors.name}</span>
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="signup-email" className="block text-[11px] font-mono text-[#D9C5AE] mb-1">
                    Email Address *
                  </label>
                  <input
                    id="signup-email"
                    type="email"
                    placeholder="e.g. julian@example.com"
                    value={authEmail}
                    onChange={(e) => handleAuthFieldChange('email', e.target.value)}
                    onBlur={(e) => handleAuthFieldBlur('email', e.target.value)}
                    aria-invalid={Boolean(authTouched.email && authFieldErrors.email)}
                    aria-describedby={authTouched.email && authFieldErrors.email ? 'signup-email-err' : undefined}
                    className={`w-full text-xs px-3.5 py-2.5 bg-[#180D09]/80 border rounded-xl text-[#F5EFE6] focus:outline-none transition-colors ${
                      authTouched.email && authFieldErrors.email
                        ? 'border-rose-500/80 focus:border-rose-400'
                        : 'border-[#D6A66A]/25 focus:border-[#D6A66A]'
                    }`}
                  />
                  {authTouched.email && authFieldErrors.email && (
                    <p id="signup-email-err" role="alert" className="mt-1 text-[11px] text-rose-400 flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{authFieldErrors.email}</span>
                      </span>
                      {(authFieldErrors.email.toLowerCase().includes('already registered') ||
                        authFieldErrors.email.toLowerCase().includes('already exists')) && (
                        <button
                          type="button"
                          onClick={() => {
                            setAuthMode('signin');
                            clearAuthValidation();
                          }}
                          className="font-mono underline text-[#D6A66A] hover:text-[#F5EFE6] whitespace-nowrap cursor-pointer"
                        >
                          Sign In Instead
                        </button>
                      )}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="signup-password" className="block text-[11px] font-mono text-[#D9C5AE] mb-1">
                    Password (min. 6 characters) *
                  </label>
                  <input
                    id="signup-password"
                    type="password"
                    placeholder="Create a secure password"
                    value={authPassword}
                    onChange={(e) => handleAuthFieldChange('password', e.target.value)}
                    onBlur={(e) => handleAuthFieldBlur('password', e.target.value)}
                    aria-invalid={Boolean(authTouched.password && authFieldErrors.password)}
                    aria-describedby={authTouched.password && authFieldErrors.password ? 'signup-password-err' : undefined}
                    className={`w-full text-xs px-3.5 py-2.5 bg-[#180D09]/80 border rounded-xl text-[#F5EFE6] focus:outline-none transition-colors ${
                      authTouched.password && authFieldErrors.password
                        ? 'border-rose-500/80 focus:border-rose-400'
                        : 'border-[#D6A66A]/25 focus:border-[#D6A66A]'
                    }`}
                  />
                  {authTouched.password && authFieldErrors.password && (
                    <p id="signup-password-err" role="alert" className="mt-1 text-[11px] text-rose-400 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{authFieldErrors.password}</span>
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label htmlFor="signup-phone" className="block text-[11px] font-mono text-[#D9C5AE] mb-1">
                      Phone (Optional)
                    </label>
                    <input
                      id="signup-phone"
                      type="tel"
                      placeholder="+1 (555) 000-0000"
                      value={authPhone}
                      onChange={(e) => handleAuthFieldChange('phone', e.target.value)}
                      onBlur={(e) => handleAuthFieldBlur('phone', e.target.value)}
                      aria-invalid={Boolean(authTouched.phone && authFieldErrors.phone)}
                      aria-describedby={authTouched.phone && authFieldErrors.phone ? 'signup-phone-err' : undefined}
                      className={`w-full text-xs px-3.5 py-2 bg-[#180D09]/80 border rounded-xl text-[#F5EFE6] focus:outline-none transition-colors ${
                        authTouched.phone && authFieldErrors.phone
                          ? 'border-rose-500/80 focus:border-rose-400'
                          : 'border-[#D6A66A]/25 focus:border-[#D6A66A]'
                      }`}
                    />
                    {authTouched.phone && authFieldErrors.phone && (
                      <p id="signup-phone-err" role="alert" className="mt-1 text-[11px] text-rose-400 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{authFieldErrors.phone}</span>
                      </p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="signup-address" className="block text-[11px] font-mono text-[#D9C5AE] mb-1">
                      Delivery Address
                    </label>
                    <input
                      id="signup-address"
                      type="text"
                      placeholder="e.g. 742 Evergreen Terr"
                      value={authAddress}
                      onChange={(e) => handleAuthFieldChange('deliveryAddress', e.target.value)}
                      onBlur={(e) => handleAuthFieldBlur('deliveryAddress', e.target.value)}
                      aria-invalid={Boolean(authTouched.deliveryAddress && authFieldErrors.deliveryAddress)}
                      aria-describedby={
                        authTouched.deliveryAddress && authFieldErrors.deliveryAddress ? 'signup-address-err' : undefined
                      }
                      className={`w-full text-xs px-3.5 py-2 bg-[#180D09]/80 border rounded-xl text-[#F5EFE6] focus:outline-none transition-colors ${
                        authTouched.deliveryAddress && authFieldErrors.deliveryAddress
                          ? 'border-rose-500/80 focus:border-rose-400'
                          : 'border-[#D6A66A]/25 focus:border-[#D6A66A]'
                      }`}
                    />
                    {authTouched.deliveryAddress && authFieldErrors.deliveryAddress && (
                      <p id="signup-address-err" role="alert" className="mt-1 text-[11px] text-rose-400 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{authFieldErrors.deliveryAddress}</span>
                      </p>
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingAuth}
                  className="w-full py-3 text-xs uppercase tracking-wider font-semibold text-[#180D09] bg-[#D6A66A] hover:bg-[#c99557] rounded-xl transition-all cursor-pointer shadow-lg active:scale-98 flex items-center justify-center gap-2 mt-4"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{isSubmittingAuth ? 'Creating Account...' : 'Create Account & Claim 100 Beans'}</span>
                </button>

                <div className="pt-2 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      clearAuthValidation();
                      setAuthMode('guest');
                    }}
                    className="text-xs text-[#D9C5AE]/70 hover:text-[#D6A66A] transition-colors cursor-pointer"
                  >
                    Prefer to order as a guest? <span className="underline">Guest Lookup</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        ) : (
          /* LOGGED IN MEMBER PORTAL / GUEST LOOKUP INTERFACE */
          <>
            {/* Sub-header Navigation Tabs & Supabase Connection Status */}
            <div className="px-6 py-3 bg-[#24150F]/60 border-b border-[#D6A66A]/10 flex flex-wrap items-center justify-between gap-4 font-mono text-xs">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setActiveTab('history')}
                  className={`px-3 py-1.5 rounded-lg uppercase tracking-wider transition-all cursor-pointer ${
                    activeTab === 'history'
                      ? 'bg-[#D6A66A] text-[#180D09] font-bold shadow-sm'
                      : 'text-[#D9C5AE] hover:text-[#F5EFE6]'
                  }`}
                >
                  Past Orders ({customerOrders.length})
                </button>
                <button
                  onClick={() => setActiveTab('rewards')}
                  className={`px-3 py-1.5 rounded-lg uppercase tracking-wider transition-all cursor-pointer ${
                    activeTab === 'rewards'
                      ? 'bg-[#D6A66A] text-[#180D09] font-bold shadow-sm'
                      : 'text-[#D9C5AE] hover:text-[#F5EFE6]'
                  }`}
                >
                  Loyalty & Beans
                </button>
                <button
                  onClick={() => setActiveTab('preferences')}
                  className={`px-3 py-1.5 rounded-lg uppercase tracking-wider transition-all cursor-pointer ${
                    activeTab === 'preferences'
                      ? 'bg-[#D6A66A] text-[#180D09] font-bold shadow-sm'
                      : 'text-[#D9C5AE] hover:text-[#F5EFE6]'
                  }`}
                >
                  Saved Profile
                </button>
              </div>

              {/* Guest Sign-In Toggle */}
              {!currentCustomer && (
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setAuthMode('signin')}
                    className="text-xs text-[#D6A66A] hover:underline cursor-pointer flex items-center gap-1 font-mono"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Member Sign In</span>
                  </button>
                </div>
              )}
            </div>

            {/* Body Content */}
            <div className="p-6 sm:p-8 overflow-y-auto flex-1 space-y-6">
              {/* TAB 1: ORDER HISTORY */}
              {activeTab === 'history' && (
                <div className="space-y-6">
                  {/* Email Lookup Bar (Available to search or switch view) */}
                  <div className="space-y-1.5">
                    <form
                      noValidate
                      onSubmit={handleSearchEmail}
                      className={`glass-card p-3 rounded-2xl border flex flex-col sm:flex-row items-center gap-3 justify-between transition-colors ${
                        lookupEmailTouched && lookupEmailError ? 'border-rose-500/80' : 'border-[#D6A66A]/20'
                      }`}
                    >
                      <div className="flex items-center gap-2 w-full sm:w-auto flex-1">
                        <Search className="w-4 h-4 text-[#D9C5AE]/50 shrink-0 ml-2" />
                        <input
                          type="email"
                          value={emailInput}
                          onChange={(e) => {
                            const val = e.target.value;
                            setEmailInput(val);
                            setLookupEmailTouched(true);
                            setLookupEmailError(validateEmail(val, true));
                          }}
                          onBlur={(e) => {
                            setLookupEmailTouched(true);
                            setLookupEmailError(validateEmail(e.target.value, true));
                          }}
                          aria-invalid={Boolean(lookupEmailTouched && lookupEmailError)}
                          aria-describedby={lookupEmailTouched && lookupEmailError ? 'lookup-email-err' : undefined}
                          placeholder="Search customer email..."
                          className="w-full text-xs px-2 py-1.5 bg-transparent text-[#F5EFE6] placeholder-[#D9C5AE]/40 focus:outline-none"
                        />
                      </div>

                      <div className="flex items-center gap-2 w-full sm:w-auto">
                        {/* Status Filter */}
                        <select
                          value={statusFilter}
                          onChange={(e) => setStatusFilter(e.target.value)}
                          className="text-xs px-2.5 py-1.5 bg-[#24150F] border border-[#D6A66A]/20 rounded-lg text-[#F5EFE6] focus:outline-none focus:border-[#D6A66A] cursor-pointer"
                        >
                          <option value="all">All Statuses</option>
                          <option value="pending">Pending</option>
                          <option value="confirmed">Confirmed</option>
                          <option value="preparing">Brewing / Preparing</option>
                          <option value="completed">Completed</option>
                        </select>

                        <button
                          type="submit"
                          className="px-4 py-1.5 text-xs uppercase tracking-wider font-semibold text-[#180D09] bg-[#D6A66A] hover:bg-[#c99557] rounded-lg transition-all cursor-pointer whitespace-nowrap"
                        >
                          Search Orders
                        </button>
                      </div>
                    </form>
                    {lookupEmailTouched && lookupEmailError && (
                      <p id="lookup-email-err" role="alert" className="px-2 text-[11px] text-rose-400 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{lookupEmailError}</span>
                      </p>
                    )}
                  </div>

                  {/* Highlighted Guest-to-Member Conversion Banner when viewing guest orders */}
                  {!currentCustomer && customerOrders.length > 0 && (
                    <div className="p-5 rounded-2xl bg-[#D6A66A]/15 border-2 border-[#D6A66A] shadow-[0_0_25px_rgba(214,166,106,0.18)] space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 text-[#D6A66A] font-semibold text-sm">
                            <UserPlus className="w-4 h-4 shrink-0" />
                            <span>Save Your Order Details as a Permanent Member Account</span>
                          </div>
                          <p className="text-xs text-[#F5EFE6]/85 font-light">
                            Join using <span className="font-mono text-[#D6A66A]">{customerOrders[0].customerEmail}</span> to unlock Eco Delivery, earn +100 Welcome Beans, and keep your order history synced.
                          </p>
                        </div>

                        {!showGuestConvertForm && (
                          <button
                            type="button"
                            onClick={() => {
                              setShowGuestConvertForm(true);
                              setGuestConvertError(null);
                            }}
                            className="px-4 py-2.5 text-xs uppercase tracking-wider font-bold text-[#180D09] bg-[#D6A66A] hover:bg-[#c99557] rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ring-2 ring-[#D6A66A]/40"
                          >
                            <UserPlus className="w-4 h-4" />
                            <span>Create Account With Order Details</span>
                          </button>
                        )}
                      </div>

                      {showGuestConvertForm && (
                        <form
                          noValidate
                          onSubmit={(e) => handleConvertGuestOrderToAccount(e, customerOrders[0])}
                          className="pt-3 border-t border-[#D6A66A]/25 space-y-3"
                        >
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-2.5 rounded-xl bg-[#180D09]/70 border border-[#D6A66A]/20 text-[11px] font-mono text-[#D9C5AE]">
                            <div className="truncate">
                              <span className="text-[#D9C5AE]/60">Name: </span>
                              <span className="text-[#F5EFE6]">{customerOrders[0].customerName}</span>
                            </div>
                            <div className="truncate">
                              <span className="text-[#D9C5AE]/60">Email: </span>
                              <span className="text-[#F5EFE6]">{customerOrders[0].customerEmail}</span>
                            </div>
                            <div className="truncate">
                              <span className="text-[#D9C5AE]/60">Phone: </span>
                              <span className="text-[#F5EFE6]">{customerOrders[0].customerPhone}</span>
                            </div>
                          </div>

                          <div className="flex flex-col sm:flex-row gap-2">
                            <div className="relative flex-1">
                              <input
                                type={showGuestConvertPassword ? 'text' : 'password'}
                                placeholder="Choose password (min. 6 characters)"
                                value={guestConvertPassword}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setGuestConvertPassword(val);
                                  setGuestConvertTouched(true);
                                  setGuestConvertError(validatePassword(val, { required: true, isLogin: false }));
                                }}
                                onBlur={(e) => {
                                  setGuestConvertTouched(true);
                                  setGuestConvertError(validatePassword(e.target.value, { required: true, isLogin: false }));
                                }}
                                aria-invalid={Boolean(guestConvertTouched && guestConvertError)}
                                aria-describedby={guestConvertTouched && guestConvertError ? 'guest-convert-pass-err' : undefined}
                                className={`w-full text-xs pl-3.5 pr-10 py-2.5 bg-[#180D09]/90 border rounded-xl text-[#F5EFE6] placeholder-[#D9C5AE]/40 focus:outline-none transition-colors ${
                                  guestConvertTouched && guestConvertError
                                    ? 'border-rose-500/80 focus:border-rose-400'
                                    : 'border-[#D6A66A]/40 focus:border-[#D6A66A]'
                                }`}
                              />
                              <button
                                type="button"
                                onClick={() => setShowGuestConvertPassword(!showGuestConvertPassword)}
                                aria-label={showGuestConvertPassword ? 'Hide password' : 'Show password'}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#D9C5AE]/70 hover:text-[#D6A66A] cursor-pointer"
                              >
                                {showGuestConvertPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                              </button>
                            </div>
                            <button
                              type="submit"
                              disabled={isConvertingGuest}
                              className="px-5 py-2.5 text-xs uppercase tracking-wider font-bold text-[#180D09] bg-[#D6A66A] hover:bg-[#c99557] rounded-xl transition-all shadow-md cursor-pointer disabled:opacity-50 whitespace-nowrap"
                            >
                              {isConvertingGuest ? 'Creating...' : 'Complete Account Setup'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setShowGuestConvertForm(false);
                                setGuestConvertError(null);
                                setGuestConvertTouched(false);
                              }}
                              className="px-3.5 py-2.5 text-xs text-[#D9C5AE] hover:text-[#F5EFE6] bg-[#180D09]/70 rounded-xl border border-[#D6A66A]/20 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>

                          {guestConvertError && (
                            <div
                              id="guest-convert-pass-err"
                              role="alert"
                              className="p-2.5 rounded-xl bg-rose-950/70 border border-rose-500/40 text-xs text-rose-300 flex items-center justify-between gap-2"
                            >
                              <div className="flex items-center gap-2">
                                <AlertCircle className="w-4 h-4 shrink-0" />
                                <span>{guestConvertError}</span>
                              </div>
                              {(guestConvertError.toLowerCase().includes('already exists') ||
                                guestConvertError.toLowerCase().includes('already registered')) && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setAuthEmail(customerOrders[0].customerEmail);
                                    clearAuthValidation();
                                    setAuthMode('signin');
                                  }}
                                  className="text-[11px] font-mono underline text-[#D6A66A] hover:text-[#F5EFE6] whitespace-nowrap cursor-pointer"
                                >
                                  Sign In
                                </button>
                              )}
                            </div>
                          )}
                        </form>
                      )}
                    </div>
                  )}

                  {/* Monthly Coffee Spending Bar Chart */}
                  {!isLoading && customerOrders.length > 0 && (
                    <MonthlySpendingChart orders={customerOrders} />
                  )}

                  {/* Orders List */}
                  {isLoading ? (
                    <div className="py-16 text-center space-y-3">
                      <RefreshCw className="w-8 h-8 mx-auto text-[#D6A66A] animate-spin" />
                      <p className="text-xs font-mono text-[#D9C5AE]/70">
                        Fetching real-time order history from Supabase...
                      </p>
                    </div>
                  ) : filteredOrders.length === 0 ? (
                    <div className="glass-card rounded-2xl p-12 text-center space-y-4 border border-[#D6A66A]/15 max-w-md mx-auto">
                      <div className="w-14 h-14 rounded-full glass-panel mx-auto flex items-center justify-center text-[#D6A66A]">
                        <ShoppingBag className="w-7 h-7" />
                      </div>
                      <h4 className="font-serif text-xl text-[#F5EFE6]">No Past Orders Found</h4>
                      <p className="text-xs text-[#D9C5AE]/80 font-light leading-relaxed">
                        We could not find any recorded orders under <strong>{emailInput}</strong>. Place your first order or search with another email.
                      </p>
                      <button
                        onClick={() => {
                          setIsProfileOpen(false);
                          navigate('menu');
                        }}
                        className="px-5 py-2 text-xs uppercase tracking-wider font-semibold text-[#180D09] bg-[#D6A66A] rounded-xl hover:bg-[#c99557] transition-all cursor-pointer shadow-md"
                      >
                        Explore Coffee Menu & Order
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {filteredOrders.map((order) => {
                        const isExpanded = expandedOrderId === order.id;
                        const badge = getStatusBadge(order.orderStatus);
                        const step = getStatusStep(order.orderStatus);
                        const orderTax = calculateForOrder(order);
                        const isMemberOrder = orderTax.isMemberOrder;

                        return (
                          <div
                            key={order.id}
                            className={`glass-card rounded-2xl border transition-all duration-300 overflow-hidden ${
                              isExpanded
                                ? 'border-[#D6A66A]/50 bg-[#24150F]/80 shadow-[0_4px_30px_rgba(0,0,0,0.5)]'
                                : 'border-[#D6A66A]/15 hover:border-[#D6A66A]/30'
                            }`}
                          >
                            {/* Order Summary Strip */}
                            <div
                              onClick={() => setExpandedOrderId(isExpanded ? null : order.id)}
                              className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer select-none"
                            >
                              <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2.5">
                                  <span className="font-mono text-sm font-bold text-[#F5EFE6]">
                                    Order #{order.id}
                                  </span>
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-mono uppercase border ${
                                      isMemberOrder
                                        ? 'bg-emerald-950/70 text-emerald-300 border-emerald-500/35'
                                        : 'bg-amber-950/60 text-[#D6A66A] border-[#D6A66A]/30'
                                    }`}
                                  >
                                    {isMemberOrder ? 'Member' : 'Guest'}
                                  </span>
                                  <span
                                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono border flex items-center gap-1.5 ${badge.classes}`}
                                  >
                                    <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                                    <span>{badge.label}</span>
                                  </span>
                                </div>

                                <div className="text-xs text-[#D9C5AE]/70 font-mono flex items-center gap-2">
                                  <span>{new Date(order.createdAt).toLocaleDateString()} at {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                  <span aria-hidden="true" className="text-[#76513C]">·</span>
                                  <span className="capitalize">{order.deliveryType}</span>
                                  <span aria-hidden="true" className="text-[#76513C]">·</span>
                                  <span>{order.items.reduce((s, i) => s + i.quantity, 0)} items</span>
                                </div>
                              </div>

                              <div className="flex items-center justify-between sm:justify-end gap-4">
                                <div className="text-right tabular-nums">
                                  <span className="font-mono text-base font-bold text-[#D6A66A] block">
                                    ${orderTax.grandTotal.toFixed(2)}
                                  </span>
                                  <span className="text-[10px] font-mono text-[#D9C5AE]/65 block">
                                    incl. {orderTax.taxRateLabel} tax
                                  </span>
                                </div>
                                <div
                                  className={`w-7 h-7 rounded-full glass-panel flex items-center justify-center text-[#D9C5AE] transition-transform duration-300 ${
                                    isExpanded ? 'rotate-90 text-[#D6A66A]' : ''
                                  }`}
                                >
                                  <ChevronRight className="w-4 h-4" />
                                </div>
                              </div>
                            </div>

                            {/* Expanded Order Details */}
                            {isExpanded && (
                              <div className="px-5 pb-5 pt-2 border-t border-[#D6A66A]/10 space-y-5 animate-in fade-in duration-200">
                                {/* Visual Brewing Progress Timeline */}
                                <div className="p-4 bg-[#180D09]/60 rounded-xl border border-[#D6A66A]/15 space-y-3">
                                  <span className="text-[11px] font-mono uppercase tracking-widest text-[#D6A66A]">
                                    Artisanal Order Progress
                                  </span>

                                  <div className="grid grid-cols-4 gap-2 text-center text-[10px] font-mono">
                                    <div className="space-y-1.5">
                                      <div
                                        className={`h-1.5 rounded-full transition-all ${
                                          step >= 1 ? 'bg-[#D6A66A]' : 'bg-[#38251D]'
                                        }`}
                                      />
                                      <span className={step >= 1 ? 'text-[#F5EFE6]' : 'text-[#D9C5AE]/40'}>
                                        1. Received
                                      </span>
                                    </div>
                                    <div className="space-y-1.5">
                                      <div
                                        className={`h-1.5 rounded-full transition-all ${
                                          step >= 2 ? 'bg-[#D6A66A]' : 'bg-[#38251D]'
                                        }`}
                                      />
                                      <span className={step >= 2 ? 'text-[#F5EFE6]' : 'text-[#D9C5AE]/40'}>
                                        2. Confirmed
                                      </span>
                                    </div>
                                    <div className="space-y-1.5">
                                      <div
                                        className={`h-1.5 rounded-full transition-all ${
                                          step >= 3 ? 'bg-[#D6A66A]' : 'bg-[#38251D]'
                                        }`}
                                      />
                                      <span className={step >= 3 ? 'text-[#F5EFE6]' : 'text-[#D9C5AE]/40'}>
                                        3. Brewing
                                      </span>
                                    </div>
                                    <div className="space-y-1.5">
                                      <div
                                        className={`h-1.5 rounded-full transition-all ${
                                          step >= 4 ? 'bg-emerald-400' : 'bg-[#38251D]'
                                        }`}
                                      />
                                      <span className={step >= 4 ? 'text-emerald-400 font-semibold' : 'text-[#D9C5AE]/40'}>
                                        4. Ready / Fulfilled
                                      </span>
                                    </div>
                                  </div>
                                </div>

                                {/* Order Items Table */}
                                <div className="space-y-2">
                                  <span className="text-[11px] font-mono uppercase tracking-widest text-[#D9C5AE]/70">
                                    Beverages & Roasts
                                  </span>
                                  <div className="space-y-2">
                                    {order.items.map((item, idx) => (
                                      <div
                                        key={idx}
                                        className="p-3 bg-[#180D09]/40 rounded-xl border border-[#D6A66A]/10 flex items-center justify-between gap-3 text-xs"
                                      >
                                        <div className="flex items-center gap-3">
                                          <img
                                            src={item.product.imageUrl}
                                            alt={item.product.name}
                                            className="w-10 h-10 rounded-lg object-cover bg-[#24150F] shrink-0"
                                          />
                                          <div>
                                            <span className="font-medium text-[#F5EFE6] block">
                                              {item.quantity}× {item.product.name}
                                            </span>
                                            <span className="text-[11px] text-[#D9C5AE]/70 font-mono">
                                              {item.size || 'Grande'} · {item.temperature || 'Hot'}
                                              {item.specialNotes ? ` · Note: "${item.specialNotes}"` : ''}
                                            </span>
                                          </div>
                                        </div>
                                        <span className="font-mono text-[#D6A66A] font-semibold">
                                          ${(item.product.price * item.quantity).toFixed(2)}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                </div>

                                {/* Delivery & Contact Details Box */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono p-3 bg-[#180D09]/40 rounded-xl border border-[#D6A66A]/10">
                                  <div>
                                    <span className="text-[10px] text-[#D9C5AE]/60 uppercase block">Customer</span>
                                    <span className="text-[#F5EFE6]">{order.customerName}</span>
                                    <span className="text-[#D9C5AE]/80 block text-[11px]">{order.customerEmail}</span>
                                    <span className="text-[#D9C5AE]/80 block text-[11px]">{order.customerPhone}</span>
                                  </div>
                                  <div>
                                    <span className="text-[10px] text-[#D9C5AE]/60 uppercase block">Delivery / Destination</span>
                                    {order.deliveryType === 'delivery' ? (
                                      <span className="text-[#F5EFE6] flex items-center gap-1">
                                        <MapPin className="w-3.5 h-3.5 text-[#D6A66A]" />
                                        {order.deliveryAddress || 'Address on file'}
                                      </span>
                                    ) : (
                                      <span className="text-[#F5EFE6] flex items-center gap-1">
                                        <Coffee className="w-3.5 h-3.5 text-[#D6A66A]" />
                                        Aroma House Atelier Bar Counter
                                      </span>
                                    )}
                                  </div>
                                </div>

                                {/* Order Pricing Summary Breakdown */}
                                <div className="p-3.5 bg-[#180D09]/50 rounded-xl border border-[#D6A66A]/15 space-y-1.5 font-mono text-xs tabular-nums">
                                  <div className="flex justify-between text-[#D9C5AE]/80">
                                    <span>Items Subtotal</span>
                                    <span>${orderTax.itemsSubtotal.toFixed(2)}</span>
                                  </div>
                                  <div className="flex justify-between text-[#D9C5AE]/80">
                                    <span>Estimated Tax ({orderTax.taxRateLabel})</span>
                                    <span>${orderTax.taxAmount.toFixed(2)}</span>
                                  </div>
                                  <div className="flex justify-between text-sm font-bold text-[#F5EFE6] pt-1.5 border-t border-[#D6A66A]/15">
                                    <span>Total (incl. tax)</span>
                                    <span className="text-[#D6A66A]">${orderTax.grandTotal.toFixed(2)}</span>
                                  </div>
                                </div>

                                {/* Order Actions */}
                                <div className="pt-2 flex flex-wrap items-center justify-end gap-2.5">
                                  <button
                                    type="button"
                                    disabled={downloadingPdfOrderId === order.id}
                                    onClick={() => handleDownloadOrderPdf(order, orderTax)}
                                    className="px-4 py-2 text-xs uppercase tracking-wider font-semibold text-[#D6A66A] hover:text-[#180D09] bg-[#24150F] hover:bg-[#D6A66A] disabled:opacity-60 border border-[#D6A66A]/40 rounded-xl transition-all cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0 active:scale-95"
                                  >
                                    {downloadingPdfOrderId === order.id ? (
                                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                    ) : (
                                      <Download className="w-3.5 h-3.5" />
                                    )}
                                    <span>
                                      {downloadingPdfOrderId === order.id
                                        ? 'Generating PDF...'
                                        : 'Download PDF'}
                                    </span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleReorder(order)}
                                    className="px-4 py-2 text-xs uppercase tracking-wider font-semibold text-[#180D09] bg-[#D6A66A] hover:bg-[#c99557] rounded-xl transition-all cursor-pointer flex items-center gap-2 shadow-md whitespace-nowrap shrink-0 active:scale-95"
                                  >
                                    <RotateCcw className="w-3.5 h-3.5" />
                                    <span>1-Click Reorder This Roast</span>
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: LOYALTY & BEANS */}
              {activeTab === 'rewards' && (
                <div className="space-y-6">
                  {/* VIP Member Tier Card */}
                  <div className="glass-card p-6 sm:p-8 rounded-3xl border border-[#D6A66A]/30 relative overflow-hidden space-y-6">
                    <div className="absolute -top-12 -right-12 w-48 h-48 bg-[#D6A66A]/10 rounded-full blur-2xl pointer-events-none" />

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#D6A66A]">
                          <Award className="w-4 h-4" />
                          <span>Atelier Connoisseur Club</span>
                        </div>
                        <h4 className="font-serif text-2xl sm:text-3xl text-[#F5EFE6]">
                          {currentCustomer ? currentCustomer.memberTier : 'Atelier Member'}
                        </h4>
                        <p className="text-xs text-[#D9C5AE]/80 font-light">
                          Earn 10 Coffee Beans for every $1 spent at our espresso bar and roasting lab.
                        </p>
                      </div>

                      <div className="text-left sm:text-right p-3 bg-[#180D09]/60 rounded-2xl border border-[#D6A66A]/20">
                        <span className="font-mono text-3xl font-bold text-[#D6A66A]">
                          {currentCustomer?.loyaltyPoints || 100}
                        </span>
                        <span className="block text-[10px] font-mono uppercase text-[#D9C5AE]/70 tracking-wider">
                          Available Coffee Beans
                        </span>
                      </div>
                    </div>

                    {/* Progress Bar towards Gesha pour-over */}
                    <div className="space-y-2">
                      <div className="h-2.5 rounded-full bg-[#180D09] overflow-hidden p-0.5 border border-[#D6A66A]/20">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#B98250] to-[#D6A66A] transition-all duration-500"
                          style={{
                            width: `${Math.min(100, Math.round(((currentCustomer?.loyaltyPoints || 100) / 400) * 100))}%`,
                          }}
                        />
                      </div>
                      <div className="flex justify-between text-[11px] font-mono text-[#D9C5AE]/70">
                        <span>{currentCustomer?.loyaltyPoints || 100} / 400 Beans</span>
                        <span className="text-[#D6A66A]">
                          {Math.max(0, 400 - (currentCustomer?.loyaltyPoints || 100))} Beans until Free Gesha Pour-Over
                        </span>
                      </div>
                    </div>

                    {/* Reward Milestones Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                      <div className="p-4 bg-[#180D09]/50 rounded-2xl border border-[#D6A66A]/15 space-y-1.5">
                        <span className="text-xs font-mono font-bold text-[#D6A66A]">150 Beans</span>
                        <h5 className="font-serif text-sm text-[#F5EFE6]">Free Valrhona Croissant</h5>
                        <p className="text-[11px] text-[#D9C5AE]/70 font-light">Freshly baked in-house daily</p>
                      </div>
                      <div className="p-4 bg-[#180D09]/50 rounded-2xl border border-[#D6A66A]/15 space-y-1.5">
                        <span className="text-xs font-mono font-bold text-[#D6A66A]">250 Beans</span>
                        <h5 className="font-serif text-sm text-[#F5EFE6]">Signature Nitro Cold Brew</h5>
                        <p className="text-[11px] text-[#D9C5AE]/70 font-light">18-hour slow drip extraction</p>
                      </div>
                      <div className="p-4 bg-[#180D09]/50 rounded-2xl border border-[#D6A66A]/15 space-y-1.5">
                        <span className="text-xs font-mono font-bold text-[#D6A66A]">400 Beans</span>
                        <h5 className="font-serif text-sm text-[#F5EFE6]">Reserve Gesha Pour-Over</h5>
                        <p className="text-[11px] text-[#D9C5AE]/70 font-light">Single-estate ultra micro-lot</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: SAVED PROFILE & PREFERENCES */}
              {activeTab === 'preferences' && (
                <div className="space-y-6">
                  {/* Profile Details Form */}
                  <div className="glass-card p-6 sm:p-8 rounded-3xl border border-[#D6A66A]/20 space-y-5">
                    <div>
                      <h4 className="font-serif text-xl text-[#F5EFE6]">Atelier Personalization & Saved Details</h4>
                      <p className="text-xs text-[#D9C5AE]/70 font-light mt-0.5">
                        These details will automatically pre-fill your checkout and inform our baristas of your roast preferences.
                      </p>
                    </div>

                    {profileFormError && (
                      <div className="p-3 bg-rose-950/60 border border-rose-500/40 rounded-xl text-rose-300 text-xs flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                        <span>{profileFormError}</span>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="profile-name" className="block text-[11px] font-mono text-[#D9C5AE] mb-1">
                          Full Name *
                        </label>
                        <input
                          id="profile-name"
                          type="text"
                          value={editName}
                          onChange={(e) => handleProfileFieldChange('name', e.target.value)}
                          onBlur={(e) => handleProfileFieldBlur('name', e.target.value)}
                          aria-invalid={Boolean(profileTouched.name && profileFieldErrors.name)}
                          aria-describedby={profileTouched.name && profileFieldErrors.name ? 'profile-name-err' : undefined}
                          className={`w-full text-xs px-3.5 py-2.5 bg-[#180D09]/80 border rounded-xl text-[#F5EFE6] focus:outline-none transition-colors ${
                            profileTouched.name && profileFieldErrors.name
                              ? 'border-rose-500/80 focus:border-rose-400'
                              : 'border-[#D6A66A]/25 focus:border-[#D6A66A]'
                          }`}
                        />
                        {profileTouched.name && profileFieldErrors.name && (
                          <p id="profile-name-err" role="alert" className="mt-1 text-[11px] text-rose-400 flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>{profileFieldErrors.name}</span>
                          </p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="profile-email" className="block text-[11px] font-mono text-[#D9C5AE] mb-1">
                          Email Address
                        </label>
                        <input
                          id="profile-email"
                          type="email"
                          disabled={!!currentCustomer}
                          value={currentCustomer?.email || emailInput}
                          onChange={(e) => handleProfileFieldChange('email', e.target.value)}
                          onBlur={(e) => handleProfileFieldBlur('email', e.target.value)}
                          aria-invalid={Boolean(!currentCustomer && profileTouched.email && profileFieldErrors.email)}
                          aria-describedby={!currentCustomer && profileTouched.email && profileFieldErrors.email ? 'profile-email-err' : undefined}
                          className={`w-full text-xs px-3.5 py-2.5 bg-[#180D09]/80 border rounded-xl text-[#F5EFE6] focus:outline-none transition-colors ${
                            currentCustomer
                              ? 'opacity-70 cursor-not-allowed border-[#D6A66A]/25'
                              : profileTouched.email && profileFieldErrors.email
                              ? 'border-rose-500/80 focus:border-rose-400'
                              : 'border-[#D6A66A]/25 focus:border-[#D6A66A]'
                          }`}
                        />
                        {!currentCustomer && profileTouched.email && profileFieldErrors.email && (
                          <p id="profile-email-err" role="alert" className="mt-1 text-[11px] text-rose-400 flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>{profileFieldErrors.email}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="profile-phone" className="block text-[11px] font-mono text-[#D9C5AE] mb-1">
                          Contact Phone
                        </label>
                        <input
                          id="profile-phone"
                          type="tel"
                          placeholder="+1 (555) 234-5678"
                          value={editPhone}
                          onChange={(e) => handleProfileFieldChange('phone', e.target.value)}
                          onBlur={(e) => handleProfileFieldBlur('phone', e.target.value)}
                          aria-invalid={Boolean(profileTouched.phone && profileFieldErrors.phone)}
                          aria-describedby={profileTouched.phone && profileFieldErrors.phone ? 'profile-phone-err' : undefined}
                          className={`w-full text-xs px-3.5 py-2.5 bg-[#180D09]/80 border rounded-xl text-[#F5EFE6] focus:outline-none transition-colors ${
                            profileTouched.phone && profileFieldErrors.phone
                              ? 'border-rose-500/80 focus:border-rose-400'
                              : 'border-[#D6A66A]/25 focus:border-[#D6A66A]'
                          }`}
                        />
                        {profileTouched.phone && profileFieldErrors.phone && (
                          <p id="profile-phone-err" role="alert" className="mt-1 text-[11px] text-rose-400 flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>{profileFieldErrors.phone}</span>
                          </p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="profile-address" className="block text-[11px] font-mono text-[#D9C5AE] mb-1">
                          Default Delivery Address
                        </label>
                        <input
                          id="profile-address"
                          type="text"
                          placeholder="e.g. 742 Evergreen Terrace, Seattle, WA"
                          value={editAddress}
                          onChange={(e) => handleProfileFieldChange('deliveryAddress', e.target.value)}
                          onBlur={(e) => handleProfileFieldBlur('deliveryAddress', e.target.value)}
                          aria-invalid={Boolean(profileTouched.deliveryAddress && profileFieldErrors.deliveryAddress)}
                          aria-describedby={
                            profileTouched.deliveryAddress && profileFieldErrors.deliveryAddress ? 'profile-address-err' : undefined
                          }
                          className={`w-full text-xs px-3.5 py-2.5 bg-[#180D09]/80 border rounded-xl text-[#F5EFE6] focus:outline-none transition-colors ${
                            profileTouched.deliveryAddress && profileFieldErrors.deliveryAddress
                              ? 'border-rose-500/80 focus:border-rose-400'
                              : 'border-[#D6A66A]/25 focus:border-[#D6A66A]'
                          }`}
                        />
                        {profileTouched.deliveryAddress && profileFieldErrors.deliveryAddress && (
                          <p id="profile-address-err" role="alert" className="mt-1 text-[11px] text-rose-400 flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>{profileFieldErrors.deliveryAddress}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                      <div>
                        <label className="block text-[11px] font-mono text-[#D9C5AE] mb-1">
                          Preferred Roast Profile
                        </label>
                        <select
                          value={preferredRoast}
                          onChange={(e) => setPreferredRoast(e.target.value)}
                          className="w-full text-xs px-3.5 py-2.5 bg-[#180D09] border border-[#D6A66A]/25 rounded-xl text-[#F5EFE6] focus:outline-none focus:border-[#D6A66A] cursor-pointer"
                        >
                          <option value="Light">Light Floral (Ethiopia / Kenya)</option>
                          <option value="Medium">Medium Balanced (Colombia / Costa Rica)</option>
                          <option value="Dark">Dark Smoky (Guatemala / Sumatra)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-mono text-[#D9C5AE] mb-1">
                          Preferred Extraction Style
                        </label>
                        <select
                          value={preferredMethod}
                          onChange={(e) => setPreferredMethod(e.target.value)}
                          className="w-full text-xs px-3.5 py-2.5 bg-[#180D09] border border-[#D6A66A]/25 rounded-xl text-[#F5EFE6] focus:outline-none focus:border-[#D6A66A] cursor-pointer"
                        >
                          <option value="Pour-Over">Hario V60 Precision Pour-Over</option>
                          <option value="Espresso">Double Ristretto Espresso</option>
                          <option value="ColdDrip">Kyoto 18-Hour Slow Drip</option>
                          <option value="Cortado">Spanish Cortado (1:1 Ratio)</option>
                        </select>
                      </div>
                    </div>

                    <div className="pt-3 flex justify-end">
                      <button
                        type="button"
                        onClick={handleSaveProfile}
                        disabled={isSavingProfile}
                        className="px-6 py-2.5 text-xs uppercase tracking-wider font-semibold text-[#180D09] bg-[#D6A66A] hover:bg-[#c99557] rounded-xl transition-all cursor-pointer shadow-md active:scale-95 flex items-center gap-1.5 disabled:opacity-50"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{isSavingProfile ? 'Saving...' : 'Save Profile & Preferences'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
