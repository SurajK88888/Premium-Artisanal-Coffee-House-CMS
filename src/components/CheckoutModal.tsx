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
  } = useApp();

  const [deliveryType, setDeliveryType] = useState<'pickup' | 'delivery'>('pickup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [specialNotes, setSpecialNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);

  // Guest post-order account creation state
  const [orderedAsGuest, setOrderedAsGuest] = useState(false);
  const [showCreateAccountForm, setShowCreateAccountForm] = useState(false);
  const [guestPassword, setGuestPassword] = useState('');
  const [showGuestPassword, setShowGuestPassword] = useState(false);
  const [isCreatingAccount, setIsCreatingAccount] = useState(false);
  const [guestAccountError, setGuestAccountError] = useState<string | null>(null);
  const [guestAccountCreated, setGuestAccountCreated] = useState(false);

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

  if (!isCheckoutOpen) return null;

  const effectiveDeliveryType: 'pickup' | 'delivery' = isGuest ? 'pickup' : deliveryType;
  const tax = cartTotal * 0.08;
  const deliveryFee = effectiveDeliveryType === 'delivery' ? 3.5 : 0;
  const grandTotal = cartTotal + tax + deliveryFee;

  const handlePlaceOrder = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!name.trim() || !email.trim() || !phone.trim()) {
      setFormError('Please fill out all required contact fields.');
      return;
    }

    const safeDeliveryType: 'pickup' | 'delivery' = isGuest ? 'pickup' : deliveryType;
    if (safeDeliveryType === 'delivery' && !address.trim()) {
      setFormError('Please enter your delivery address.');
      return;
    }

    const wasGuest = !currentCustomer;
    const newOrder = submitOrder({
      customerName: name.trim(),
      customerEmail: email.trim(),
      customerPhone: phone.trim(),
      deliveryType: safeDeliveryType,
      deliveryAddress: safeDeliveryType === 'delivery' ? address.trim() : undefined,
      specialNotes: specialNotes.trim() || undefined,
    });

    setOrderedAsGuest(wasGuest);
    setShowCreateAccountForm(false);
    setGuestPassword('');
    setGuestAccountError(null);
    setGuestAccountCreated(false);
    setCompletedOrder(newOrder);
  };

  const handleCreateGuestAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!completedOrder) return;

    setGuestAccountError(null);
    if (guestPassword.trim().length < 6) {
      setGuestAccountError('Password must be at least 6 characters long.');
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
      });
      setIsCreatingAccount(false);

      if (!res.success) {
        setGuestAccountError(res.error || 'Could not create account.');
      } else {
        setGuestAccountCreated(true);
        setShowCreateAccountForm(false);
        setGuestPassword('');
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
    setIsProfileOpen(true);
  };

  const handleClose = () => {
    setIsCheckoutOpen(false);
    setCompletedOrder(null);
    setFormError(null);
    setOrderedAsGuest(false);
    setShowCreateAccountForm(false);
    setGuestPassword('');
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
                    <div className="p-5 rounded-2xl bg-emerald-950/60 border border-emerald-500/40 space-y-2 animate-in fade-in duration-200">
                      <div className="flex items-center gap-2 text-emerald-300 font-semibold text-sm">
                        <Award className="w-5 h-5 shrink-0" />
                        <span>Member Account Created · +100 Welcome Beans Awarded!</span>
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
                        <form onSubmit={handleCreateGuestAccount} className="space-y-3 pt-1 border-t border-[#D6A66A]/25">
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
                            <label className="block text-[11px] font-mono text-[#F5EFE6] mb-1">
                              Choose a Password (min. 6 characters) *
                            </label>
                            <div className="relative">
                              <input
                                type={showGuestPassword ? 'text' : 'password'}
                                required
                                minLength={6}
                                placeholder="Enter password to activate account"
                                value={guestPassword}
                                onChange={(e) => setGuestPassword(e.target.value)}
                                className="w-full text-xs pl-3.5 pr-10 py-2.5 bg-[#180D09]/90 border border-[#D6A66A]/40 rounded-xl text-[#F5EFE6] placeholder-[#D9C5AE]/40 focus:outline-none focus:border-[#D6A66A]"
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
                          </div>

                          {guestAccountError && (
                            <div className="p-2.5 rounded-xl bg-rose-950/70 border border-rose-500/40 text-xs text-rose-300 flex items-start justify-between gap-2">
                              <div className="flex items-start gap-2">
                                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                                <span>{guestAccountError}</span>
                              </div>
                              {guestAccountError.toLowerCase().includes('already exists') && (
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
            <form onSubmit={handlePlaceOrder} className="space-y-6">
              {/* Pickup / Delivery Tab Selector */}
              <div className="space-y-2.5">
                <label className="block text-[11px] uppercase tracking-wider text-[#D9C5AE] font-mono">
                  Fulfillment Method
                </label>
                <div className="grid grid-cols-2 gap-3 p-1 bg-[#180D09]/80 rounded-xl border border-[#D6A66A]/20">
                  <button
                    type="button"
                    onClick={() => setDeliveryType('pickup')}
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
                    <label className="block text-[11px] text-[#D9C5AE]/80 font-mono mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Julian Vance"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full text-xs px-3.5 py-2.5 bg-[#180D09]/80 border border-[#D6A66A]/25 rounded-xl text-[#F5EFE6] placeholder-[#D9C5AE]/30 focus:outline-none focus:border-[#D6A66A]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-[#D9C5AE]/80 font-mono mb-1">
                      Phone Number *
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="+1 (503) 555-0192"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full text-xs px-3.5 py-2.5 bg-[#180D09]/80 border border-[#D6A66A]/25 rounded-xl text-[#F5EFE6] placeholder-[#D9C5AE]/30 focus:outline-none focus:border-[#D6A66A]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-[#D9C5AE]/80 font-mono mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="julian@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full text-xs px-3.5 py-2.5 bg-[#180D09]/80 border border-[#D6A66A]/25 rounded-xl text-[#F5EFE6] placeholder-[#D9C5AE]/30 focus:outline-none focus:border-[#D6A66A]"
                  />
                </div>

                {effectiveDeliveryType === 'delivery' && (
                  <div>
                    <label className="block text-[11px] text-[#D9C5AE]/80 font-mono mb-1">
                      Delivery Address *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Street, Suite / Apt, Portland, OR"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="w-full text-xs px-3.5 py-2.5 bg-[#180D09]/80 border border-[#D6A66A]/25 rounded-xl text-[#F5EFE6] placeholder-[#D9C5AE]/30 focus:outline-none focus:border-[#D6A66A]"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-[11px] text-[#D9C5AE]/80 font-mono mb-1">
                    Barista Instructions (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Please grind beans for V60 or leave at counter"
                    value={specialNotes}
                    onChange={(e) => setSpecialNotes(e.target.value)}
                    className="w-full text-xs px-3.5 py-2.5 bg-[#180D09]/80 border border-[#D6A66A]/25 rounded-xl text-[#F5EFE6] placeholder-[#D9C5AE]/30 focus:outline-none focus:border-[#D6A66A]"
                  />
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
                  <span>State &amp; City Tax (8%)</span>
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
                className="w-full py-4 text-xs uppercase tracking-wider font-semibold text-[#180D09] bg-[#D6A66A] hover:bg-[#c99557] rounded-xl transition-all shadow-lg flex items-center justify-center gap-2 cursor-pointer active:scale-95"
              >
                <span>Confirm &amp; Place Order · ${grandTotal.toFixed(2)}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

