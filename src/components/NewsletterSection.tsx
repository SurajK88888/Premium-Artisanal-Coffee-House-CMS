import React, { useState } from 'react';
import { Send, CheckCircle2, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const NewsletterSection: React.FC = () => {
  const { addToast } = useApp();
  const [email, setEmail] = useState('');
  const [isSubscribed, setIsSubscribed] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !email.includes('@')) {
      addToast('Please enter a valid email address', 'error');
      return;
    }
    setIsSubscribed(true);
    addToast('Welcome to the inner circle! Use code AROMA15 for 15% off.', 'success');
  };

  return (
    <section className="py-20 sm:py-28 bg-[#24150F] relative overflow-hidden border-t border-[#D6A66A]/10">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[350px] bg-[#D6A66A]/8 rounded-full blur-[140px] pointer-events-none" />

      <div className="max-w-4xl mx-auto px-5 sm:px-8 relative z-10 text-center">
        <div className="flex items-center justify-center gap-2 text-xs uppercase tracking-[0.25em] text-[#D6A66A] mb-3">
          <Sparkles className="w-3.5 h-3.5" />
          <span>The Dispatch</span>
        </div>

        <h2 className="font-serif text-3xl sm:text-4xl md:text-5xl text-[#F5EFE6] font-normal tracking-tight">
          LET’S STAY BREWED.
        </h2>

        <p className="mt-3 text-sm sm:text-base text-[#D9C5AE] font-light max-w-lg mx-auto leading-relaxed">
          Get exclusive seasonal harvest announcements, roasting masterclass invites, and freshly brewed inspiration delivered monthly.
        </p>

        {isSubscribed ? (
          <div className="mt-8 glass-panel p-6 rounded-2xl max-w-md mx-auto border border-[#D6A66A]/40 flex items-center justify-center gap-3 text-[#F5EFE6]">
            <CheckCircle2 className="w-5 h-5 text-[#D6A66A]" />
            <div className="text-left text-xs font-mono">
              <span className="block font-semibold text-[#D6A66A]">Subscription Confirmed</span>
              <span className="text-[#D9C5AE]/80">Your 15% welcome code: <strong>AROMA15</strong></span>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-8 max-w-md mx-auto flex flex-col sm:flex-row gap-3">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email address..."
              required
              className="flex-1 px-4 py-3 text-xs sm:text-sm bg-[#180D09]/80 border border-[#D6A66A]/25 rounded-xl text-[#F5EFE6] placeholder-[#D9C5AE]/40 focus:outline-none focus:border-[#D6A66A] transition-colors"
            />
            <button
              type="submit"
              className="px-6 py-3 text-xs uppercase tracking-wider font-semibold text-[#180D09] bg-[#D6A66A] hover:bg-[#c99557] rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer active:scale-95"
            >
              <span>Subscribe</span>
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        )}
      </div>
    </section>
  );
};
