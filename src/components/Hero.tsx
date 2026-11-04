import React, { useState } from 'react';
import { ArrowUpRight, Sparkles, Compass } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const Hero: React.FC = () => {
  const { content, navigate } = useApp();
  const [mouseOffset, setMouseOffset] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left - rect.width / 2) / 35;
    const y = (e.clientY - rect.top - rect.height / 2) / 35;
    setMouseOffset({ x, y });
  };

  const handleMouseLeave = () => {
    setMouseOffset({ x: 0, y: 0 });
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section
      id="hero"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative min-h-[92vh] lg:min-h-screen flex flex-col justify-between pt-28 pb-12 overflow-hidden bg-radial from-[#38251D]/60 via-[#24150F] to-[#180D09]"
    >
      {/* Background radial glows and steam layers */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[500px] bg-[#D6A66A]/10 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute top-1/3 right-10 w-[450px] h-[450px] bg-[#B98250]/15 rounded-full blur-[120px] pointer-events-none" />

      {/* Steam Drift Animations */}
      <div className="absolute top-36 right-1/4 w-32 h-64 bg-white/5 rounded-full blur-2xl animate-steam pointer-events-none" />
      <div className="absolute top-44 right-1/3 w-28 h-56 bg-amber-200/5 rounded-full blur-xl animate-steam delay-1000 pointer-events-none" />

      {/* Floating Coffee Beans Decor (CSS Animated) */}
      <div
        className="absolute top-28 left-[12%] w-10 h-10 pointer-events-none animate-float opacity-75"
        style={{
          transform: `translate3d(${mouseOffset.x * -0.6}px, ${mouseOffset.y * -0.6}px, 0)`,
        }}
      >
        <svg viewBox="0 0 100 100" className="w-8 h-8 fill-[#563426] drop-shadow-lg">
          <ellipse cx="50" cy="50" rx="35" ry="22" transform="rotate(-35 50 50)" />
          <path d="M 30 35 Q 50 50 70 65" stroke="#24150F" strokeWidth="4" fill="none" />
        </svg>
      </div>

      <div
        className="absolute bottom-32 left-[8%] w-12 h-12 pointer-events-none animate-float-reverse opacity-60"
        style={{
          transform: `translate3d(${mouseOffset.x * 0.8}px, ${mouseOffset.y * 0.8}px, 0)`,
        }}
      >
        <svg viewBox="0 0 100 100" className="w-10 h-10 fill-[#46281D] drop-shadow-md">
          <ellipse cx="50" cy="50" rx="36" ry="24" transform="rotate(25 50 50)" />
          <path d="M 32 68 Q 50 50 68 32" stroke="#24150F" strokeWidth="4" fill="none" />
        </svg>
      </div>

      <div
        className="absolute top-48 right-[8%] w-11 h-11 pointer-events-none animate-float opacity-80"
        style={{
          transform: `translate3d(${mouseOffset.x * -1.1}px, ${mouseOffset.y * -1.1}px, 0)`,
        }}
      >
        <svg viewBox="0 0 100 100" className="w-9 h-9 fill-[#684131] drop-shadow-lg">
          <ellipse cx="50" cy="50" rx="34" ry="20" transform="rotate(60 50 50)" />
          <path d="M 38 25 Q 50 50 62 75" stroke="#24150F" strokeWidth="4" fill="none" />
        </svg>
      </div>

      {/* Main Hero Grid */}
      <div className="max-w-7xl mx-auto px-5 sm:px-8 w-full my-auto z-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          {/* Left Column: Editorial Headline & Copy */}
          <div className="lg:col-span-7 space-y-6 sm:space-y-8 text-left">
            {/* Quiet Unboxed Origin Subtitle */}
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#D6A66A]">
              <Sparkles className="w-3.5 h-3.5 text-[#D6A66A]" />
              <span>{content.heroBadge || 'Specialty Coffee Atelier · Est. 2026'}</span>
              <span aria-hidden="true" className="text-[#76513C]">·</span>
              <span className="text-[#D9C5AE]/80">Single Origin Roasts</span>
            </div>

            {/* Editorial Serif Headline */}
            <h1 className="font-serif text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-normal tracking-tight text-[#F5EFE6] leading-[1.08] text-balance">
              {content.heroHeading || 'A slow ritual, poured with intent.'}
            </h1>

            {/* Supporting Editorial Paragraph */}
            <p className="text-base sm:text-lg text-[#D9C5AE] max-w-xl font-light leading-relaxed">
              {content.heroSubheading ||
                'Discover the art of exceptional coffee, crafted with passion and served with purpose.'}
            </p>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                onClick={() => scrollToSection('featured-carousel')}
                className="px-6 py-3.5 text-xs sm:text-sm uppercase tracking-wider font-semibold text-[#180D09] bg-[#D6A66A] hover:bg-[#c99557] rounded-lg shadow-[0_0_25px_rgba(214,166,106,0.3)] transition-all flex items-center gap-2.5 group cursor-pointer whitespace-nowrap"
              >
                <span>{content.heroCtaPrimary || 'Explore 3D Collection'}</span>
                <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </button>

              <button
                onClick={() => navigate('menu')}
                className="px-6 py-3.5 text-xs sm:text-sm uppercase tracking-wider font-semibold text-[#F5EFE6] glass-card hover:bg-[#38251D] border border-[#D6A66A]/25 rounded-lg transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Compass className="w-4 h-4 text-[#D6A66A]" />
                <span>Full Menu</span>
              </button>
            </div>

            {/* Secondary Origin Note */}
            <div className="pt-4 flex items-center gap-6 text-xs text-[#D9C5AE]/70 font-mono tracking-wide">
              <div>
                <span className="block text-[10px] uppercase text-[#D6A66A] tracking-widest font-sans">Current Batch</span>
                <span>Ethiopia Guji · Huila Colombia · Kenya AA</span>
              </div>
              <div className="h-6 w-px bg-[#76513C]/40" />
              <div>
                <span className="block text-[10px] uppercase text-[#D6A66A] tracking-widest font-sans">Extraction</span>
                <span>201°F · 9 Bar Pressure</span>
              </div>
            </div>
          </div>

          {/* Right Column: Dynamic Coffee Splash Cup Visual with Parallax */}
          <div className="lg:col-span-5 relative flex items-center justify-center">
            {/* Ambient Backlight Behind Cup */}
            <div className="absolute inset-0 bg-radial from-[#D6A66A]/25 via-transparent to-transparent rounded-full blur-3xl scale-95 pointer-events-none" />

            <div
              className="relative w-full max-w-[480px] aspect-[4/4.4] rounded-3xl overflow-hidden glass-card p-3 shadow-2xl transition-transform duration-300 ease-out group"
              style={{
                transform: `perspective(1000px) rotateY(${mouseOffset.x * 0.4}deg) rotateX(${mouseOffset.y * -0.4}deg)`,
              }}
            >
              {/* Cup Visual with Splash Effect */}
              <div className="relative w-full h-full rounded-2xl overflow-hidden bg-[#24150F]">
                <img
                  src="/assets/aistudio/dsign_8_96d57636.jpg"
                  alt="Aroma House Artisanal Coffee Pour and Dynamic Splash"
                  className="w-full h-full object-cover object-center scale-105 group-hover:scale-110 transition-transform duration-700"
                  loading="eager"
                />

                {/* Subtle vignette and gradient overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#180D09]/90 via-transparent to-transparent pointer-events-none" />

                {/* Floating pill badge on the visual */}
                <div className="absolute bottom-5 left-5 right-5 flex items-center justify-between pointer-events-none">
                  <div className="glass-panel px-3.5 py-1.5 rounded-lg border border-[#D6A66A]/30 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#D6A66A] animate-ping" />
                    <span className="text-[11px] font-medium text-[#F5EFE6] tracking-wide">
                      Freshly Roasted Today
                    </span>
                  </div>

                  <span className="text-xs font-mono text-[#D6A66A] tracking-widest">
                    AROMA #01
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Editorial Trust Marks Strip (Matching the reference design) */}
      <div className="w-full max-w-7xl mx-auto px-5 sm:px-8 mt-12 z-20">
        <div className="border-t border-[#D6A66A]/15 pt-6 grid grid-cols-2 md:grid-cols-4 gap-4 text-center md:text-left">
          <div className="space-y-0.5">
            <span className="font-serif italic text-base sm:text-lg text-[#F5EFE6]">Best Specialty Café 2025</span>
            <span className="block text-[11px] uppercase tracking-widest text-[#D9C5AE]/60">Northwest Coffee Guild</span>
          </div>

          <div className="space-y-0.5">
            <span className="font-serif italic text-base sm:text-lg text-[#F5EFE6]">Q-Grader Baristas</span>
            <span className="block text-[11px] uppercase tracking-widest text-[#D9C5AE]/60">Certified SCAA Standards</span>
          </div>

          <div className="space-y-0.5">
            <span className="font-serif italic text-base sm:text-lg text-[#F5EFE6]">Direct Trade Origins</span>
            <span className="block text-[11px] uppercase tracking-widest text-[#D9C5AE]/60">100% Ethical Sourcing</span>
          </div>

          <div className="space-y-0.5">
            <span className="font-serif italic text-base sm:text-lg text-[#F5EFE6]">Featured in Monocle</span>
            <span className="block text-[11px] uppercase tracking-widest text-[#D9C5AE]/60">Global Architecture & Design</span>
          </div>
        </div>
      </div>
    </section>
  );
};
