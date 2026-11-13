import React, { useState } from 'react';
import { ShieldCheck, Lock, Mail, ArrowLeft } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const AdminLogin: React.FC = () => {
  const { loginAdmin, navigate } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      const res = await loginAdmin(email, password);
      setIsLoading(false);
      if (!res.success) {
        setError(res.error || 'Authentication failed');
      }
    } catch (err: any) {
      setIsLoading(false);
      setError(err?.message || 'Authentication error');
    }
  };


  return (
    <div className="min-h-screen flex items-center justify-center p-5 bg-[#180D09] relative overflow-hidden">
      {/* Background radial atmosphere */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[500px] bg-[#38251D]/60 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] bg-[#D6A66A]/10 rounded-full blur-[100px] pointer-events-none" />

      <div className="relative w-full max-w-md glass-panel rounded-3xl p-8 sm:p-10 border border-[#D6A66A]/30 shadow-2xl space-y-6 text-left">
        {/* Top Header */}
        <div className="space-y-2 text-center">
          <div className="w-14 h-14 rounded-2xl glass-card mx-auto flex items-center justify-center text-[#D6A66A] border border-[#D6A66A]/30 shadow-inner">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl text-[#F5EFE6]">
            Atelier Management
          </h2>
          <p className="text-xs text-[#D9C5AE]/80 font-light">
            Authorized access for barista directors and coffee house administrators.
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/30 text-rose-300 text-xs font-mono">
            {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] font-mono uppercase tracking-wider text-[#D9C5AE] mb-1.5">
              Admin Email
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#D9C5AE]/40" />
              <input
                type="text"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter authorized administrator email"
                className="w-full text-xs pl-10 pr-4 py-2.5 bg-[#24150F]/80 border border-[#D6A66A]/25 rounded-xl text-[#F5EFE6] placeholder-[#D9C5AE]/30 focus:outline-none focus:border-[#D6A66A]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-mono uppercase tracking-wider text-[#D9C5AE] mb-1.5">
              Security Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#D9C5AE]/40" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full text-xs pl-10 pr-4 py-2.5 bg-[#24150F]/80 border border-[#D6A66A]/25 rounded-xl text-[#F5EFE6] placeholder-[#D9C5AE]/30 focus:outline-none focus:border-[#D6A66A]"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3.5 text-xs uppercase tracking-wider font-semibold text-[#180D09] bg-[#D6A66A] hover:bg-[#c99557] rounded-xl transition-all shadow-lg cursor-pointer active:scale-95"
          >
            Authenticate & Open Console
          </button>
        </form>

        {/* Return Link */}
        <div className="text-center pt-2">
          <button
            onClick={() => navigate('home')}
            className="text-xs text-[#D9C5AE]/60 hover:text-[#F5EFE6] flex items-center justify-center gap-1.5 mx-auto transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Public Café</span>
          </button>
        </div>
      </div>
    </div>
  );
};
