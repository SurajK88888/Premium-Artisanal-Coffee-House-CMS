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
  Database,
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
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Order, OrderStatus } from '../types';
import { fetchCustomerOrders, isSupabaseConfigured } from '../services/supabase';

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
  } = useApp();

  // Authentication State
  const [authMode, setAuthMode] = useState<'signin' | 'signup' | 'guest'>('signin');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authPhone, setAuthPhone] = useState('');
  const [authAddress, setAuthAddress] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSubmittingAuth, setIsSubmittingAuth] = useState(false);

  // Profile Tabs for logged in / guest state
  const [activeTab, setActiveTab] = useState<'history' | 'rewards' | 'preferences'>('history');
  const [emailInput, setEmailInput] = useState(currentCustomer?.email || customerEmail || 'claire.b@example.com');
  const [customerOrders, setCustomerOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isUsingSupabase, setIsUsingSupabase] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);

  // Preferred Coffee settings
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [preferredRoast, setPreferredRoast] = useState<string>('Medium');
  const [preferredMethod, setPreferredMethod] = useState<string>('Pour-Over');

  // Guest-to-Member account conversion inside Guest Lookup
  const [showGuestConvertForm, setShowGuestConvertForm] = useState(false);
  const [guestConvertPassword, setGuestConvertPassword] = useState('');
  const [showGuestConvertPassword, setShowGuestConvertPassword] = useState(false);
  const [guestConvertError, setGuestConvertError] = useState<string | null>(null);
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
    } else {
      setEditName(customerName || 'Claire Beauchamp');
      setEmailInput(customerEmail || 'claire.b@example.com');
    }
  }, [currentCustomer, customerName, customerEmail]);

  // Load orders from Supabase / Storage
  const loadOrders = useCallback(async (emailToSearch: string, silent = false) => {
    if (!silent) setIsLoading(true);
    try {
      const res = await fetchCustomerOrders(emailToSearch);
      setCustomerOrders(res.orders);
      setIsUsingSupabase(res.isUsingSupabase);
      if (res.orders.length > 0) {
        setExpandedOrderId((prev) => prev || res.orders[0].id);
      }
    } catch (e) {
      console.error('Failed to fetch orders', e);
    } finally {
      if (!silent) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isProfileOpen) {
      const targetEmail = currentCustomer?.email || emailInput || customerEmail || 'claire.b@example.com';
      loadOrders(targetEmail);
    }
  }, [isProfileOpen, currentCustomer, loadOrders, globalOrders]);

  // Live poll while order history is open so Admin status updates appear automatically
  useEffect(() => {
    if (!isProfileOpen || activeTab !== 'history') return;
    if (!currentCustomer && authMode !== 'guest') return;

    const targetEmail = currentCustomer?.email || emailInput || customerEmail;
    if (!targetEmail) return;

    const intervalId = window.setInterval(() => {
      loadOrders(targetEmail, true);
    }, 5000);

    return () => window.clearInterval(intervalId);
  }, [isProfileOpen, activeTab, currentCustomer, authMode, emailInput, customerEmail, loadOrders]);

  if (!isProfileOpen) return null;

  // Handle Login
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setIsSubmittingAuth(true);

    try {
      const res = await loginCustomer(authEmail, authPassword);
      setIsSubmittingAuth(false);
      if (!res.success) {
        setAuthError(res.error || 'Authentication failed');
      } else {
        setAuthEmail('');
        setAuthPassword('');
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
    setIsSubmittingAuth(true);

    try {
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
      } else {
        setAuthEmail('');
        setAuthPassword('');
        setAuthName('');
        setAuthPhone('');
        setAuthAddress('');
        setActiveTab('rewards');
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
  };

  // Handle search email for guest lookup
  const handleSearchEmail = (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput.trim()) return;
    setCustomerEmail(emailInput.trim());
    loadOrders(emailInput.trim());
    addToast(`Retrieved order history for ${emailInput.trim()}`, 'info');
  };

  const handleSaveProfile = () => {
    if (currentCustomer) {
      updateCustomerProfile({
        name: editName.trim() || currentCustomer.name,
        phone: editPhone.trim(),
        deliveryAddress: editAddress.trim(),
        preferredRoast,
        preferredMethod,
      });
    } else {
      setCustomerName(editName);
      setCustomerEmail(emailInput);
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

  const handleConvertGuestOrderToAccount = async (e: React.FormEvent, sourceOrder: Order) => {
    e.preventDefault();
    setGuestConvertError(null);
    if (guestConvertPassword.trim().length < 6) {
      setGuestConvertError('Password must be at least 6 characters long.');
      return;
    }

    setIsConvertingGuest(true);
    try {
      const res = await registerCustomer({
        name: sourceOrder.customerName,
        email: sourceOrder.customerEmail,
        password: guestConvertPassword.trim(),
        phone: sourceOrder.customerPhone,
        deliveryAddress: sourceOrder.deliveryAddress,
      });
      setIsConvertingGuest(false);
      if (!res.success) {
        setGuestConvertError(res.error || 'Could not create member account.');
      } else {
        setShowGuestConvertForm(false);
        setGuestConvertPassword('');
        setActiveTab('history');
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
                  setAuthError(null);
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
                  setAuthError(null);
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
              <div className="max-w-md mx-auto p-3.5 bg-rose-950/60 border border-rose-500/40 rounded-xl text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>{authError}</span>
              </div>
            )}

            {/* SIGN IN FORM */}
            {authMode === 'signin' && (
              <form onSubmit={handleLoginSubmit} className="max-w-md mx-auto glass-card p-6 rounded-2xl border border-[#D6A66A]/25 space-y-4">
                <div className="text-center space-y-1 pb-2">
                  <h4 className="font-serif text-xl text-[#F5EFE6]">Welcome Back to Atelier</h4>
                  <p className="text-xs text-[#D9C5AE]/70 font-light">
                    Enter your email and password to access your coffee rewards and live order history.
                  </p>
                </div>

                <div>
                  <label className="block text-[11px] font-mono text-[#D9C5AE] mb-1.5">
                    Customer Email
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#D6A66A]/60 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      placeholder="e.g. claire.b@example.com"
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      className="w-full text-xs pl-9 pr-3.5 py-2.5 bg-[#180D09]/80 border border-[#D6A66A]/25 rounded-xl text-[#F5EFE6] focus:outline-none focus:border-[#D6A66A]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-mono text-[#D9C5AE] mb-1.5">
                    Account Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#D6A66A]/60 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      placeholder="••••••••"
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      className="w-full text-xs pl-9 pr-3.5 py-2.5 bg-[#180D09]/80 border border-[#D6A66A]/25 rounded-xl text-[#F5EFE6] focus:outline-none focus:border-[#D6A66A]"
                    />
                  </div>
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
                      onClick={() => setAuthMode('guest')}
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
              <form onSubmit={handleRegisterSubmit} className="max-w-md mx-auto glass-card p-6 rounded-2xl border border-[#D6A66A]/25 space-y-3.5">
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
                  <label className="block text-[11px] font-mono text-[#D9C5AE] mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Julian Vance"
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    className="w-full text-xs px-3.5 py-2.5 bg-[#180D09]/80 border border-[#D6A66A]/25 rounded-xl text-[#F5EFE6] focus:outline-none focus:border-[#D6A66A]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono text-[#D9C5AE] mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="e.g. julian@example.com"
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    className="w-full text-xs px-3.5 py-2.5 bg-[#180D09]/80 border border-[#D6A66A]/25 rounded-xl text-[#F5EFE6] focus:outline-none focus:border-[#D6A66A]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono text-[#D9C5AE] mb-1">
                    Password (min. 6 characters) *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    placeholder="Create a secure password"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    className="w-full text-xs px-3.5 py-2.5 bg-[#180D09]/80 border border-[#D6A66A]/25 rounded-xl text-[#F5EFE6] focus:outline-none focus:border-[#D6A66A]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-[11px] font-mono text-[#D9C5AE] mb-1">
                      Phone (Optional)
                    </label>
                    <input
                      type="tel"
                      placeholder="+1 (555) 000-0000"
                      value={authPhone}
                      onChange={(e) => setAuthPhone(e.target.value)}
                      className="w-full text-xs px-3.5 py-2 bg-[#180D09]/80 border border-[#D6A66A]/25 rounded-xl text-[#F5EFE6] focus:outline-none focus:border-[#D6A66A]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-mono text-[#D9C5AE] mb-1">
                      Delivery Address
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 742 Evergreen Terr"
                      value={authAddress}
                      onChange={(e) => setAuthAddress(e.target.value)}
                      className="w-full text-xs px-3.5 py-2 bg-[#180D09]/80 border border-[#D6A66A]/25 rounded-xl text-[#F5EFE6] focus:outline-none focus:border-[#D6A66A]"
                    />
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
                    onClick={() => setAuthMode('guest')}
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

              {/* Real-time Data Source Badge & Guest Toggle */}
              <div className="flex items-center gap-3">
                {!currentCustomer && (
                  <button
                    onClick={() => setAuthMode('signin')}
                    className="text-xs text-[#D6A66A] hover:underline cursor-pointer flex items-center gap-1 font-mono"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Member Sign In</span>
                  </button>
                )}

                <div className="flex items-center gap-2 text-[11px] text-[#D9C5AE]/80 font-mono">
                  <Database className="w-3.5 h-3.5 text-[#D6A66A]" />
                  <span>
                    {isUsingSupabase ? (
                      <span className="text-emerald-400 font-semibold">Supabase PostgreSQL Live</span>
                    ) : isSupabaseConfigured() ? (
                      <span className="text-amber-400">Supabase Connected</span>
                    ) : (
                      <span className="text-[#D6A66A]">Atelier Storage (Isomorphic)</span>
                    )}
                  </span>
                </div>
              </div>
            </div>

            {/* Body Content */}
            <div className="p-6 sm:p-8 overflow-y-auto flex-1 space-y-6">
              {/* TAB 1: ORDER HISTORY */}
              {activeTab === 'history' && (
                <div className="space-y-6">
                  {/* Email Lookup Bar (Available to search or switch view) */}
                  <form
                    onSubmit={handleSearchEmail}
                    className="glass-card p-3 rounded-2xl border border-[#D6A66A]/20 flex flex-col sm:flex-row items-center gap-3 justify-between"
                  >
                    <div className="flex items-center gap-2 w-full sm:w-auto flex-1">
                      <Search className="w-4 h-4 text-[#D9C5AE]/50 shrink-0 ml-2" />
                      <input
                        type="email"
                        value={emailInput}
                        onChange={(e) => setEmailInput(e.target.value)}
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
                                required
                                minLength={6}
                                placeholder="Choose password (min. 6 characters)"
                                value={guestConvertPassword}
                                onChange={(e) => setGuestConvertPassword(e.target.value)}
                                className="w-full text-xs pl-3.5 pr-10 py-2.5 bg-[#180D09]/90 border border-[#D6A66A]/40 rounded-xl text-[#F5EFE6] placeholder-[#D9C5AE]/40 focus:outline-none focus:border-[#D6A66A]"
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
                              }}
                              className="px-3.5 py-2.5 text-xs text-[#D9C5AE] hover:text-[#F5EFE6] bg-[#180D09]/70 rounded-xl border border-[#D6A66A]/20 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>

                          {guestConvertError && (
                            <div className="p-2.5 rounded-xl bg-rose-950/70 border border-rose-500/40 text-xs text-rose-300 flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <AlertCircle className="w-4 h-4 shrink-0" />
                                <span>{guestConvertError}</span>
                              </div>
                              {guestConvertError.toLowerCase().includes('already exists') && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setAuthEmail(customerOrders[0].customerEmail);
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
                                <div className="flex items-center gap-3">
                                  <span className="font-mono text-sm font-bold text-[#F5EFE6]">
                                    Order #{order.id}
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
                                <span className="font-mono text-base font-bold text-[#D6A66A]">
                                  ${order.totalAmount.toFixed(2)}
                                </span>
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

                                {/* Reorder Button */}
                                <div className="pt-2 flex justify-end">
                                  <button
                                    onClick={() => handleReorder(order)}
                                    className="px-4 py-2 text-xs uppercase tracking-wider font-semibold text-[#180D09] bg-[#D6A66A] hover:bg-[#c99557] rounded-xl transition-all cursor-pointer flex items-center gap-2 shadow-md active:scale-95"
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

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-mono text-[#D9C5AE] mb-1">
                          Full Name
                        </label>
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="w-full text-xs px-3.5 py-2.5 bg-[#180D09]/80 border border-[#D6A66A]/25 rounded-xl text-[#F5EFE6] focus:outline-none focus:border-[#D6A66A]"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-mono text-[#D9C5AE] mb-1">
                          Email Address
                        </label>
                        <input
                          type="email"
                          disabled={!!currentCustomer}
                          value={currentCustomer?.email || emailInput}
                          onChange={(e) => setEmailInput(e.target.value)}
                          className={`w-full text-xs px-3.5 py-2.5 bg-[#180D09]/80 border border-[#D6A66A]/25 rounded-xl text-[#F5EFE6] focus:outline-none focus:border-[#D6A66A] ${
                            currentCustomer ? 'opacity-70 cursor-not-allowed' : ''
                          }`}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-mono text-[#D9C5AE] mb-1">
                          Contact Phone
                        </label>
                        <input
                          type="tel"
                          placeholder="+1 (555) 234-5678"
                          value={editPhone}
                          onChange={(e) => setEditPhone(e.target.value)}
                          className="w-full text-xs px-3.5 py-2.5 bg-[#180D09]/80 border border-[#D6A66A]/25 rounded-xl text-[#F5EFE6] focus:outline-none focus:border-[#D6A66A]"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-mono text-[#D9C5AE] mb-1">
                          Default Delivery Address
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. 742 Evergreen Terrace, Seattle, WA"
                          value={editAddress}
                          onChange={(e) => setEditAddress(e.target.value)}
                          className="w-full text-xs px-3.5 py-2.5 bg-[#180D09]/80 border border-[#D6A66A]/25 rounded-xl text-[#F5EFE6] focus:outline-none focus:border-[#D6A66A]"
                        />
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
                        onClick={handleSaveProfile}
                        className="px-6 py-2.5 text-xs uppercase tracking-wider font-semibold text-[#180D09] bg-[#D6A66A] hover:bg-[#c99557] rounded-xl transition-all cursor-pointer shadow-md active:scale-95 flex items-center gap-1.5"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Save Profile & Preferences</span>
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
