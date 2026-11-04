import React, { useState, useEffect } from 'react';
import { ShoppingBag, Menu as MenuIcon, X, ShieldCheck, User } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const Navbar: React.FC = () => {
  const { currentRoute, navigate, cartCount, setIsCartOpen, setIsProfileOpen, currentCustomer } = useApp();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
          ? 'glass-nav py-3.5 shadow-2xl'
          : 'bg-transparent py-5 border-b border-[#D6A66A]/10'
      }`}
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          onClick={() => {
            navigate('home');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="text-left group flex items-baseline gap-2.5 text-decoration-none cursor-pointer shrink-0"
        >
          <span className="font-serif text-2xl sm:text-3xl font-semibold tracking-wider text-[#F5EFE6] group-hover:text-[#D6A66A] transition-colors">
            AROMA HOUSE
          </span>
          <span className="hidden sm:inline text-[10px] tracking-[0.25em] text-[#D6A66A]/80 uppercase font-sans">
            Specialty Roasters
          </span>
        </button>

        {/* Zone 2: Navigation Links (Clean single-line prose, no pills, never wraps) */}
        <nav className="hidden md:flex items-center gap-5 lg:gap-7 xl:gap-8 text-xs uppercase tracking-[0.14em] font-medium text-[#D9C5AE] whitespace-nowrap shrink-0">
          <button
            onClick={() => handleNavClick('hero')}
            className={`hover:text-[#D6A66A] transition-colors cursor-pointer py-1 relative whitespace-nowrap ${
              currentRoute === 'home' ? 'text-[#D6A66A]' : ''
            }`}
          >
            Home
          </button>
          <button
            onClick={() => handleNavClick('featured-carousel')}
            className="hover:text-[#D6A66A] transition-colors cursor-pointer py-1 whitespace-nowrap"
          >
            Featured 3D
          </button>
          <button
            onClick={() => handleNavClick('story')}
            className="hover:text-[#D6A66A] transition-colors cursor-pointer py-1 whitespace-nowrap"
          >
            Our Story
          </button>
          <button
            onClick={() => {
              navigate('menu');
              setMobileMenuOpen(false);
            }}
            className={`hover:text-[#D6A66A] transition-colors cursor-pointer py-1 whitespace-nowrap ${
              currentRoute === 'menu' ? 'text-[#D6A66A] font-semibold' : ''
            }`}
          >
            Menu
          </button>
          <button
            onClick={() => handleNavClick('experience')}
            className="hover:text-[#D6A66A] transition-colors cursor-pointer py-1 whitespace-nowrap"
          >
            Experience
          </button>
          <button
            onClick={() => handleNavClick('contact')}
            className="hover:text-[#D6A66A] transition-colors cursor-pointer py-1 whitespace-nowrap"
          >
            Visit
          </button>
        </nav>

        {/* Zone 3: Primary Actions (Cart + Order CTA + Admin Portal) */}
        <div className="flex items-center gap-3.5 sm:gap-4 shrink-0">
          {/* Admin shortcut link */}
          <button
            onClick={() => navigate('admin')}
            title="Admin Console"
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-[#D9C5AE]/70 hover:text-[#D6A66A] hover:bg-[#38251D]/60 rounded-md transition-all cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span className="hidden lg:inline text-[11px] tracking-wide">Admin</span>
          </button>

          {/* Customer Profile & Orders Trigger */}
          <button
            onClick={() => setIsProfileOpen(true)}
            title={currentCustomer ? `Account: ${currentCustomer.name}` : "Member Sign In & Orders"}
            className="flex items-center gap-2 p-1.5 sm:px-2.5 sm:py-1 text-[#F5EFE6] hover:text-[#D6A66A] hover:bg-[#38251D]/50 rounded-full border border-[#D6A66A]/20 transition-all cursor-pointer"
            aria-label="View Order History & Profile"
          >
            {currentCustomer ? (
              <div className="w-5 h-5 rounded-full bg-[#D6A66A] text-[#180D09] font-bold text-[10px] flex items-center justify-center shadow-sm">
                {currentCustomer.name.charAt(0).toUpperCase()}
              </div>
            ) : (
              <User className="w-4 h-4 text-[#D6A66A]" />
            )}
            <span className="hidden xl:inline text-[11px] font-mono text-[#D9C5AE] hover:text-[#D6A66A]">
              {currentCustomer ? currentCustomer.name.split(' ')[0] : 'Sign In'}
            </span>
          </button>

          {/* Cart Trigger */}
          <button
            onClick={() => setIsCartOpen(true)}
            aria-label="View Shopping Bag"
            className="relative p-2 text-[#F5EFE6] hover:text-[#D6A66A] hover:bg-[#38251D]/50 rounded-full transition-colors cursor-pointer"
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
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs uppercase tracking-wider font-semibold text-[#180D09] bg-[#D6A66A] hover:bg-[#c49356] active:scale-95 rounded-lg transition-all shadow-[0_0_20px_rgba(214,166,106,0.25)] cursor-pointer whitespace-nowrap"
          >
            Order Now
          </button>

          {/* Mobile Menu Hamburger */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle navigation menu"
            className="md:hidden p-2 text-[#F5EFE6] hover:text-[#D6A66A] transition-colors"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <MenuIcon className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen && (
        <div className="md:hidden glass-panel border-t border-[#D6A66A]/15 px-6 py-6 mt-3 space-y-4 animate-in fade-in slide-in-from-top-4 duration-300">
          <div className="flex flex-col space-y-3.5 text-sm uppercase tracking-wider font-medium text-[#D9C5AE]">
            <button
              onClick={() => handleNavClick('hero')}
              className="text-left py-2 hover:text-[#D6A66A] transition-colors border-b border-[#38251D]/50"
            >
              Home
            </button>
            <button
              onClick={() => handleNavClick('featured-carousel')}
              className="text-left py-2 hover:text-[#D6A66A] transition-colors border-b border-[#38251D]/50 whitespace-nowrap"
            >
              Featured 3D
            </button>
            <button
              onClick={() => handleNavClick('story')}
              className="text-left py-2 hover:text-[#D6A66A] transition-colors border-b border-[#38251D]/50 whitespace-nowrap"
            >
              Our Story
            </button>
            <button
              onClick={() => {
                navigate('menu');
                setMobileMenuOpen(false);
              }}
              className="text-left py-2 hover:text-[#D6A66A] transition-colors border-b border-[#38251D]/50"
            >
              Full Menu
            </button>
            <button
              onClick={() => handleNavClick('experience')}
              className="text-left py-2 hover:text-[#D6A66A] transition-colors border-b border-[#38251D]/50"
            >
              Craft Experience
            </button>
            <button
              onClick={() => handleNavClick('contact')}
              className="text-left py-2 hover:text-[#D6A66A] transition-colors border-b border-[#38251D]/50"
            >
              Visit & Contact
            </button>
            <button
              onClick={() => {
                setIsProfileOpen(true);
                setMobileMenuOpen(false);
              }}
              className="text-left py-2 hover:text-[#D6A66A] transition-colors border-b border-[#38251D]/50 flex items-center gap-2"
            >
              <User className="w-4 h-4 text-[#D6A66A]" />
              Order History & Profile
            </button>
            <button
              onClick={() => {
                navigate('admin');
                setMobileMenuOpen(false);
              }}
              className="text-left py-2 text-[#D6A66A] flex items-center gap-2"
            >
              <ShieldCheck className="w-4 h-4" />
              Admin Portal
            </button>
          </div>

          <div className="pt-2">
            <button
              onClick={() => {
                navigate('menu');
                setMobileMenuOpen(false);
              }}
              className="w-full py-3 text-center text-xs uppercase tracking-wider font-semibold text-[#180D09] bg-[#D6A66A] rounded-lg"
            >
              Explore Menu & Order
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
