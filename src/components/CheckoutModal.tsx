import React, { useState } from 'react';
import { X, CheckCircle2, Coffee, MapPin, Phone, Mail, Clock, ShieldCheck, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Order } from '../types';

export const CheckoutModal: React.FC = () => {
  const { isCheckoutOpen, setIsCheckoutOpen, cart, cartTotal, submitOrder, currentCustomer } = useApp();
  
  const [deliveryType, setDeliveryType] = useState<'pickup' | 'delivery'>('pickup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [specialNotes, setSpecialNotes] = useState('');
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);

  React.useEffect(() => {
    if (currentCustomer && isCheckoutOpen) {
      if (!name) setName(currentCustomer.name);
      if (!email) setEmail(currentCustomer.email);
      if (!phone && currentCustomer.phone) setPhone(currentCustomer.phone);
      if (!address && currentCustomer.deliveryAddress) setAddress(currentCustomer.deliveryAddress);
    }
  }, [currentCustomer, isCheckoutOpen]);

  if (!isCheckoutOpen) return null;

  const tax = cartTotal * 0.08;
  const deliveryFee = deliveryType === 'delivery' ? 3.50 : 0;
  const grandTotal = cartTotal + tax + deliveryFee;

  const handlePlaceOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || !phone) {
      alert('Please fill out all required contact fields');
      return;
    }
    if (deliveryType === 'delivery' && !address) {
      alert('Please enter your delivery address');
      return;
    }

    const newOrder = submitOrder({
      customerName: name,
      customerEmail: email,
      customerPhone: phone,
      deliveryType,
      deliveryAddress: deliveryType === 'delivery' ? address : undefined,
      specialNotes,
    });

    setCompletedOrder(newOrder);
  };

  const handleClose = () => {
    setIsCheckoutOpen(false);
    setCompletedOrder(null);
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
                  <span className="font-bold text-[#D6A66A]">#{completedOrder.id}</span>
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
                  <span className="text-[#D6A66A]">${completedOrder.totalAmount.toFixed(2)}</span>
                </div>
              </div>

              <div className="pt-4 flex justify-center">
                <button
                  onClick={handleClose}
                  className="px-8 py-3 text-xs uppercase tracking-wider font-semibold text-[#180D09] bg-[#D6A66A] rounded-xl hover:bg-[#c99557] transition-all cursor-pointer shadow-lg"
                >
                  Return to Café
                </button>
              </div>
            </div>
          ) : (
            /* Checkout Form */
            <form onSubmit={handlePlaceOrder} className="space-y-6">
              {/* Pickup / Delivery Tab Selector */}
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#D9C5AE] font-mono mb-2">
                  Fulfillment Method
                </label>
                <div className="grid grid-cols-2 gap-3 p-1 bg-[#180D09]/80 rounded-xl border border-[#D6A66A]/20">
                  <button
                    type="button"
                    onClick={() => setDeliveryType('pickup')}
                    className={`py-2.5 text-xs font-mono uppercase tracking-wider rounded-lg transition-all cursor-pointer ${
                      deliveryType === 'pickup'
                        ? 'bg-[#D6A66A] text-[#180D09] font-bold shadow-md'
                        : 'text-[#D9C5AE] hover:text-[#F5EFE6]'
                    }`}
                  >
                    ☕ Atelier Pick-up (Free)
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeliveryType('delivery')}
                    className={`py-2.5 text-xs font-mono uppercase tracking-wider rounded-lg transition-all cursor-pointer ${
                      deliveryType === 'delivery'
                        ? 'bg-[#D6A66A] text-[#180D09] font-bold shadow-md'
                        : 'text-[#D9C5AE] hover:text-[#F5EFE6]'
                    }`}
                  >
                    🛵 Eco Delivery (+$3.50)
                  </button>
                </div>
              </div>

              {/* Customer Contact Details */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-mono uppercase tracking-widest text-[#D6A66A]">
                    Customer Information
                  </h4>
                  {currentCustomer ? (
                    <span className="text-[11px] font-mono text-emerald-400 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      Atelier Member: {currentCustomer.name.split(' ')[0]} (+{Math.max(10, Math.round(cartTotal * 10))} Beans)
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono text-[#D9C5AE]/60">
                      Guest Checkout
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

                {deliveryType === 'delivery' && (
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
                    placeholder="e.g. Please grind beans for V60 or leave at door"
                    value={specialNotes}
                    onChange={(e) => setSpecialNotes(e.target.value)}
                    className="w-full text-xs px-3.5 py-2.5 bg-[#180D09]/80 border border-[#D6A66A]/25 rounded-xl text-[#F5EFE6] placeholder-[#D9C5AE]/30 focus:outline-none focus:border-[#D6A66A]"
                  />
                </div>
              </div>

              {/* Order Summary Breakdown */}
              <div className="glass-card p-4 rounded-2xl border border-[#D6A66A]/20 space-y-2 font-mono text-xs">
                <div className="flex justify-between text-[#D9C5AE]/80">
                  <span>Items Subtotal ({cart.length} items)</span>
                  <span>${cartTotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-[#D9C5AE]/80">
                  <span>State & City Tax (8%)</span>
                  <span>${tax.toFixed(2)}</span>
                </div>
                {deliveryType === 'delivery' && (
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
                <span>Confirm & Place Order · ${grandTotal.toFixed(2)}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
