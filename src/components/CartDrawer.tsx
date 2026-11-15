import React from 'react';
import { X, ShoppingBag, Plus, Minus, Trash2, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useTaxCalculation } from '../hooks/useTaxCalculation';

export const CartDrawer: React.FC = () => {
  const {
    isCartOpen,
    setIsCartOpen,
    cart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    cartTotal,
    cartCount,
    setIsCheckoutOpen,
    navigate,
  } = useApp();

  const { taxRateLabel, taxAmount: tax, grandTotal } = useTaxCalculation();

  if (!isCartOpen) return null;

  const handleProceed = () => {
    setIsCartOpen(false);
    setIsCheckoutOpen(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden bg-black/75 backdrop-blur-sm animate-in fade-in duration-300"
      onClick={() => setIsCartOpen(false)}
    >
      <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-screen max-w-md glass-panel border-l border-[#D6A66A]/25 flex flex-col justify-between shadow-2xl animate-in slide-in-from-right duration-300"
        >
          {/* Header */}
          <div className="p-6 border-b border-[#D6A66A]/15 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-[#D6A66A]" />
              <h3 className="font-serif text-xl text-[#F5EFE6] font-medium">
                Your Order ({cartCount})
              </h3>
            </div>
            <button
              onClick={() => setIsCartOpen(false)}
              aria-label="Close bag"
              className="p-2 text-[#D9C5AE] hover:text-[#D6A66A] rounded-full transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Cart Items List */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center space-y-4 py-16">
                <div className="w-16 h-16 rounded-full glass-card flex items-center justify-center text-[#D6A66A]/60 border border-[#D6A66A]/20">
                  <ShoppingBag className="w-8 h-8" />
                </div>
                <div className="space-y-1">
                  <p className="font-serif text-lg text-[#F5EFE6]">Your bag is currently empty</p>
                  <p className="text-xs text-[#D9C5AE]/70 font-light max-w-xs">
                    Explore our single-origin roasts and espresso concoctions to start your order.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setIsCartOpen(false);
                    navigate('menu');
                  }}
                  className="px-5 py-2.5 text-xs uppercase tracking-wider font-semibold text-[#180D09] bg-[#D6A66A] rounded-lg hover:bg-[#c99557] transition-all cursor-pointer"
                >
                  Browse Menu
                </button>
              </div>
            ) : (
              cart.map((item) => {
                const itemTotal = item.product.price * item.quantity;
                return (
                  <div
                    key={`${item.product.id}-${item.size}-${item.temperature}`}
                    className="glass-card rounded-xl p-3.5 border border-[#D6A66A]/15 flex gap-3.5 items-center justify-between"
                  >
                    {/* Item Image */}
                    <img
                      src={item.product.imageUrl}
                      alt={item.product.name}
                      className="w-16 h-16 rounded-lg object-cover bg-[#24150F] shrink-0"
                    />

                    {/* Metadata */}
                    <div className="flex-1 min-w-0 text-left space-y-1">
                      <h4 className="font-serif text-sm text-[#F5EFE6] font-medium truncate">
                        {item.product.name}
                      </h4>
                      <div className="text-[11px] text-[#D6A66A] font-mono">
                        {item.size || 'Grande'} · {item.temperature || 'Hot'}
                      </div>
                      {item.specialNotes && (
                        <p className="text-[10px] text-[#D9C5AE]/60 truncate italic">
                          "{item.specialNotes}"
                        </p>
                      )}
                      <div className="font-mono text-xs font-semibold text-[#F5EFE6]">
                        ${itemTotal.toFixed(2)}
                      </div>
                    </div>

                    {/* Controls: +/- and Delete */}
                    <div className="flex flex-col items-end gap-2 shrink-0">
                      <button
                        onClick={() => removeFromCart(item.product.id)}
                        className="text-[#D9C5AE]/60 hover:text-rose-400 p-1 transition-colors cursor-pointer"
                        title="Remove"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>

                      <div className="flex items-center gap-2 glass-panel px-2 py-0.5 rounded-md border border-[#D6A66A]/20">
                        <button
                          onClick={() => updateCartQuantity(item.product.id, -1)}
                          className="text-[#D9C5AE] hover:text-[#D6A66A] text-xs p-0.5 cursor-pointer"
                          aria-label="Decrease"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="font-mono text-xs font-semibold text-[#F5EFE6] w-4 text-center">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateCartQuantity(item.product.id, 1)}
                          className="text-[#D9C5AE] hover:text-[#D6A66A] text-xs p-0.5 cursor-pointer"
                          aria-label="Increase"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer & Checkout Trigger */}
          {cart.length > 0 && (
            <div className="p-6 border-t border-[#D6A66A]/20 space-y-4">
              <div className="space-y-1.5 text-xs font-mono">
                <div className="flex justify-between text-[#D9C5AE]/80">
                  <span>Subtotal</span>
                  <span>${cartTotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-[#D9C5AE]/80 tabular-nums">
                  <span>Estimated Tax ({taxRateLabel})</span>
                  <span>${tax.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm font-semibold text-[#F5EFE6] pt-2 border-t border-[#D6A66A]/15">
                  <span>Total Amount</span>
                  <span className="text-[#D6A66A]">${grandTotal.toFixed(2)}</span>
                </div>
              </div>

              <div className="space-y-2">
                <button
                  onClick={handleProceed}
                  className="w-full py-3.5 px-4 rounded-xl text-xs uppercase tracking-wider font-semibold text-[#180D09] bg-[#D6A66A] hover:bg-[#c99557] transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg active:scale-95"
                >
                  <span>Proceed to Checkout</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  onClick={clearCart}
                  className="w-full py-1 text-[11px] text-[#D9C5AE]/50 hover:text-rose-300 text-center transition-colors cursor-pointer"
                >
                  Clear Bag
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
