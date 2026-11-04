import React, { useState } from 'react';
import { Search, Sparkles, Plus, Eye, Flame, MapPin, Coffee, Filter } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Product } from '../types';

export const MenuSection: React.FC = () => {
  const { products, categories, setSelectedProduct, addToCart, navigate } = useApp();
  
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [roastFilter, setRoastFilter] = useState<string>('all');

  // Filter products dynamically
  const filteredProducts = products.filter((product) => {
    // Only available items
    if (!product.isAvailable) return false;

    // Category match
    if (selectedCategory !== 'all' && product.category !== selectedCategory) {
      return false;
    }

    // Roast match
    if (roastFilter !== 'all' && product.roastLevel !== roastFilter) {
      return false;
    }

    // Search query match
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const nameMatch = product.name.toLowerCase().includes(q);
      const descMatch = product.description.toLowerCase().includes(q);
      const originMatch = product.origin?.toLowerCase().includes(q);
      const notesMatch = product.tastingNotes?.some((n) => n.toLowerCase().includes(q));
      if (!nameMatch && !descMatch && !originMatch && !notesMatch) return false;
    }

    return true;
  });

  return (
    <div className="min-h-screen pt-28 pb-24 bg-[#180D09]">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        {/* Header */}
        <div className="max-w-3xl space-y-4 mb-10 text-left">
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.25em] text-[#D6A66A]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>The Full Atelier Roster</span>
            <span aria-hidden="true" className="text-[#76513C]">·</span>
            <span className="text-[#D9C5AE]/80">Freshly Roasted</span>
          </div>

          <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl text-[#F5EFE6] font-normal tracking-tight">
            Our Specialty Menu
          </h1>

          <p className="text-sm sm:text-base text-[#D9C5AE] font-light leading-relaxed">
            From single-origin pour-overs pulled at 201°F to cold-drip elixirs and hand-laminated French pastries baked fresh every morning.
          </p>
        </div>

        {/* Filter Toolbar (Search + Category Tabs + Roast Filter) */}
        <div className="glass-panel p-4 sm:p-5 rounded-2xl border border-[#D6A66A]/20 mb-10 space-y-4">
          <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
            {/* Search Input */}
            <div className="relative w-full md:w-80">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#D9C5AE]/50" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search roasts, notes, or origin..."
                className="w-full text-xs pl-10 pr-4 py-2.5 bg-[#24150F]/80 border border-[#D6A66A]/20 rounded-xl text-[#F5EFE6] placeholder-[#D9C5AE]/40 focus:outline-none focus:border-[#D6A66A]"
              />
            </div>

            {/* Roast Level Selector */}
            <div className="w-full md:w-auto flex items-center gap-2 text-xs font-mono">
              <span className="text-[#D9C5AE]/60 hidden sm:inline">Roast:</span>
              <select
                value={roastFilter}
                onChange={(e) => setRoastFilter(e.target.value)}
                className="bg-[#24150F] border border-[#D6A66A]/20 rounded-lg px-3 py-2 text-xs text-[#F5EFE6] focus:outline-none focus:border-[#D6A66A] cursor-pointer"
              >
                <option value="all">All Roast Profiles</option>
                <option value="Light">Light Roast</option>
                <option value="Medium">Medium Roast</option>
                <option value="Medium-Dark">Medium-Dark Roast</option>
                <option value="Dark">Dark Roast</option>
              </select>
            </div>
          </div>

          {/* Category Tabs (Segmented Buttons) */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-1 scrollbar-none">
            {categories.map((cat) => {
              const isActive = selectedCategory === cat.slug;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.slug)}
                  className={`px-4 py-2 text-xs uppercase tracking-wider font-mono rounded-lg transition-all shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-[#D6A66A] text-[#180D09] font-bold shadow-md'
                      : 'glass-card text-[#D9C5AE] hover:text-[#F5EFE6] border border-[#D6A66A]/15'
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Product Cards Grid (3-column layout per E-Commerce guidelines) */}
        {filteredProducts.length === 0 ? (
          <div className="glass-panel rounded-3xl p-16 text-center space-y-4 max-w-lg mx-auto">
            <div className="w-16 h-16 rounded-full glass-card mx-auto flex items-center justify-center text-[#D6A66A]">
              <Coffee className="w-8 h-8" />
            </div>
            <h3 className="font-serif text-xl text-[#F5EFE6]">No Offerings Found</h3>
            <p className="text-xs text-[#D9C5AE]/70 font-light">
              No coffee or pastries match your current filter criteria. Try adjusting the search or category filter.
            </p>
            <button
              onClick={() => {
                setSelectedCategory('all');
                setSearchQuery('');
                setRoastFilter('all');
              }}
              className="px-5 py-2 text-xs font-semibold uppercase tracking-wider text-[#180D09] bg-[#D6A66A] rounded-lg"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {filteredProducts.map((product) => (
              <div
                key={product.id}
                onClick={() => setSelectedProduct(product)}
                className="glass-card rounded-2xl overflow-hidden border border-[#D6A66A]/15 hover:border-[#D6A66A]/40 flex flex-col justify-between group transition-all duration-300 cursor-pointer shadow-lg hover:-translate-y-1"
              >
                {/* Product Imagery */}
                <div className="relative aspect-[4/3] bg-[#24150F] overflow-hidden">
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#24150F] via-transparent to-black/30 pointer-events-none" />

                  {/* Badge */}
                  {product.badge && (
                    <div className="absolute top-3 left-3 glass-panel px-2.5 py-1 rounded-md text-[10px] font-mono uppercase tracking-wider text-[#D6A66A] border border-[#D6A66A]/30">
                      {product.badge}
                    </div>
                  )}

                  {/* Price Tag */}
                  <div className="absolute bottom-3 right-3 glass-panel px-3 py-1 rounded-md text-xs font-mono font-semibold text-[#F5EFE6] border border-[#D6A66A]/20">
                    ${product.price.toFixed(2)}
                  </div>
                </div>

                {/* Card Content */}
                <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between text-left space-y-4">
                  <div className="space-y-2">
                    {/* Category & Origin */}
                    <div className="flex items-center justify-between text-[11px] font-mono text-[#D6A66A]">
                      <span className="uppercase tracking-wider">
                        {product.category.replace('-', ' ')}
                      </span>
                      {product.roastLevel && (
                        <span className="text-[#D9C5AE]/60">{product.roastLevel} Roast</span>
                      )}
                    </div>

                    {/* Title */}
                    <h3 className="font-serif text-xl text-[#F5EFE6] font-medium leading-snug group-hover:text-[#D6A66A] transition-colors">
                      {product.name}
                    </h3>

                    {/* Description */}
                    <p className="text-xs text-[#D9C5AE]/80 font-light leading-relaxed line-clamp-2">
                      {product.description}
                    </p>

                    {/* Tasting notes */}
                    {product.tastingNotes && product.tastingNotes.length > 0 && (
                      <div className="pt-1 flex items-center gap-1.5 flex-wrap text-[11px] text-[#D6A66A]/90 font-mono">
                        {product.tastingNotes.slice(0, 3).map((note, idx) => (
                          <React.Fragment key={note}>
                            {idx > 0 && <span className="text-[#76513C]">·</span>}
                            <span>{note}</span>
                          </React.Fragment>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Actions Bar */}
                  <div className="pt-4 border-t border-[#D6A66A]/10 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedProduct(product);
                      }}
                      className="px-3 py-1.5 text-xs text-[#D9C5AE] hover:text-[#D6A66A] rounded-lg transition-colors flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Details</span>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        addToCart(product, 1);
                      }}
                      className="px-4 py-2 text-xs font-semibold text-[#180D09] bg-[#D6A66A] hover:bg-[#c99557] rounded-lg transition-all flex items-center gap-1.5 shadow-md active:scale-95 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add to Bag</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
