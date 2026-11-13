import React, { useState, useEffect } from 'react';
import { ShoppingBag, Menu as MenuIcon, X, ShieldCheck, User } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const Navbar: React.FC = () => {
  const { currentRoute, navigate, cartCount, setIsCartOpen, setIsProfileOpen, currentCustomer, currentUser } = useApp();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const accountRole: 'Admin' | 'Member' | 'Guest' = currentUser
    ? 'Admin'
    : currentCustomer
    ? 'Member'
    : 'Guest';

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 30);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleNavClick = (sectionId: string) => {
    setMobileMenuOpen(false);
    if (currentRoute !== 'home') {
      navigate('home');
      setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } else {
      const el = document.getElementById(sectionId);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-40 transition-all duration-500 ${
        isScrolled
          ? 'glass-nav py-3 sm:py-3.5 shadow-2xl'
          : 'bg-[#180D09]/85 backdrop-blur-md lg:bg-transparent py-4 sm:py-5 lg:py-6 border-b border-[#D6A66A]/10'
      }`}
    >
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:pl-3 xl:pr-5 2xl:pl-4 2xl:pr-8 flex items-center justify-between gap-2 sm:gap-4 lg:gap-4 xl:gap-3 2xl:gap-6">
        {/* Zone 1: Brand Wordmark */}
        <button
          onClick={() => {
            navigate('home');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="text-left group flex items-baseline gap-2 sm:gap-2.5 text-decoration-none cursor-pointer shrink-0 mr-1"
        >
          <span className="font-serif text-xl sm:text-2xl xl:text-[26px] 2xl:text-3xl font-semibold tracking-wider text-[#F5EFE6] group-hover:text-[#D6A66A] transition-colors whitespace-nowrap">
            AROMA HOUSE
          </span>
          <span className="hidden sm:inline text-[9px] xl:text-[9px] 2xl:text-[10px] tracking-[0.22em] text-[#D6A66A]/80 uppercase font-sans whitespace-nowrap">
            Specialty Roasters
          </span>
        </button>

        {/* Zone 2: Navigation Links (Visible ONLY on full screen desktop xl+, tucked in hamburger on tablet & mobile) */}
        <nav className="hidden xl:flex items-center gap-3.5 xl:gap-4 2xl:gap-6 text-xs uppercase tracking-[0.11em] xl:tracking-[0.12em] 2xl:tracking-[0.14em] font-medium text-[#D9C5AE] whitespace-nowrap shrink-0">
          <button
            onClick={() => handleNavClick('hero')}
            className={`hover:text-[#D6A66A] transition-colors cursor-pointer py-1.5 relative whitespace-nowrap ${
              currentRoute === 'home' ? 'text-[#D6A66A] font-semibold' : ''
            }`}
          >
            Home
          </button>
          <button
            onClick={() => handleNavClick('featured-carousel')}
            className="hover:text-[#D6A66A] transition-colors cursor-pointer py-1.5 whitespace-nowrap"
          >
            Featured 3D
          </button>
          <button
            onClick={() => handleNavClick('story')}
            className="hover:text-[#D6A66A] transition-colors cursor-pointer py-1.5 whitespace-nowrap"
          >
            Our Story
          </button>
          <button
            onClick={() => {
              navigate('menu');
              setMobileMenuOpen(false);
            }}
            className={`hover:text-[#D6A66A] transition-colors cursor-pointer py-1.5 whitespace-nowrap ${
              currentRoute === 'menu' ? 'text-[#D6A66A] font-semibold' : ''
            }`}
          >
            Menu
          </button>
          <button
            onClick={() => handleNavClick('experience')}
            className="hover:text-[#D6A66A] transition-colors cursor-pointer py-1.5 whitespace-nowrap"
          >
            Experience
          </button>
          <button
            onClick={() => handleNavClick('contact')}
            className="hover:text-[#D6A66A] transition-colors cursor-pointer py-1.5 whitespace-nowrap"
          >
            Visit
          </button>
        </nav>

        {/* Zone 3: Primary Actions (Role Tag + Profile + Admin + Cart + Order CTA + Hamburger Toggle) */}
        <div className="flex items-center gap-1.5 sm:gap-2 xl:gap-2 2xl:gap-3 shrink-0">
          {/* Admin shortcut link (Desktop full screen) */}
          <button
            onClick={() => navigate('admin')}
            title="Admin Console"
            className="hidden xl:flex items-center gap-1 px-2 py-1.5 text-xs text-[#D9C5AE]/70 hover:text-[#D6A66A] hover:bg-[#38251D]/60 rounded-md transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span className="text-[11px] tracking-wide">Admin</span>
          </button>

          {/* Role Indicator Tag + Customer Profile & Orders Trigger */}
          <div className="flex items-center gap-1.5 shrink-0">
            <span
              title={`Signed in as ${accountRole}`}
              className={`text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-md border whitespace-nowrap shrink-0 ${
                accountRole === 'Admin'
                  ? 'bg-[#D6A66A]/20 text-[#D6A66A] border-[#D6A66A]/50 font-semibold'
                  : accountRole === 'Member'
                  ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/40 font-semibold'
                  : 'bg-[#38251D]/60 text-[#D9C5AE]/80 border-[#D6A66A]/20'
              }`}
            >
              {accountRole}
            </span>

            <button
              onClick={() => setIsProfileOpen(true)}
              title={currentCustomer ? `Account: ${currentCustomer.name}` : 'Member Sign In & Orders'}
              className="flex items-center gap-1.5 p-1.5 sm:px-2.5 sm:py-1 text-[#F5EFE6] hover:text-[#D6A66A] hover:bg-[#38251D]/50 rounded-full border border-[#D6A66A]/20 transition-all cursor-pointer shrink-0 whitespace-nowrap"
              aria-label="View Order History & Profile"
            >
              {currentCustomer ? (
                <div className="w-5 h-5 rounded-full bg-[#D6A66A] text-[#180D09] font-bold text-[10px] flex items-center justify-center shadow-sm shrink-0">
                  {currentCustomer.name.charAt(0).toUpperCase()}
                </div>
              ) : (
                <User className="w-4 h-4 text-[#D6A66A] shrink-0" />
              )}
              <span className="hidden 2xl:inline text-[11px] font-mono text-[#D9C5AE] hover:text-[#D6A66A]">
                {currentCustomer ? currentCustomer.name.split(' ')[0] : 'Sign In'}
              </span>
            </button>
          </div>

          {/* Cart Trigger */}
          <button
            onClick={() => setIsCartOpen(true)}
            aria-label="View Shopping Bag"
            className="relative p-2 text-[#F5EFE6] hover:text-[#D6A66A] hover:bg-[#38251D]/50 rounded-full transition-colors cursor-pointer shrink-0"
          >
            <ShoppingBag className="w-5 h-5" />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-[#D6A66A] text-[#180D09] font-bold text-[10px] w-5 h-5 rounded-full flex items-center justify-center shadow-lg">
                {cartCount}
              </span>
            )}
          </button>

          {/* Primary CTA button */}
          <button
            onClick={() => {
              navigate('menu');
              setMobileMenuOpen(false);
            }}
            className="hidden sm:inline-flex items-center justify-center px-3.5 sm:px-4 xl:px-3.5 2xl:px-4 py-1.5 sm:py-2 text-xs uppercase tracking-wider font-semibold text-[#180D09] bg-[#D6A66A] hover:bg-[#c49356] active:scale-95 rounded-lg transition-all shadow-[0_0_20px_rgba(214,166,106,0.25)] cursor-pointer whitespace-nowrap shrink-0"
          >
            Order Now
          </button>

          {/* Mobile & Tablet Hamburger Button (Shown on mobile & tablet, hidden on xl+ full screen) */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle navigation menu"
            className="xl:hidden p-2 text-[#F5EFE6] hover:text-[#D6A66A] hover:bg-[#38251D]/40 rounded-lg transition-all cursor-pointer shrink-0"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <MenuIcon className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile & Tablet Drawer Navigation (Contains all pages under hamburger on tablet & mobile) */}
      {mobileMenuOpen && (
        <div className="xl:hidden glass-panel border-t border-[#D6A66A]/20 px-5 sm:px-8 py-6 mt-3 space-y-5 animate-in fade-in slide-in-from-top-4 duration-300 max-h-[85vh] overflow-y-auto shadow-2xl">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-sm uppercase tracking-wider font-medium text-[#D9C5AE]">
            <button
              onClick={() => handleNavClick('hero')}
              className={`text-left py-2.5 px-3 rounded-lg hover:text-[#D6A66A] hover:bg-[#38251D]/40 transition-colors border-b border-[#38251D]/40 flex items-center justify-between ${
                currentRoute === 'home' ? 'text-[#D6A66A] font-semibold bg-[#38251D]/30' : ''
              }`}
            >
              <span>Home</span>
              <span className="text-[10px] text-[#D6A66A]/60 font-mono">01</span>
            </button>
            <button
              onClick={() => handleNavClick('featured-carousel')}
              className="text-left py-2.5 px-3 rounded-lg hover:text-[#D6A66A] hover:bg-[#38251D]/40 transition-colors border-b border-[#38251D]/40 flex items-center justify-between whitespace-nowrap"
            >
              <span>Featured 3D</span>
              <span className="text-[10px] text-[#D6A66A]/60 font-mono">02</span>
            </button>
            <button
              onClick={() => handleNavClick('story')}
              className="text-left py-2.5 px-3 rounded-lg hover:text-[#D6A66A] hover:bg-[#38251D]/40 transition-colors border-b border-[#38251D]/40 flex items-center justify-between whitespace-nowrap"
            >
              <span>Our Story</span>
              <span className="text-[10px] text-[#D6A66A]/60 font-mono">03</span>
            </button>
            <button
              onClick={() => {
                navigate('menu');
                setMobileMenuOpen(false);
              }}
              className={`text-left py-2.5 px-3 rounded-lg hover:text-[#D6A66A] hover:bg-[#38251D]/40 transition-colors border-b border-[#38251D]/40 flex items-center justify-between ${
                currentRoute === 'menu' ? 'text-[#D6A66A] font-semibold bg-[#38251D]/30' : ''
              }`}
            >
              <span>Full Menu</span>
              <span className="text-[10px] text-[#D6A66A]/60 font-mono">04</span>
            </button>
            <button
              onClick={() => handleNavClick('experience')}
              className="text-left py-2.5 px-3 rounded-lg hover:text-[#D6A66A] hover:bg-[#38251D]/40 transition-colors border-b border-[#38251D]/40 flex items-center justify-between"
            >
              <span>Craft Experience</span>
              <span className="text-[10px] text-[#D6A66A]/60 font-mono">05</span>
            </button>
            <button
              onClick={() => handleNavClick('contact')}
              className="text-left py-2.5 px-3 rounded-lg hover:text-[#D6A66A] hover:bg-[#38251D]/40 transition-colors border-b border-[#38251D]/40 flex items-center justify-between"
            >
              <span>Visit & Contact</span>
              <span className="text-[10px] text-[#D6A66A]/60 font-mono">06</span>
            </button>
            <button
              onClick={() => {
                setIsProfileOpen(true);
                setMobileMenuOpen(false);
              }}
              className="text-left py-2.5 px-3 rounded-lg hover:text-[#D6A66A] hover:bg-[#38251D]/40 transition-colors border-b border-[#38251D]/40 flex items-center justify-between gap-2"
            >
              <span className="flex items-center gap-2">
                <User className="w-4 h-4 text-[#D6A66A]" />
                <span>{currentCustomer ? `Account: ${currentCustomer.name}` : 'Order History & Profile'}</span>
              </span>
              <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-[#D6A66A]/15 text-[#D6A66A]">
                {accountRole}
              </span>
            </button>
            <button
              onClick={() => {
                navigate('admin');
                setMobileMenuOpen(false);
              }}
              className="text-left py-2.5 px-3 rounded-lg text-[#D6A66A] hover:bg-[#38251D]/40 transition-colors border-b border-[#38251D]/40 flex items-center gap-2"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Admin Console</span>
            </button>
          </div>


          <div className="pt-2">
            <button
              onClick={() => {
                navigate('menu');
                setMobileMenuOpen(false);
              }}
              className="w-full py-3.5 text-center text-xs uppercase tracking-wider font-semibold text-[#180D09] bg-[#D6A66A] hover:bg-[#c49356] active:scale-98 rounded-xl shadow-lg transition-all cursor-pointer"
            >
              Explore Menu & Order Now
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
