import React from 'react';
import { Coffee, MapPin, Phone, Mail, Clock, ShieldCheck, Instagram, Twitter } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const Footer: React.FC = () => {
  const { content, navigate } = useApp();

  return (
    <footer id="contact" className="bg-[#180D09] text-[#D9C5AE] pt-20 pb-12 border-t border-[#D6A66A]/15">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-12 pb-16 border-b border-[#38251D]">
          {/* Brand & Manifesto Column */}
          <div className="lg:col-span-4 space-y-4 text-left">
            <div className="flex items-center gap-2">
              <span className="font-serif text-2xl font-semibold tracking-wider text-[#F5EFE6]">
                AROMA HOUSE
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#D9C5AE]/80 font-light leading-relaxed max-w-sm">
              An artisanal specialty coffee house dedicated to the slow craft of single-origin terroirs, thermodynamic roasting precision, and hospitality as high art.
            </p>
            <div className="pt-2 flex items-center gap-3 text-[#D6A66A]">
              <a
                href={content.instagramUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
                className="p-2 glass-card rounded-lg hover:text-[#F5EFE6] transition-colors"
              >
                <Instagram className="w-4 h-4" />
              </a>
              <a
                href={content.twitterUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="Twitter / X"
                className="p-2 glass-card rounded-lg hover:text-[#F5EFE6] transition-colors"
              >
                <Twitter className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Quick Navigation */}
          <div className="lg:col-span-2 space-y-3 text-left">
            <h4 className="font-mono text-xs uppercase tracking-widest text-[#D6A66A]">
              Atelier
            </h4>
            <ul className="space-y-2 text-xs font-light">
              <li>
                <button
                  onClick={() => {
                    navigate('home');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-[#D6A66A] transition-colors cursor-pointer"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    navigate('home');
                    setTimeout(() => {
                      document.getElementById('featured-carousel')?.scrollIntoView({ behavior: 'smooth' });
                    }, 50);
                  }}
                  className="hover:text-[#D6A66A] transition-colors cursor-pointer"
                >
                  3D Featured Turntable
                </button>
              </li>
              <li>
                <button
                  onClick={() => navigate('menu')}
                  className="hover:text-[#D6A66A] transition-colors cursor-pointer"
                >
                  Full Menu Catalog
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    navigate('home');
                    setTimeout(() => {
                      document.getElementById('story')?.scrollIntoView({ behavior: 'smooth' });
                    }, 50);
                  }}
                  className="hover:text-[#D6A66A] transition-colors cursor-pointer"
                >
                  Our Story & Beans
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    navigate('home');
                    setTimeout(() => {
                      document.getElementById('experience')?.scrollIntoView({ behavior: 'smooth' });
                    }, 50);
                  }}
                  className="hover:text-[#D6A66A] transition-colors cursor-pointer"
                >
                  Craft Experience
                </button>
              </li>
            </ul>
          </div>

          {/* Operating Hours */}
          <div className="lg:col-span-3 space-y-3 text-left">
            <h4 className="font-mono text-xs uppercase tracking-widest text-[#D6A66A]">
              Opening Hours
            </h4>
            <div className="space-y-2 text-xs font-light">
              <div className="flex items-start gap-2">
                <Clock className="w-4 h-4 text-[#D6A66A] shrink-0 mt-0.5" />
                <div>
                  <span className="block text-[#F5EFE6]">Weekdays</span>
                  <span className="text-[#D9C5AE]/80">{content.openingHoursWeekdays}</span>
                </div>
              </div>
              <div className="flex items-start gap-2 pt-1">
                <Clock className="w-4 h-4 text-[#D6A66A] shrink-0 mt-0.5" />
                <div>
                  <span className="block text-[#F5EFE6]">Weekends & Holidays</span>
                  <span className="text-[#D9C5AE]/80">{content.openingHoursWeekends}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Contact Details */}
          <div className="lg:col-span-3 space-y-3 text-left">
            <h4 className="font-mono text-xs uppercase tracking-widest text-[#D6A66A]">
              Visit Our Atelier
            </h4>
            <div className="space-y-2 text-xs font-light">
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#D6A66A] shrink-0 mt-0.5" />
                <span>{content.address}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#D6A66A] shrink-0" />
                <span>{content.contactPhone}</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#D6A66A] shrink-0" />
                <span>{content.contactEmail}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar: Copyright & Admin Portal Link */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#D9C5AE]/60 font-mono">
          <div>
            © {new Date().getFullYear()} Aroma House Specialty Coffee. Handcrafted with reverence.
          </div>

          <div className="flex items-center gap-6">
            <button
              onClick={() => navigate('admin')}
              className="flex items-center gap-1.5 text-[#D6A66A]/80 hover:text-[#D6A66A] transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Admin Management Dashboard</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
