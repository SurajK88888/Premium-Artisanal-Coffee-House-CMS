import React, { useState, useEffect } from 'react';
import { Star, ChevronLeft, ChevronRight, Quote, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const TestimonialsSection: React.FC = () => {
  const { testimonials } = useApp();
  const [currentIndex, setCurrentIndex] = useState(0);

  const activeTestimonials = testimonials.filter((t) => t.isActive);

  useEffect(() => {
    if (activeTestimonials.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % activeTestimonials.length);
    }, 6500);
    return () => clearInterval(interval);
  }, [activeTestimonials.length]);

  if (!activeTestimonials.length) return null;

  const current = activeTestimonials[currentIndex];

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + activeTestimonials.length) % activeTestimonials.length);
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % activeTestimonials.length);
  };

  return (
    <section className="py-24 sm:py-32 bg-[#180D09] relative overflow-hidden border-t border-[#D6A66A]/10">
      <div className="absolute top-1/2 right-1/4 w-[500px] h-[300px] bg-[#38251D]/40 rounded-full blur-[140px] pointer-events-none" />

      <div className="max-w-5xl mx-auto px-5 sm:px-8 relative z-10 text-center">
        {/* Section Header */}
        <div className="space-y-3 mb-12 sm:mb-16">
          <div className="flex items-center justify-center gap-2 text-xs uppercase tracking-[0.25em] text-[#D6A66A]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Community Reverence</span>
          </div>
          <h2 className="font-serif text-3xl sm:text-4xl md:text-5xl text-[#F5EFE6] font-normal tracking-tight">
            Voices of Our Regulars
          </h2>
        </div>

        {/* Testimonial Glass Card */}
        <div className="relative glass-panel rounded-3xl p-8 sm:p-12 md:p-16 border border-[#D6A66A]/25 shadow-2xl transition-all duration-500 max-w-3xl mx-auto">
          {/* Subtle Quote Watermark */}
          <Quote className="absolute top-6 left-6 w-12 h-12 text-[#D6A66A]/15 pointer-events-none" />

          {/* Star Rating */}
          <div className="flex items-center justify-center gap-1.5 mb-6 text-[#D6A66A]">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star
                key={i}
                className={`w-4 h-4 ${
                  i < current.rating ? 'fill-[#D6A66A]' : 'stroke-[#76513C] fill-none'
                }`}
              />
            ))}
          </div>

          {/* Review Text */}
          <blockquote className="font-serif italic text-lg sm:text-xl md:text-2xl text-[#F5EFE6] leading-relaxed max-w-2xl mx-auto font-light">
            “{current.review}”
          </blockquote>

          {/* Author Details */}
          <div className="mt-8 flex items-center justify-center gap-4">
            {current.imageUrl && (
              <img
                src={current.imageUrl}
                alt={current.customerName}
                className="w-12 h-12 rounded-full object-cover border border-[#D6A66A]/40"
              />
            )}
            <div className="text-left">
              <span className="block font-medium text-sm sm:text-base text-[#F5EFE6]">
                {current.customerName}
              </span>
              <span className="block text-xs text-[#D6A66A] font-mono tracking-wide">
                {current.role}
              </span>
            </div>
          </div>

          {/* Slider Controls */}
          <div className="mt-10 flex items-center justify-center gap-4">
            <button
              onClick={handlePrev}
              aria-label="Previous testimonial"
              className="p-2.5 glass-card hover:bg-[#38251D] text-[#D9C5AE] hover:text-[#D6A66A] rounded-full border border-[#D6A66A]/20 transition-all cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2">
              {activeTestimonials.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setCurrentIndex(idx)}
                  aria-label={`Go to testimonial ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    idx === currentIndex
                      ? 'w-6 bg-[#D6A66A]'
                      : 'w-2 bg-[#76513C]/60 hover:bg-[#D9C5AE]'
                  }`}
                />
              ))}
            </div>

            <button
              onClick={handleNext}
              aria-label="Next testimonial"
              className="p-2.5 glass-card hover:bg-[#38251D] text-[#D9C5AE] hover:text-[#D6A66A] rounded-full border border-[#D6A66A]/20 transition-all cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
