import React, { useState } from 'react';
import { Sparkles, Bean, UserCheck, Flame, Compass } from 'lucide-react';

const FEATURES = [
  {
    id: 'feat-1',
    title: 'Single-Origin Terroirs',
    description:
      'We source exclusively from micro-lot farms in Ethiopia, Colombia, and Costa Rica, paying 45% over Fair Trade minimums to honor farmer craftsmanship.',
    icon: Bean,
    tag: 'Grade 1 Micro-Lots',
  },
  {
    id: 'feat-2',
    title: 'Certified Q-Graders',
    description:
      'Our head baristas calibrate extraction yields, water mineral content, and grind particle distributions three times daily against barometric shifts.',
    icon: UserCheck,
    tag: 'SCAA Standard',
  },
  {
    id: 'feat-3',
    title: 'Small-Batch Roasted',
    description:
      'Roasted in 12kg batches on our restored 1968 Probat drum roaster to coax out natural fruit esters, floral aromas, and crystalline sweetness.',
    icon: Flame,
    tag: 'Roasted Weekly',
  },
  {
    id: 'feat-4',
    title: 'Sensory Sanctuary',
    description:
      'From warm ambient jazz acoustics to custom Gibraltar glassware, every sensory touchpoint is engineered for slow contemplation and luxury.',
    icon: Compass,
    tag: 'Atelier Atmosphere',
  },
];

export const WhyChooseUs: React.FC = () => {
  const [activeTilt, setActiveTilt] = useState<{ [key: string]: { x: number; y: number } }>({});

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>, id: string) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left - rect.width / 2) / 15;
    const y = (e.clientY - rect.top - rect.height / 2) / 15;
    setActiveTilt((prev) => ({ ...prev, [id]: { x, y } }));
  };

  const handleMouseLeave = (id: string) => {
    setActiveTilt((prev) => ({ ...prev, [id]: { x: 0, y: 0 } }));
  };

  return (
    <section className="py-24 sm:py-32 bg-[#180D09] relative overflow-hidden border-t border-[#D6A66A]/10">
      {/* Background Accent */}
      <div className="absolute top-1/2 left-1/4 w-[600px] h-[300px] bg-[#38251D]/30 rounded-full blur-[140px] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-5 sm:px-8 relative z-10">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto space-y-3 mb-16">
          <div className="flex items-center justify-center gap-2 text-xs uppercase tracking-[0.25em] text-[#D6A66A]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>The Aroma House Standard</span>
          </div>
          <h2 className="font-serif text-3xl sm:text-4xl md:text-5xl text-[#F5EFE6] font-normal tracking-tight">
            Why Our Craft Resonates
          </h2>
          <p className="text-sm sm:text-base text-[#D9C5AE] font-light leading-relaxed">
            Every element—from agronomy at 2,000 meters to the thermodynamic curve in our roaster—is executed with obsessive intent.
          </p>
        </div>

        {/* 4 Feature Cards Grid with 3D Tilt */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            const tilt = activeTilt[feat.id] || { x: 0, y: 0 };

            return (
              <div
                key={feat.id}
                onMouseMove={(e) => handleMouseMove(e, feat.id)}
                onMouseLeave={() => handleMouseLeave(feat.id)}
                className="perspective-1000 group"
              >
                <div
                  className="h-full glass-card rounded-2xl p-6 sm:p-7 flex flex-col justify-between border border-[#D6A66A]/15 hover:border-[#D6A66A]/40 transition-transform duration-200 ease-out"
                  style={{
                    transform: `rotateY(${tilt.x}deg) rotateX(${-tilt.y}deg)`,
                  }}
                >
                  <div className="space-y-4">
                    {/* Icon Container with Golden Glow */}
                    <div className="w-12 h-12 rounded-xl glass-panel border border-[#D6A66A]/30 flex items-center justify-center text-[#D6A66A] group-hover:scale-110 transition-transform duration-300">
                      <Icon className="w-6 h-6" />
                    </div>

                    <div className="space-y-2">
                      <span className="text-[10px] uppercase font-mono tracking-widest text-[#D6A66A]">
                        {feat.tag}
                      </span>
                      <h3 className="font-serif text-xl text-[#F5EFE6] font-medium leading-snug">
                        {feat.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#D9C5AE]/80 font-light leading-relaxed">
                        {feat.description}
                      </p>
                    </div>
                  </div>

                  <div className="pt-6 mt-6 border-t border-[#D6A66A]/10 flex items-center justify-between text-[11px] text-[#D9C5AE]/60 font-mono">
                    <span>Precision No. {feat.id.split('-')[1]}</span>
                    <span className="text-[#D6A66A]">Verified</span>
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
