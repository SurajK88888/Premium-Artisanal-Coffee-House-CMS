import React, { useState } from 'react';
import {
  X,
  CheckCircle2,
  Coffee,
  ShieldCheck,
  ArrowRight,
  Lock,
  UserPlus,
  Award,
  Eye,
  EyeOff,
  AlertCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Order } from '../types';
import {
  validateName,
  validatePhone,
  validateEmail,
  validateDeliveryAddress,
  validateSpecialNotes,
  validatePassword,
  validateOrderPayload,
} from '../utils/validation';
import { validateOrderOnServer } from '../services/validationApi';
import { useCheckoutAccountSync } from '../hooks/useCheckoutAccountSync';
import { useTaxCalculation } from '../hooks/useTaxCalculation';

export const CheckoutModal: React.FC = () => {
  const {
    isCheckoutOpen,
    setIsCheckoutOpen,
    setIsProfileOpen,
    cart,
    cartTotal,
    submitOrder,
    registerCustomer,
    currentCustomer,
    userRole,
    syncCustomerAccount,
  } = useApp();

  const [deliveryType, setDeliveryType] = useState<'pickup' | 'delivery'>('pickup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [specialNotes, setSpecialNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);

  // Guest post-order account creation state
  const [orderedAsGuest, setOrderedAsGuest] = useState(false);
  const [showCreateAccountForm, setShowCreateAccountForm] = useState(false);
  const [guestPassword, setGuestPassword] = useState('');
  const [guestPasswordError, setGuestPasswordError] = useState<string | null>(null);
  const [guestPasswordTouched, setGuestPasswordTouched] = useState(false);
  const [showGuestPassword, setShowGuestPassword] = useState(false);
  const [isCreatingAccount, setIsCreatingAccount] = useState(false);
  const [guestAccountError, setGuestAccountError] = useState<string | null>(null);
  const [guestAccountCreated, setGuestAccountCreated] = useState(false);

  const { isSyncingAccount, isAccountSynced } = useCheckoutAccountSync({
    orderedAsGuest,
    guestAccountCreated,
    completedOrder,
    currentCustomer,
    userRole,
    syncCustomerAccount,
  });

  const isGuest = !currentCustomer;

  React.useEffect(() => {
    if (currentCustomer && isCheckoutOpen) {
      if (!name) setName(currentCustomer.name);
      if (!email) setEmail(currentCustomer.email);
      if (!phone && currentCustomer.phone) setPhone(currentCustomer.phone);
      if (!address && currentCustomer.deliveryAddress) setAddress(currentCustomer.deliveryAddress);
    }
  }, [currentCustomer, isCheckoutOpen]);

  // Enforce pickup-only fulfillment for guest users
  React.useEffect(() => {
    if (!currentCustomer && deliveryType !== 'pickup') {
      setDeliveryType('pickup');
    }
  }, [currentCustomer, deliveryType, isCheckoutOpen]);

  const effectiveDeliveryType: 'pickup' | 'delivery' = isGuest ? 'pickup' : deliveryType;
  const deliveryFee = effectiveDeliveryType === 'delivery' ? 3.5 : 0;
  const { taxRateLabel, taxAmount: tax, grandTotal } = useTaxCalculation({ deliveryFee });

  if (!isCheckoutOpen) return null;

  const validateCheckoutField = (
    field: 'name' | 'phone' | 'email' | 'address' | 'specialNotes',
    value: string
  ): string | null => {
    switch (field) {
      case 'name':
        return validateName(value, true);
      case 'phone':
        return validatePhone(value, true);
      case 'email':
        return validateEmail(value, true);
      case 'address':
        return validateDeliveryAddress(value, effectiveDeliveryType === 'delivery');
      case 'specialNotes':
        return validateSpecialNotes(value);
    }
  };

  const handleCheckoutFieldChange = (
    field: 'name' | 'phone' | 'email' | 'address' | 'specialNotes',
    value: string
  ) => {
    if (field === 'name') setName(value);
    else if (field === 'phone') setPhone(value);
    else if (field === 'email') setEmail(value);
    else if (field === 'address') setAddress(value);
    else setSpecialNotes(value);

    setFormError(null);
    const err = validateCheckoutField(field, value);
    setFieldErrors((prev) => {
      const next = { ...prev };
      if (err && (touched[field] || value.trim().length > 0)) {
        next[field] = err;
      } else if (!err) {
        delete next[field];
      }
      return next;
    });
  };

  const handleCheckoutFieldBlur = (
    field: 'name' | 'phone' | 'email' | 'address' | 'specialNotes',
    value: string
  ) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const err = validateCheckoutField(field, value);
    setFieldErrors((prev) => {
      const next = { ...prev };
      if (err) next[field] = err;
      else delete next[field];
      return next;
    });
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const safeDeliveryType: 'pickup' | 'delivery' = isGuest ? 'pickup' : deliveryType;
    setTouched({
      name: true,
      phone: true,
      email: true,
      address: safeDeliveryType === 'delivery',
      specialNotes: true,
    });

    const localCheck = validateOrderPayload({
      customerName: name,
      customerEmail: email,
      customerPhone: phone,
      deliveryType: safeDeliveryType,
      deliveryAddress: address,
      specialNotes,
      isGuest,
    });

    if (!localCheck.valid) {
      setFieldErrors(localCheck.errors);
      setFormError(Object.values(localCheck.errors)[0] || 'Please fix the highlighted checkout fields.');
      return;
    }

    setIsPlacingOrder(true);
    try {
      const serverCheck = await validateOrderOnServer({
        customerName: localCheck.sanitized.customerName,
        customerEmail: localCheck.sanitized.customerEmail,
        customerPhone: localCheck.sanitized.customerPhone,
        deliveryType: safeDeliveryType,
        deliveryAddress: localCheck.sanitized.deliveryAddress,
        specialNotes: localCheck.sanitized.specialNotes,
        isGuest,
        items: cart,
      });

      if (!serverCheck.success) {
        if (serverCheck.fieldErrors) setFieldErrors(serverCheck.fieldErrors);
        setFormError(serverCheck.error || 'Order validation failed. Please review your details.');
        setIsPlacingOrder(false);
        return;
      }

      const clean = serverCheck.sanitized || localCheck.sanitized;
      const wasGuest = !currentCustomer;
      const newOrder = submitOrder({
        customerName: clean.customerName,
        customerEmail: clean.customerEmail,
        customerPhone: clean.customerPhone,
        deliveryType: safeDeliveryType,
        deliveryAddress: safeDeliveryType === 'delivery' ? clean.deliveryAddress : undefined,
        specialNotes: clean.specialNotes || undefined,
      });

      setFieldErrors({});
      setTouched({});
      setOrderedAsGuest(wasGuest);
      setShowCreateAccountForm(false);
      setGuestPassword('');
      setGuestPasswordError(null);
      setGuestPasswordTouched(false);
      setGuestAccountError(null);
      setGuestAccountCreated(false);
      setCompletedOrder(newOrder);
    } catch (err: any) {
      setFormError(err?.message || 'Unable to validate your order right now. Please try again.');
    } finally {
      setIsPlacingOrder(false);
    }
  };

  const handleGuestPasswordChange = (val: string) => {
    setGuestPassword(val);
    setGuestAccountError(null);
    const err = validatePassword(val, { required: true, isLogin: false });
    if (err && (guestPasswordTouched || val.length > 0)) {
      setGuestPasswordError(err);
    } else if (!err) {
      setGuestPasswordError(null);
    }
  };

  const handleGuestPasswordBlur = () => {
    setGuestPasswordTouched(true);
    setGuestPasswordError(validatePassword(guestPassword, { required: true, isLogin: false }));
  };

  const handleCreateGuestAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!completedOrder) return;

    setGuestAccountError(null);
    setGuestPasswordTouched(true);
    const passErr = validatePassword(guestPassword, { required: true, isLogin: false });
    if (passErr) {
      setGuestPasswordError(passErr);
      return;
    }

    setIsCreatingAccount(true);
    try {
      const res = await registerCustomer({
        name: completedOrder.customerName,
        email: completedOrder.customerEmail,
        password: guestPassword.trim(),
        phone: completedOrder.customerPhone,
        deliveryAddress: completedOrder.deliveryAddress,
        sourceOrderId: completedOrder.id,
      });
      setIsCreatingAccount(false);

      if (!res.success) {
        if (res.fieldErrors?.password) setGuestPasswordError(res.fieldErrors.password);
        setGuestAccountError(res.fieldErrors?.email || res.error || 'Could not create account.');
      } else {
        setGuestAccountCreated(true);
        setShowCreateAccountForm(false);
        setGuestPassword('');
        setGuestPasswordError(null);
        setGuestPasswordTouched(false);
      }
    } catch (err: any) {
      setIsCreatingAccount(false);
      setGuestAccountError(err?.message || 'Registration failed. Please try again.');
    }
  };

  const handleOpenSignInModal = () => {
    setIsCheckoutOpen(false);
    setCompletedOrder(null);
    setFormError(null);
    setFieldErrors({});
    setTouched({});
    setIsProfileOpen(true);
  };

  const handleClose = () => {
    setIsCheckoutOpen(false);
    setCompletedOrder(null);
    setFormError(null);
    setFieldErrors({});
    setTouched({});
    setOrderedAsGuest(false);
    setShowCreateAccountForm(false);
    setGuestPassword('');
    setGuestPasswordError(null);
    setGuestPasswordTouched(false);
    setGuestAccountError(null);
    setGuestAccountCreated(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
      onClick={handleClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl glass-panel rounded-3xl overflow-hidden border border-[#D6A66A]/30 shadow-2xl max-h-[92vh] flex flex-col animate-in zoom-in-95 duration-200"
      >
        {/* Header */}
        <div className="p-6 border-b border-[#D6A66A]/15 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Coffee className="w-5 h-5 text-[#D6A66A]" />
            <h3 className="font-serif text-xl sm:text-2xl text-[#F5EFE6] font-medium">
              {completedOrder ? 'Order Confirmed' : 'Atelier Checkout'}
            </h3>
          </div>
          <button
            onClick={handleClose}
            aria-label="Close"
            className="p-2 text-[#D9C5AE] hover:text-[#D6A66A] rounded-full transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 sm:p-8 overflow-y-auto flex-1">
          {completedOrder ? (
            /* Success Confirmation Screen */
            <div className="text-center space-y-6 py-4">
              <div className="w-16 h-16 rounded-full bg-[#D6A66A]/20 border border-[#D6A66A] flex items-center justify-center mx-auto text-[#D6A66A] animate-in zoom-in duration-300">
                <CheckCircle2 className="w-9 h-9" />
              </div>

              <div className="space-y-2">
                <span className="text-xs font-mono uppercase tracking-widest text-[#D6A66A]">
                  Order Placed Successfully
                </span>
                <h4 className="font-serif text-2xl sm:text-3xl text-[#F5EFE6]">
                  We are brewing your order.
                </h4>
                <p className="text-sm text-[#D9C5AE] max-w-md mx-auto font-light">
                  Thank you, {completedOrder.customerName}. Your order is now preparing at our barista bar.
                </p>
              </div>

              {/* Order Reference Box */}
              <div className="glass-card p-5 rounded-2xl border border-[#D6A66A]/20 text-left max-w-md mx-auto space-y-3 font-mono text-xs">
                <div className="flex justify-between border-b border-[#D6A66A]/15 pb-2">
                  <span className="text-[#D9C5AE]/70">Order Reference:</span>
                  <span className="font-bold text-[#D6A66A] tabular-nums">#{completedOrder.id}</span>
                </div>
                <div className="flex justify-between border-b border-[#D6A66A]/15 pb-2">
                  <span className="text-[#D9C5AE]/70">Fulfillment:</span>
                  <span className="capitalize text-[#F5EFE6]">{completedOrder.deliveryType}</span>
                </div>
                <div className="flex justify-between border-b border-[#D6A66A]/15 pb-2">
                  <span className="text-[#D9C5AE]/70">Estimated Ready Time:</span>
                  <span className="text-[#F5EFE6]">
                    {completedOrder.deliveryType === 'pickup' ? '12 — 15 mins' : '30 — 40 mins'}
                  </span>
                </div>
                <div className="flex justify-between font-bold text-sm text-[#F5EFE6] pt-1">
                  <span>Total Amount Paid:</span>
                  <span className="text-[#D6A66A] tabular-nums">${completedOrder.totalAmount.toFixed(2)}</span>
                </div>
              </div>

              {/* Highlighted Guest-to-Member Account Creation Card */}
              {orderedAsGuest && (
                <div className="max-w-md mx-auto text-left">
                  {guestAccountCreated ? (
                    <div className="p-5 rounded-2xl bg-emerald-950/60 border border-emerald-500/40 space-y-2.5 animate-in fade-in duration-200">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2 text-emerald-300 font-semibold text-sm">
                          <Award className="w-5 h-5 shrink-0" />
                          <span>Member Account Created · +100 Welcome Beans Awarded!</span>
                        </div>
                        <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-200 border border-emerald-400/40">
                          {isSyncingAccount ? 'Syncing Session...' : isAccountSynced ? `Role: ${userRole} · Synced` : `Role: ${userRole}`}
                        </span>
                      </div>
                      <p className="text-xs text-[#D9C5AE]/90 font-light">
                        Welcome to Aroma House, {completedOrder.customerName}. You are now signed in with{' '}
                        <span className="font-mono text-[#F5EFE6]">{completedOrder.customerEmail}</span> and can enjoy Eco Delivery on future orders.
                      </p>
                    </div>
                  ) : (
                    <div className="p-5 rounded-2xl bg-[#D6A66A]/15 border-2 border-[#D6A66A] shadow-[0_0_30px_rgba(214,166,106,0.2)] space-y-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 text-[#D6A66A] font-semibold text-sm">
                            <UserPlus className="w-4 h-4 shrink-0" />
                            <span>Save Your Details &amp; Join Aroma House</span>
                          </div>
                          <p className="text-xs text-[#F5EFE6]/85 font-light leading-relaxed">
                            Create a free Member account using the contact details from this order to unlock{' '}
                            <span className="text-[#D6A66A] font-medium">Eco Delivery</span> and earn{' '}
                            <span className="text-[#D6A66A] font-medium">+100 Welcome Beans</span>.
                          </p>
                        </div>
                      </div>

                      {!showCreateAccountForm ? (
                        <button
                          type="button"
                          onClick={() => setShowCreateAccountForm(true)}
                          className="w-full py-3.5 px-4 text-xs uppercase tracking-wider font-bold text-[#180D09] bg-[#D6A66A] hover:bg-[#c99557] rounded-xl transition-all shadow-lg flex items-center justify-center gap-2 cursor-pointer active:scale-95 ring-2 ring-[#D6A66A]/40"
                        >
                          <UserPlus className="w-4 h-4" />
                          <span>Create Account With Order Details</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      ) : (
                        <form onSubmit={handleCreateGuestAccount} noValidate className="space-y-3 pt-1 border-t border-[#D6A66A]/25">
                          <div className="p-3 rounded-xl bg-[#180D09]/70 border border-[#D6A66A]/20 text-[11px] font-mono text-[#D9C5AE] space-y-1">
                            <div>
                              <span className="text-[#D9C5AE]/60">Name: </span>
                              <span className="text-[#F5EFE6]">{completedOrder.customerName}</span>
                            </div>
                            <div>
                              <span className="text-[#D9C5AE]/60">Email: </span>
                              <span className="text-[#F5EFE6]">{completedOrder.customerEmail}</span>
                            </div>
                            <div>
                              <span className="text-[#D9C5AE]/60">Phone: </span>
                              <span className="text-[#F5EFE6]">{completedOrder.customerPhone}</span>
                            </div>
                          </div>

                          <div>
                            <label htmlFor="checkout-guest-password" className="block text-[11px] font-mono text-[#F5EFE6] mb-1">
                              Choose a Password (min. 6 characters) *
                            </label>
                            <div className="relative">
                              <input
                                id="checkout-guest-password"
                                type={showGuestPassword ? 'text' : 'password'}
                                placeholder="Enter password to activate account"
                                value={guestPassword}
                                onChange={(e) => handleGuestPasswordChange(e.target.value)}
                                onBlur={handleGuestPasswordBlur}
                                aria-invalid={Boolean(guestPasswordError)}
                                aria-describedby={guestPasswordError ? 'checkout-guest-password-error' : undefined}
                                className={`w-full text-xs pl-3.5 pr-10 py-2.5 bg-[#180D09]/90 border rounded-xl text-[#F5EFE6] placeholder-[#D9C5AE]/40 focus:outline-none transition-colors ${
                                  guestPasswordError
                                    ? 'border-rose-500/80 focus:border-rose-400'
                                    : 'border-[#D6A66A]/40 focus:border-[#D6A66A]'
                                }`}
                              />
                              <button
                                type="button"
                                onClick={() => setShowGuestPassword(!showGuestPassword)}
                                aria-label={showGuestPassword ? 'Hide password' : 'Show password'}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#D9C5AE]/70 hover:text-[#D6A66A] cursor-pointer"
                              >
                                {showGuestPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                              </button>
                            </div>
                            {guestPasswordError && (
                              <p id="checkout-guest-password-error" className="mt-1.5 text-[11px] font-mono text-rose-400 flex items-center gap-1.5">
                                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                                <span>{guestPasswordError}</span>
                              </p>
                            )}
                          </div>

                              {guestAccountError && (
                            <div className="p-2.5 rounded-xl bg-rose-950/70 border border-rose-500/40 text-xs text-rose-300 flex items-start justify-between gap-2">
                              <div className="flex items-start gap-2">
                                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                                <span>{guestAccountError}</span>
                              </div>
                              {(guestAccountError.toLowerCase().includes('already exists') ||
                                guestAccountError.toLowerCase().includes('already registered')) && (
                                <button
                                  type="button"
                                  onClick={handleOpenSignInModal}
                                  className="text-[11px] font-mono underline text-[#D6A66A] hover:text-[#F5EFE6] whitespace-nowrap shrink-0 cursor-pointer"
                                >
                                  Sign In
                                </button>
                              )}
                            </div>
                          )}

                          <div className="flex items-center gap-2 pt-1">
                            <button
                              type="submit"
                              disabled={isCreatingAccount}
                              className="flex-1 py-3 px-4 text-xs uppercase tracking-wider font-bold text-[#180D09] bg-[#D6A66A] hover:bg-[#c99557] rounded-xl transition-all shadow-md cursor-pointer disabled:opacity-50"
                            >
                              {isCreatingAccount ? 'Creating Account...' : 'Complete Account Setup'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setShowCreateAccountForm(false);
                                setGuestAccountError(null);
                              }}
                              className="px-3.5 py-3 text-xs text-[#D9C5AE] hover:text-[#F5EFE6] bg-[#180D09]/70 rounded-xl border border-[#D6A66A]/20 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="pt-2 flex justify-center">
                <button
                  onClick={handleClose}
                  className={`px-8 py-3 text-xs uppercase tracking-wider font-semibold rounded-xl transition-all cursor-pointer ${
                    orderedAsGuest && !guestAccountCreated
                      ? 'text-[#D9C5AE] hover:text-[#F5EFE6] border border-[#D6A66A]/30 bg-[#24150F]/80 hover:bg-[#38251D]'
                      : 'text-[#180D09] bg-[#D6A66A] hover:bg-[#c99557] shadow-lg'
                  }`}
                >
                  Return to Café
                </button>
              </div>
            </div>
          ) : (
            /* Checkout Form */
            <form onSubmit={handlePlaceOrder} noValidate className="space-y-6">
              {/* Pickup / Delivery Tab Selector */}
              <div className="space-y-2.5">
                <label className="block text-[11px] uppercase tracking-wider text-[#D9C5AE] font-mono">
                  Fulfillment Method
                </label>
                <div className="grid grid-cols-2 gap-3 p-1 bg-[#180D09]/80 rounded-xl border border-[#D6A66A]/20">
                  <button
                    type="button"
                    onClick={() => {
                      setDeliveryType('pickup');
                      setFieldErrors((prev) => {
                        const next = { ...prev };
                        delete next.address;
                        return next;
                      });
                    }}
                    className={`py-2.5 px-3 text-xs font-mono uppercase tracking-wider rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                      effectiveDeliveryType === 'pickup'
                        ? 'bg-[#D6A66A] text-[#180D09] font-bold shadow-md'
                        : 'text-[#D9C5AE] hover:text-[#F5EFE6]'
                    }`}
                  >
                    ☕ Atelier Pick-up (Free)
                  </button>
                  <button
                    type="button"
                    disabled={isGuest}
                    onClick={() => {
                      if (!isGuest) setDeliveryType('delivery');
                    }}
                    title={isGuest ? 'Sign in as a Member to unlock Eco Delivery' : 'Select Eco Delivery'}
                    className={`py-2.5 px-3 text-xs font-mono uppercase tracking-wider rounded-lg transition-all flex items-center justify-center gap-1.5 whitespace-nowrap ${
                      isGuest
                        ? 'bg-[#24150F]/60 text-[#D9C5AE]/45 border border-[#D6A66A]/10 cursor-not-allowed'
                        : effectiveDeliveryType === 'delivery'
                        ? 'bg-[#D6A66A] text-[#180D09] font-bold shadow-md cursor-pointer'
                        : 'text-[#D9C5AE] hover:text-[#F5EFE6] cursor-pointer'
                    }`}
                  >
                    {isGuest && <Lock className="w-3.5 h-3.5 text-[#D6A66A]/70 shrink-0" />}
                    <span>🛵 Eco Delivery (+$3.50)</span>
                  </button>
                </div>

                {isGuest && (
                  <div className="p-3 rounded-xl bg-[#24150F]/80 border border-[#D6A66A]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 text-[#D9C5AE]">
                      <Lock className="w-3.5 h-3.5 text-[#D6A66A] shrink-0" />
                      <span>Eco Delivery is locked for Guest checkout. Pick-up is available immediately.</span>
                    </div>
                    <button
                      type="button"
                      onClick={handleOpenSignInModal}
                      className="text-[11px] font-mono uppercase tracking-wider text-[#D6A66A] hover:text-[#F5EFE6] underline underline-offset-4 whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
                    >
                      Sign In to Unlock Delivery
                    </button>
                  </div>
                )}
              </div>

              {/* Customer Contact Details */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-mono uppercase tracking-widest text-[#D6A66A]">
                    Customer Information
                  </h4>
                  {currentCustomer ? (
                    <span className="text-[11px] font-mono text-emerald-400 flex items-center gap-1.5">
                      Atelier Member: {currentCustomer.name.split(' ')[0]} (+{Math.max(10, Math.round(cartTotal * 10))} Beans)
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono text-[#D9C5AE]/60">
                      Guest Checkout (Pick-up Only)
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="checkout-name" className="block text-[11px] text-[#D9C5AE]/80 font-mono mb-1">
                      Full Name *
                    </label>
                    <input
                      id="checkout-name"
                      type="text"
                      placeholder="e.g. Julian Vance"
                      value={name}
                      onChange={(e) => handleCheckoutFieldChange('name', e.target.value)}
                      onBlur={(e) => handleCheckoutFieldBlur('name', e.target.value)}
                      aria-invalid={Boolean(fieldErrors.name)}
                      aria-describedby={fieldErrors.name ? 'checkout-name-error' : undefined}
                      className={`w-full text-xs px-3.5 py-2.5 bg-[#180D09]/80 border rounded-xl text-[#F5EFE6] placeholder-[#D9C5AE]/30 focus:outline-none transition-colors ${
                        fieldErrors.name
                          ? 'border-rose-500/80 focus:border-rose-400'
                          : 'border-[#D6A66A]/25 focus:border-[#D6A66A]'
                      }`}
                    />
                    {fieldErrors.name && (
                      <p id="checkout-name-error" className="mt-1.5 text-[11px] font-mono text-rose-400 flex items-center gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{fieldErrors.name}</span>
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="checkout-phone" className="block text-[11px] text-[#D9C5AE]/80 font-mono mb-1">
                      Phone Number *
                    </label>
                    <input
                      id="checkout-phone"
                      type="tel"
                      placeholder="+1 (503) 555-0192"
                      value={phone}
                      onChange={(e) => handleCheckoutFieldChange('phone', e.target.value)}
                      onBlur={(e) => handleCheckoutFieldBlur('phone', e.target.value)}
                      aria-invalid={Boolean(fieldErrors.phone)}
                      aria-describedby={fieldErrors.phone ? 'checkout-phone-error' : undefined}
                      className={`w-full text-xs px-3.5 py-2.5 bg-[#180D09]/80 border rounded-xl text-[#F5EFE6] placeholder-[#D9C5AE]/30 focus:outline-none transition-colors ${
                        fieldErrors.phone
                          ? 'border-rose-500/80 focus:border-rose-400'
                          : 'border-[#D6A66A]/25 focus:border-[#D6A66A]'
                      }`}
                    />
                    {fieldErrors.phone && (
                      <p id="checkout-phone-error" className="mt-1.5 text-[11px] font-mono text-rose-400 flex items-center gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{fieldErrors.phone}</span>
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label htmlFor="checkout-email" className="block text-[11px] text-[#D9C5AE]/80 font-mono mb-1">
                    Email Address *
                  </label>
                  <input
                    id="checkout-email"
                    type="email"
                    placeholder="julian@example.com"
                    value={email}
                    onChange={(e) => handleCheckoutFieldChange('email', e.target.value)}
                    onBlur={(e) => handleCheckoutFieldBlur('email', e.target.value)}
                    aria-invalid={Boolean(fieldErrors.email)}
                    aria-describedby={fieldErrors.email ? 'checkout-email-error' : undefined}
                    className={`w-full text-xs px-3.5 py-2.5 bg-[#180D09]/80 border rounded-xl text-[#F5EFE6] placeholder-[#D9C5AE]/30 focus:outline-none transition-colors ${
                      fieldErrors.email
                        ? 'border-rose-500/80 focus:border-rose-400'
                        : 'border-[#D6A66A]/25 focus:border-[#D6A66A]'
                    }`}
                  />
                  {fieldErrors.email && (
                    <p id="checkout-email-error" className="mt-1.5 text-[11px] font-mono text-rose-400 flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{fieldErrors.email}</span>
                    </p>
                  )}
                </div>

                {effectiveDeliveryType === 'delivery' && (
                  <div>
                    <label htmlFor="checkout-address" className="block text-[11px] text-[#D9C5AE]/80 font-mono mb-1">
                      Delivery Address *
                    </label>
                    <input
                      id="checkout-address"
                      type="text"
                      placeholder="Street, Suite / Apt, Portland, OR"
                      value={address}
                      onChange={(e) => handleCheckoutFieldChange('address', e.target.value)}
                      onBlur={(e) => handleCheckoutFieldBlur('address', e.target.value)}
                      aria-invalid={Boolean(fieldErrors.address)}
                      aria-describedby={fieldErrors.address ? 'checkout-address-error' : undefined}
                      className={`w-full text-xs px-3.5 py-2.5 bg-[#180D09]/80 border rounded-xl text-[#F5EFE6] placeholder-[#D9C5AE]/30 focus:outline-none transition-colors ${
                        fieldErrors.address
                          ? 'border-rose-500/80 focus:border-rose-400'
                          : 'border-[#D6A66A]/25 focus:border-[#D6A66A]'
                      }`}
                    />
                    {fieldErrors.address && (
                      <p id="checkout-address-error" className="mt-1.5 text-[11px] font-mono text-rose-400 flex items-center gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{fieldErrors.address}</span>
                      </p>
                    )}
                  </div>
                )}

                <div>
                  <label htmlFor="checkout-notes" className="block text-[11px] text-[#D9C5AE]/80 font-mono mb-1">
                    Barista Instructions (Optional)
                  </label>
                  <input
                    id="checkout-notes"
                    type="text"
                    placeholder="e.g. Please grind beans for V60 or leave at counter"
                    value={specialNotes}
                    onChange={(e) => handleCheckoutFieldChange('specialNotes', e.target.value)}
                    onBlur={(e) => handleCheckoutFieldBlur('specialNotes', e.target.value)}
                    aria-invalid={Boolean(fieldErrors.specialNotes)}
                    aria-describedby={fieldErrors.specialNotes ? 'checkout-notes-error' : undefined}
                    className={`w-full text-xs px-3.5 py-2.5 bg-[#180D09]/80 border rounded-xl text-[#F5EFE6] placeholder-[#D9C5AE]/30 focus:outline-none transition-colors ${
                      fieldErrors.specialNotes
                        ? 'border-rose-500/80 focus:border-rose-400'
                        : 'border-[#D6A66A]/25 focus:border-[#D6A66A]'
                    }`}
                  />
                  {fieldErrors.specialNotes && (
                    <p id="checkout-notes-error" className="mt-1.5 text-[11px] font-mono text-rose-400 flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{fieldErrors.specialNotes}</span>
                    </p>
                  )}
                </div>
              </div>

              {formError && (
                <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-500/40 text-xs text-rose-300 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Order Summary Breakdown */}
              <div className="glass-card p-4 rounded-2xl border border-[#D6A66A]/20 space-y-2 font-mono text-xs tabular-nums">
                <div className="flex justify-between text-[#D9C5AE]/80">
                  <span>Items Subtotal ({cart.length} items)</span>
                  <span>${cartTotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-[#D9C5AE]/80">
                  <span>State &amp; City Tax ({taxRateLabel})</span>
                  <span>${tax.toFixed(2)}</span>
                </div>
                {effectiveDeliveryType === 'delivery' && (
                  <div className="flex justify-between text-[#D9C5AE]/80">
                    <span>Eco Delivery Fee</span>
                    <span>${deliveryFee.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-sm text-[#F5EFE6] pt-2 border-t border-[#D6A66A]/15">
                  <span>Total Amount</span>
                  <span className="text-[#D6A66A]">${grandTotal.toFixed(2)}</span>
                </div>
              </div>

              {/* Payment Demo Notice */}
              <div className="flex items-center gap-2 text-[11px] text-[#D9C5AE]/70 font-mono">
                <ShieldCheck className="w-4 h-4 text-[#D6A66A] shrink-0" />
                <span>Demo Checkout (Payment simulated; order records directly to live Admin panel)</span>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isPlacingOrder}
                className="w-full py-4 text-xs uppercase tracking-wider font-semibold text-[#180D09] bg-[#D6A66A] hover:bg-[#c99557] rounded-xl transition-all shadow-lg flex items-center justify-center gap-2 cursor-pointer active:scale-95 disabled:opacity-60"
              >
                <span>{isPlacingOrder ? 'Validating Order...' : `Confirm & Place Order · $${grandTotal.toFixed(2)}`}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

