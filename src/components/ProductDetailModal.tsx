import React, { useState, useEffect } from 'react';
import { X, Flame, MapPin, Sparkles, Plus, Minus, ShoppingBag, Check } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CartItem } from '../types';

export const ProductDetailModal: React.FC = () => {
  const { selectedProduct, setSelectedProduct, addToCart } = useApp();
  const [selectedSize, setSelectedSize] = useState<CartItem['size']>('Grande (12oz)');
  const [selectedTemp, setSelectedTemp] = useState<CartItem['temperature']>('Hot');
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');
  const [addedAnimation, setAddedAnimation] = useState(false);

  useEffect(() => {
    // Reset state when product opens
    if (selectedProduct) {
      setSelectedSize('Grande (12oz)');
      setSelectedTemp(selectedProduct.category === 'cold-coffee' ? 'Iced' : 'Hot');
      setQuantity(1);
      setNotes('');
      setAddedAnimation(false);
    }
  }, [selectedProduct]);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedProduct(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setSelectedProduct]);

  if (!selectedProduct) return null;

  // Dynamic price calculation
  const sizePriceAdjustment =
    selectedSize === 'Regular (8oz)' ? 0 : selectedSize === 'Grande (12oz)' ? 0.5 : 1.0;
  const unitPrice = selectedProduct.price + sizePriceAdjustment;
  const totalPrice = unitPrice * quantity;

  const handleAdd = () => {
    addToCart(selectedProduct, quantity, selectedSize, selectedTemp, notes);
    setAddedAnimation(true);
    setTimeout(() => {
      setSelectedProduct(null);
    }, 600);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
      onClick={() => setSelectedProduct(null)}
    >
      {/* Modal Dialog Card */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-3xl glass-panel rounded-3xl overflow-hidden border border-[#D6A66A]/30 shadow-2xl max-h-[90vh] flex flex-col md:flex-row animate-in zoom-in-95 duration-200"
      >
        {/* Close Button */}
        <button
          onClick={() => setSelectedProduct(null)}
          aria-label="Close modal"
          className="absolute top-4 right-4 z-20 p-2 glass-panel text-[#F5EFE6] hover:text-[#D6A66A] rounded-full transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Left Column: Imagery & Terroir Badges */}
        <div className="md:w-5/12 relative bg-[#24150F] min-h-[240px] md:min-h-full">
          <img
            src={selectedProduct.imageUrl}
            alt={selectedProduct.name}
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#180D09] via-transparent to-black/40 pointer-events-none" />

          {/* Terroir / Origin Overlay */}
          <div className="absolute bottom-4 left-4 right-4 space-y-1">
            {selectedProduct.origin && (
              <div className="flex items-center gap-1.5 text-xs text-[#D6A66A] font-mono">
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{selectedProduct.origin}</span>
              </div>
            )}
            {selectedProduct.roastLevel && (
              <div className="flex items-center gap-1.5 text-[11px] text-[#D9C5AE]/80 font-mono">
                <Flame className="w-3.5 h-3.5 shrink-0 text-amber-500" />
                <span>{selectedProduct.roastLevel} Roast Profile</span>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Beverage Specifications & Customizer */}
        <div className="md:w-7/12 p-6 sm:p-8 flex flex-col justify-between overflow-y-auto">
          <div className="space-y-5">
            {/* Category and Calories */}
            <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider text-[#D6A66A]">
              <span>{selectedProduct.category.replace('-', ' ')}</span>
              {selectedProduct.calories && (
                <span className="text-[#D9C5AE]/60">{selectedProduct.calories} kcal</span>
              )}
            </div>

            {/* Title & Description */}
            <div>
              <h2 className="font-serif text-2xl sm:text-3xl text-[#F5EFE6] font-normal leading-tight">
                {selectedProduct.name}
              </h2>
              <p className="mt-2 text-sm text-[#D9C5AE] leading-relaxed font-light">
                {selectedProduct.description}
              </p>
            </div>

            {/* Tasting Notes */}
            {selectedProduct.tastingNotes && selectedProduct.tastingNotes.length > 0 && (
              <div>
                <span className="block text-[11px] uppercase tracking-widest text-[#D6A66A] font-mono mb-1.5">
                  Tasting Profile
                </span>
                <div className="flex items-center gap-2 flex-wrap">
                  {selectedProduct.tastingNotes.map((note) => (
                    <span
                      key={note}
                      className="px-2.5 py-1 text-xs text-[#F5EFE6] glass-card rounded-md border border-[#D6A66A]/20 font-light"
                    >
                      {note}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Ingredients */}
            {selectedProduct.ingredients && selectedProduct.ingredients.length > 0 && (
              <div>
                <span className="block text-[11px] uppercase tracking-widest text-[#D6A66A] font-mono mb-1">
                  Craft Ingredients
                </span>
                <p className="text-xs text-[#D9C5AE]/80 font-light">
                  {selectedProduct.ingredients.join(' · ')}
                </p>
              </div>
            )}

            {/* Customization: Size & Temperature */}
            <div className="space-y-3 pt-2 border-t border-[#D6A66A]/15">
              {/* Size Selector */}
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#D9C5AE] font-mono mb-1.5">
                  Select Size
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['Regular (8oz)', 'Grande (12oz)', 'Atelier (16oz)'] as CartItem['size'][]).map(
                    (size) => (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setSelectedSize(size)}
                        className={`py-2 px-1 text-xs text-center rounded-lg border transition-all cursor-pointer font-mono ${
                          selectedSize === size
                            ? 'bg-[#D6A66A] text-[#180D09] border-[#D6A66A] font-semibold'
                            : 'glass-card text-[#D9C5AE] border-[#D6A66A]/20 hover:border-[#D6A66A]/40'
                        }`}
                      >
                        {size?.split(' ')[0]}
                      </button>
                    )
                  )}
                </div>
              </div>

              {/* Temperature Selector */}
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#D9C5AE] font-mono mb-1.5">
                  Preparation
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['Hot', 'Iced'] as CartItem['temperature'][]).map((temp) => (
                    <button
                      key={temp}
                      type="button"
                      onClick={() => setSelectedTemp(temp)}
                      className={`py-2 text-xs text-center rounded-lg border transition-all cursor-pointer font-mono ${
                        selectedTemp === temp
                          ? 'bg-[#D6A66A] text-[#180D09] border-[#D6A66A] font-semibold'
                          : 'glass-card text-[#D9C5AE] border-[#D6A66A]/20 hover:border-[#D6A66A]/40'
                      }`}
                    >
                      {temp === 'Hot' ? '☕ Hot Brew' : '🧊 Over Ice'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Special Barista Instructions */}
              <div>
                <input
                  type="text"
                  placeholder="Barista notes (e.g. oat milk, extra hot, no syrup)..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full text-xs px-3 py-2 bg-[#24150F]/70 border border-[#D6A66A]/20 rounded-lg text-[#F5EFE6] placeholder-[#D9C5AE]/40 focus:outline-none focus:border-[#D6A66A]"
                />
              </div>
            </div>
          </div>

          {/* Bottom Bar: Quantity & Add to Cart */}
          <div className="mt-6 pt-4 border-t border-[#D6A66A]/20 flex items-center justify-between gap-4">
            {/* Quantity Stepper */}
            <div className="flex items-center gap-3 glass-card px-3 py-1.5 rounded-lg border border-[#D6A66A]/20">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="text-[#D9C5AE] hover:text-[#D6A66A] p-0.5 cursor-pointer"
                aria-label="Decrease quantity"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="font-mono text-sm font-semibold text-[#F5EFE6] w-6 text-center">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                className="text-[#D9C5AE] hover:text-[#D6A66A] p-0.5 cursor-pointer"
                aria-label="Increase quantity"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {/* Total and Add Button */}
            <button
              onClick={handleAdd}
              className={`flex-1 py-3 px-4 rounded-xl text-xs uppercase tracking-wider font-semibold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg ${
                addedAnimation
                  ? 'bg-emerald-600 text-white'
                  : 'bg-[#D6A66A] text-[#180D09] hover:bg-[#c99557] active:scale-95'
              }`}
            >
              {addedAnimation ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Added to Bag!</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-4 h-4" />
                  <span>Add · ${totalPrice.toFixed(2)}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
