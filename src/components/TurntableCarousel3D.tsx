import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ChevronLeft, ChevronRight, Eye, Plus, Sparkles, Compass } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Product } from '../types';

export const TurntableCarousel3D: React.FC = () => {
  const { products, setSelectedProduct, addToCart, navigate } = useApp();
  
  // Filter featured products (or take first 6 active products)
  const featuredProducts = products.filter((p) => p.isFeatured && p.isAvailable).slice(0, 6);
  const items = featuredProducts.length >= 4 ? featuredProducts : products.slice(0, 6);
  const count = items.length;

  const [rotation, setRotation] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [currentX, setCurrentX] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [radius, setRadius] = useState(240);

  const containerRef = useRef<HTMLDivElement>(null);
  const angleStep = 360 / (count || 1);

  // Responsive radius calculation for desktop / tablet / mobile
  useEffect(() => {
    const updateRadius = () => {
      const width = window.innerWidth;
      if (width < 640) {
        setRadius(145); // Mobile
      } else if (width < 1024) {
        setRadius(195); // Tablet
      } else {
        setRadius(240); // Desktop
      }
    };
    updateRadius();
    window.addEventListener('resize', updateRadius);
    return () => window.removeEventListener('resize', updateRadius);
  }, []);

  // Continuous auto-rotation when not hovered or dragged
  useEffect(() => {
    if (isHovered || isDragging) return;
    const interval = setInterval(() => {
      setRotation((prev) => prev - 0.18);
    }, 24);
    return () => clearInterval(interval);
  }, [isHovered, isDragging]);

  // Determine current active item index closest to front (angle = 0 mod 360)
  const normalizedRotation = ((-rotation % 360) + 360) % 360;
  const activeIndex = Math.round(normalizedRotation / angleStep) % count;
  const activeProduct = items[activeIndex] || items[0];

  const rotateTo = useCallback(
    (index: number) => {
      // Calculate closest target angle
      const targetAngle = -index * angleStep;
      // Find nearest multiple of 360
      const currentFullRotations = Math.round(rotation / 360) * 360;
      setRotation(currentFullRotations + targetAngle);
    },
    [angleStep, rotation]
  );

  const handlePrev = () => {
    setRotation((prev) => Math.round((prev + angleStep) / angleStep) * angleStep);
  };

  const handleNext = () => {
    setRotation((prev) => Math.round((prev - angleStep) / angleStep) * angleStep);
  };

  // Mouse & Touch Drag Interaction
  const handleTouchStart = (e: React.TouchEvent) => {
    setIsDragging(true);
    setStartX(e.touches[0].clientX);
    setCurrentX(e.touches[0].clientX);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging) return;
    const x = e.touches[0].clientX;
    const delta = x - currentX;
    setCurrentX(x);
    setRotation((prev) => prev + delta * 0.45);
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setStartX(e.clientX);
    setCurrentX(e.clientX);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    const delta = e.clientX - currentX;
    setCurrentX(e.clientX);
    setRotation((prev) => prev + delta * 0.45);
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  if (!items.length) return null;

  return (
    <section
      id="featured-carousel"
      className="relative py-12 sm:py-16 overflow-hidden bg-[#180D09] border-t border-[#D6A66A]/10 select-none"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        setIsHovered(false);
        setIsDragging(false);
      }}
    >
      {/* Background Ambience & Spotlights */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[400px] bg-[#38251D]/35 rounded-full blur-[130px] pointer-events-none" />
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[350px] h-[350px] bg-[#D6A66A]/10 rounded-full blur-[90px] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10 text-center">
        {/* Section Header */}
        <div className="max-w-2xl mx-auto space-y-2 mb-6 sm:mb-8">
          <div className="flex items-center justify-center gap-2 text-xs uppercase tracking-[0.25em] text-[#D6A66A]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Interactive 3D Showcase</span>
            <span aria-hidden="true" className="text-[#76513C]">·</span>
            <span className="text-[#D9C5AE]/80">360° Cylindrical Turntable</span>
          </div>

          <h2 className="font-serif text-2xl sm:text-3xl md:text-4xl text-[#F5EFE6] font-normal tracking-tight">
            Curated Artisanal Masterpieces
          </h2>

          <p className="text-xs sm:text-sm text-[#D9C5AE]/90 font-light max-w-lg mx-auto">
            Drag, swipe, or rotate to explore each roast’s elevation, terroir, and intricate tasting notes.
          </p>
        </div>

        {/* 3D Cylindrical Turntable Viewport */}
        <div
          ref={containerRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          className="relative w-full h-[310px] sm:h-[350px] lg:h-[380px] flex items-center justify-center perspective-1200 cursor-grab active:cursor-grabbing touch-pan-y"
        >
          {/* Turntable Floor Platform Glow */}
          <div
            className="absolute top-1/2 left-1/2 -translate-x-1/2 translate-y-[90px] sm:translate-y-[110px] w-[340px] sm:w-[460px] h-[85px] rounded-[100%] border border-[#D6A66A]/20 pointer-events-none"
            style={{
              background: 'radial-gradient(ellipse at center, rgba(214,166,106,0.18) 0%, rgba(36,21,15,0) 70%)',
              transform: 'translate(-50%, 0) rotateX(75deg)',
            }}
          />

          {/* Rotating 3D Cylinder Container */}
          <div
            className="relative w-full h-full flex items-center justify-center preserve-3d transition-transform duration-100 ease-out"
            style={{
              transform: `rotateY(${rotation}deg)`,
            }}
          >
            {items.map((product, index) => {
              const itemAngle = index * angleStep;
              const isCurrent = index === activeIndex;

              // Calculate relative angle to viewer for optical opacity/depth
              const relativeAngle = ((itemAngle + rotation) % 360 + 360) % 360;
              const isBehind = relativeAngle > 90 && relativeAngle < 270;

              return (
                <div
                  key={product.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!isCurrent) {
                      rotateTo(index);
                    } else {
                      setSelectedProduct(product);
                    }
                  }}
                  className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[185px] sm:w-[210px] lg:w-[230px] transition-all duration-300"
                  style={{
                    transform: `rotateY(${itemAngle}deg) translateZ(${radius}px) scale(${
                      isCurrent ? 1.02 : isBehind ? 0.72 : 0.86
                    })`,
                    opacity: isBehind ? 0.35 : isCurrent ? 1 : 0.8,
                    filter: isBehind ? 'blur(2px)' : isCurrent ? 'drop-shadow(0 15px 25px rgba(0,0,0,0.8))' : 'none',
                    zIndex: isCurrent ? 30 : isBehind ? 5 : 15,
                  }}
                >
                  {/* Glassmorphic Card Container */}
                  <div
                    className={`rounded-xl p-3 sm:p-3.5 transition-all duration-500 text-left border ${
                      isCurrent
                        ? 'glass-panel border-[#D6A66A]/60 shadow-[0_0_25px_rgba(214,166,106,0.22)]'
                        : 'glass-card border-[#D6A66A]/15 opacity-85'
                    }`}
                  >
                    {/* Coffee Image Container with Dynamic Glass Look */}
                    <div className="relative w-full h-26 sm:h-30 rounded-lg overflow-hidden bg-[#24150F] mb-2 group shadow-inner">
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                        loading="lazy"
                      />

                      {/* Origin tag */}
                      {product.origin && (
                        <div className="absolute top-1.5 left-1.5 glass-panel px-1.5 py-0.5 rounded text-[9px] uppercase font-mono tracking-wider text-[#D6A66A]">
                          {product.origin.split(',')[0]}
                        </div>
                      )}

                      {/* Price badge */}
                      <div className="absolute bottom-1.5 right-1.5 glass-panel px-2 py-0.5 rounded font-mono text-[11px] font-semibold text-[#F5EFE6]">
                        ${product.price.toFixed(2)}
                      </div>
                    </div>

                    {/* Product Metadata */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[10px] text-[#D9C5AE]/70 font-mono">
                        <span className="uppercase tracking-wider text-[#D6A66A]">
                          {product.category.replace('-', ' ')}
                        </span>
                        {product.roastLevel && <span>{product.roastLevel}</span>}
                      </div>

                      <h3 className="font-serif text-sm sm:text-base font-medium text-[#F5EFE6] line-clamp-1">
                        {product.name}
                      </h3>

                      <p className="text-[11px] text-[#D9C5AE]/80 line-clamp-1 font-light leading-snug">
                        {product.description}
                      </p>

                      {/* Tasting Notes Tags */}
                      {product.tastingNotes && product.tastingNotes.length > 0 && (
                        <div className="pt-1 text-[10px] text-[#D6A66A]/90 font-mono flex items-center gap-1 flex-wrap">
                          {product.tastingNotes.slice(0, 2).map((note, idx) => (
                            <React.Fragment key={note}>
                              {idx > 0 && <span className="text-[#76513C]">·</span>}
                              <span>{note}</span>
                            </React.Fragment>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Card Actions */}
                    <div className="mt-2.5 pt-2 border-t border-[#D6A66A]/15 flex items-center justify-between gap-1.5">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedProduct(product);
                        }}
                        className="px-2 py-1 text-[11px] text-[#D9C5AE] hover:text-[#D6A66A] hover:bg-[#38251D]/60 rounded transition-colors flex items-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3 h-3" />
                        <span>Details</span>
                      </button>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          addToCart(product, 1);
                        }}
                        className="px-2.5 py-1 text-[11px] font-semibold text-[#180D09] bg-[#D6A66A] hover:bg-[#c99557] rounded transition-all flex items-center gap-1 shadow-sm cursor-pointer active:scale-95"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Add</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Carousel Stepper Controls & Active Indicator */}
        <div className="mt-5 flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 max-w-4xl mx-auto pt-4 border-t border-[#D6A66A]/10">
          {/* Active Product Spotlight Snippet */}
          <div className="text-center sm:text-left">
            <span className="text-[10px] uppercase tracking-widest text-[#D6A66A] font-mono">
              In Focus: {activeProduct.name}
            </span>
            <div className="text-[11px] text-[#D9C5AE]/70 font-light mt-0.5">
              ${activeProduct.price.toFixed(2)} — {activeProduct.origin || 'Single Origin Roast'}
            </div>
          </div>

          {/* Stepper Buttons and Indicators */}
          <div className="flex items-center gap-3">
            <button
              onClick={handlePrev}
              aria-label="Previous beverage"
              className="p-2 glass-card hover:bg-[#38251D] text-[#F5EFE6] hover:text-[#D6A66A] rounded-full transition-all border border-[#D6A66A]/20 cursor-pointer active:scale-95"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {/* Dot Selectors */}
            <div className="flex items-center gap-1.5">
              {items.map((item, idx) => (
                <button
                  key={item.id}
                  onClick={() => rotateTo(idx)}
                  aria-label={`Select ${item.name}`}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    idx === activeIndex
                      ? 'w-6 bg-[#D6A66A]'
                      : 'w-1.5 bg-[#76513C]/60 hover:bg-[#D9C5AE]'
                  }`}
                />
              ))}
            </div>

            <button
              onClick={handleNext}
              aria-label="Next beverage"
              className="p-2 glass-card hover:bg-[#38251D] text-[#F5EFE6] hover:text-[#D6A66A] rounded-full transition-all border border-[#D6A66A]/20 cursor-pointer active:scale-95"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Quick jump to full catalog */}
          <button
            onClick={() => navigate('menu')}
            className="text-[11px] uppercase tracking-wider text-[#D6A66A] hover:underline flex items-center gap-1.5 cursor-pointer font-medium"
          >
            <span>View All 12 Roasts</span>
            <Compass className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </section>
  );
};
