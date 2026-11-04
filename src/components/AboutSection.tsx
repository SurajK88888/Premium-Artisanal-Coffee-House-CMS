import React from 'react';
import { Sparkles, Award, Coffee, HeartHandshake, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const AboutSection: React.FC = () => {
  const { content } = useApp();

  return (
    <section id="story" className="relative py-24 sm:py-32 bg-[#24150F] overflow-hidden">
      {/* Background Subtle Gradient Blobs */}
      <div className="absolute top-1/4 right-0 w-[500px] h-[500px] bg-[#D6A66A]/5 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-10 left-0 w-[450px] h-[450px] bg-[#38251D]/60 rounded-full blur-[120px] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-5 sm:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          {/* Left Column: Asymmetric Layered Imagery */}
          <div className="lg:col-span-6 relative">
            {/* Primary Large Photography */}
            <div className="relative rounded-3xl overflow-hidden glass-card p-3 shadow-2xl">
              <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-[#180D09]">
                <img
                  src="https://images.unsplash.com/photo-1442512595331-e89e73853f31?auto=format&fit=crop&w=1000&q=80"
                  alt="Aroma House Specialty Coffee Roasting and Barista Pour"
                  className="w-full h-full object-cover object-center hover:scale-105 transition-transform duration-700"
                  loading="lazy"
                />
              </div>
            </div>

            {/* Overlapping Secondary Glass Card */}
            <div className="absolute -bottom-8 -right-4 sm:-bottom-10 sm:-right-8 w-60 sm:w-72 glass-panel rounded-2xl p-4 sm:p-5 border border-[#D6A66A]/30 shadow-2xl space-y-2">
              <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#D6A66A]">
                <Award className="w-4 h-4" />
                <span>SCAA Cup Score: 88+</span>
              </div>
              <p className="text-xs text-[#D9C5AE] leading-relaxed font-light">
                Only the top 1.5% of world harvest qualifies for our micro-lot roasting profiles.
              </p>
            </div>

            {/* Organic decorative bean icon */}
            <div className="absolute -top-6 -left-4 w-14 h-14 rounded-full glass-pill flex items-center justify-center border border-[#D6A66A]/30 text-[#D6A66A]">
              <Coffee className="w-6 h-6" />
            </div>
          </div>

          {/* Right Column: Editorial Typography & Craftsmanship Values */}
          <div className="lg:col-span-6 space-y-6 sm:space-y-8 text-left">
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.25em] text-[#D6A66A]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Ethos & Philosophy</span>
              <span aria-hidden="true" className="text-[#76513C]">·</span>
              <span className="text-[#D9C5AE]/80">Est. 2026</span>
            </div>

            <h2 className="font-serif text-3xl sm:text-4xl md:text-5xl text-[#F5EFE6] font-normal tracking-tight leading-[1.12]">
              {content.aboutHeading || 'MORE THAN JUST COFFEE.'}
            </h2>

            <p className="text-base sm:text-lg text-[#D6A66A] font-light leading-relaxed">
              {content.aboutSubheading ||
                'We believe great coffee begins with exceptional beans, thoughtful craftsmanship, and a passion for every detail.'}
            </p>

            <p className="text-sm sm:text-base text-[#D9C5AE]/80 leading-relaxed font-light">
              {content.aboutStory ||
                'Founded with a singular reverence for single-origin terroirs, Aroma House is an urban sanctuary. We partner directly with smallholder farmers across Ethiopia, Colombia, and Costa Rica, paying premiums well above fair-trade to preserve generational heritage.'}
            </p>

            {/* Blockquote Card */}
            <div className="glass-panel p-5 rounded-2xl border border-[#D6A66A]/20">
              <blockquote className="font-serif italic text-base sm:text-lg text-[#F5EFE6] leading-relaxed">
                {content.aboutQuote ||
                  '“Coffee is not merely fuel—it is an intimate morning ceremony, a pause in the rush of life.”'}
              </blockquote>
              <div className="mt-3 text-xs uppercase tracking-widest text-[#D6A66A] font-mono">
                — Elena Rostova, Master Roaster & Founder
              </div>
            </div>

            {/* Four Quantitative Pillars Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-2">
              <div className="space-y-1">
                <span className="font-serif text-2xl sm:text-3xl font-semibold text-[#D6A66A] font-mono">
                  100%
                </span>
                <span className="block text-xs text-[#D9C5AE]/70 font-light">Direct Single Origin</span>
              </div>

              <div className="space-y-1">
                <span className="font-serif text-2xl sm:text-3xl font-semibold text-[#D6A66A] font-mono">
                  201°F
                </span>
                <span className="block text-xs text-[#D9C5AE]/70 font-light">Precision Extraction</span>
              </div>

              <div className="space-y-1">
                <span className="font-serif text-2xl sm:text-3xl font-semibold text-[#D6A66A] font-mono">
                  18h
                </span>
                <span className="block text-xs text-[#D9C5AE]/70 font-light">Slow Drip Cold Brew</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
