import React from 'react';
import { Sparkles, Thermometer, Droplets, Clock, Flame } from 'lucide-react';

const STEPS = [
  {
    step: '01',
    title: 'Terroir Selection & Cupping',
    desc: 'Blind cupping 50+ harvested lots seasonally to choose only green beans with exceptional floral aromas and clarity.',
    icon: Sparkles,
    image: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=700&q=80',
  },
  {
    step: '02',
    title: 'Precision Drum Roasting',
    desc: 'Controlling airflow and burner temperature curves in real time to reach the first crack with sweet, caramelized development.',
    icon: Flame,
    image: 'https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=700&q=80',
  },
  {
    step: '03',
    title: 'Hydration & Extraction',
    desc: 'Water re-mineralized to 125 ppm TDS and heated to 201°F, extracting balanced lipids and fruit acids under 9 bar pressure.',
    icon: Droplets,
    image: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=700&q=80',
  },
  {
    step: '04',
    title: 'The Atelier Ritual',
    desc: 'Served in temperature-retaining porcelain with tailored tasting notes for an elevated sensory experience.',
    icon: Clock,
    image: 'https://images.unsplash.com/photo-1447933601403-0c6688de566e?auto=format&fit=crop&w=700&q=80',
  },
];

export const SignatureExperience: React.FC = () => {
  return (
    <section id="experience" className="py-24 sm:py-32 bg-[#24150F] relative overflow-hidden">
      <div className="absolute top-0 right-1/4 w-[500px] h-[500px] bg-[#D6A66A]/5 rounded-full blur-[140px] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-5 sm:px-8 relative z-10">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto space-y-3 mb-16">
          <div className="flex items-center justify-center gap-2 text-xs uppercase tracking-[0.25em] text-[#D6A66A]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>The Fourfold Ceremony</span>
          </div>
          <h2 className="font-serif text-3xl sm:text-4xl md:text-5xl text-[#F5EFE6] font-normal tracking-tight">
            The Craft Behind Every Pour
          </h2>
          <p className="text-sm sm:text-base text-[#D9C5AE] font-light leading-relaxed">
            Witness the disciplined journey from high-altitude farm estates to the moment the cup reaches your fingertips.
          </p>
        </div>

        {/* 4-Step Editorial Process Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
          {STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="glass-card rounded-2xl overflow-hidden border border-[#D6A66A]/15 hover:border-[#D6A66A]/40 flex flex-col justify-between group transition-all duration-300"
              >
                {/* Step Image */}
                <div className="relative aspect-[4/3] overflow-hidden bg-[#180D09]">
                  <img
                    src={item.image}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#24150F] via-transparent to-black/30 pointer-events-none" />

                  {/* Step Badge */}
                  <div className="absolute top-3 left-3 glass-panel px-3 py-1 rounded-md text-xs font-mono font-semibold text-[#D6A66A]">
                    {item.step}
                  </div>
                </div>

                {/* Step Content */}
                <div className="p-5 sm:p-6 space-y-2.5 text-left flex-1 flex flex-col justify-between">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-[#D6A66A]">
                      <Icon className="w-4 h-4" />
                      <span className="text-[11px] font-mono uppercase tracking-wider text-[#D6A66A]">
                        Phase {item.step}
                      </span>
                    </div>

                    <h3 className="font-serif text-lg text-[#F5EFE6] font-medium leading-snug">
                      {item.title}
                    </h3>

                    <p className="text-xs text-[#D9C5AE]/80 font-light leading-relaxed">
                      {item.desc}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-[#D6A66A]/10 text-[11px] text-[#D9C5AE]/50 font-mono">
                    Artisanal Protocol
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
