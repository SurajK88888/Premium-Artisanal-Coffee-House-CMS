import React, { useState } from 'react';
import { ShieldCheck, Lock, Mail, ArrowLeft, AlertCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { validateEmail, validatePassword, validateLoginPayload } from '../../utils/validation';

export const AdminLogin: React.FC = () => {
  const { loginAdmin, navigate } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const [isLoading, setIsLoading] = useState(false);

  const validateField = (field: 'email' | 'password', value: string): string | null => {
    if (field === 'email') return validateEmail(value, true);
    return validatePassword(value, { required: true, isLogin: true });
  };

  const handleFieldChange = (field: 'email' | 'password', value: string) => {
    if (field === 'email') setEmail(value);
    else setPassword(value);
    setError(null);

    const err = validateField(field, value);
    setFieldErrors((prev) => {
      const next = { ...prev };
      if (err && (touched[field] || value.trim().length > 0)) {
        next[field] = err;
      } else if (!err) {
        delete next[field];
      }
      return next;
    });
  };

  const handleFieldBlur = (field: 'email' | 'password', value: string) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const err = validateField(field, value);
    setFieldErrors((prev) => {
      const next = { ...prev };
      if (err) next[field] = err;
      else delete next[field];
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setTouched({ email: true, password: true });

    const localCheck = validateLoginPayload({ email, password });
    if (!localCheck.valid) {
      setFieldErrors(localCheck.errors);
      setError(Object.values(localCheck.errors)[0] || 'Please fix the highlighted fields.');
      return;
    }

    setFieldErrors({});
    setIsLoading(true);
    try {
      const res = await loginAdmin(email, password);
      setIsLoading(false);
      if (!res.success) {
        if (res.fieldErrors) setFieldErrors(res.fieldErrors);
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
          <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/30 text-rose-300 text-xs font-mono flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor="admin-email" className="block text-[11px] font-mono uppercase tracking-wider text-[#D9C5AE] mb-1.5">
              Admin Email *
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#D9C5AE]/40" />
              <input
                id="admin-email"
                type="email"
                value={email}
                onChange={(e) => handleFieldChange('email', e.target.value)}
                onBlur={(e) => handleFieldBlur('email', e.target.value)}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? 'admin-email-error' : undefined}
                placeholder="Enter authorized administrator email"
                className={`w-full text-xs pl-10 pr-4 py-2.5 bg-[#24150F]/80 border rounded-xl text-[#F5EFE6] placeholder-[#D9C5AE]/30 focus:outline-none transition-colors ${
                  fieldErrors.email
                    ? 'border-rose-500/80 focus:border-rose-400'
                    : 'border-[#D6A66A]/25 focus:border-[#D6A66A]'
                }`}
              />
            </div>
            {fieldErrors.email && (
              <p id="admin-email-error" className="mt-1.5 text-[11px] font-mono text-rose-400 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{fieldErrors.email}</span>
              </p>
            )}
          </div>

          <div>
            <label htmlFor="admin-password" className="block text-[11px] font-mono uppercase tracking-wider text-[#D9C5AE] mb-1.5">
              Security Password *
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#D9C5AE]/40" />
              <input
                id="admin-password"
                type="password"
                value={password}
                onChange={(e) => handleFieldChange('password', e.target.value)}
                onBlur={(e) => handleFieldBlur('password', e.target.value)}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={fieldErrors.password ? 'admin-password-error' : undefined}
                placeholder="••••••••"
                className={`w-full text-xs pl-10 pr-4 py-2.5 bg-[#24150F]/80 border rounded-xl text-[#F5EFE6] placeholder-[#D9C5AE]/30 focus:outline-none transition-colors ${
                  fieldErrors.password
                    ? 'border-rose-500/80 focus:border-rose-400'
                    : 'border-[#D6A66A]/25 focus:border-[#D6A66A]'
                }`}
              />
            </div>
            {fieldErrors.password && (
              <p id="admin-password-error" className="mt-1.5 text-[11px] font-mono text-rose-400 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{fieldErrors.password}</span>
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3.5 text-xs uppercase tracking-wider font-semibold text-[#180D09] bg-[#D6A66A] hover:bg-[#c99557] rounded-xl transition-all shadow-lg cursor-pointer active:scale-95 disabled:opacity-60"
          >
            {isLoading ? 'Verifying Credentials...' : 'Authenticate & Open Console'}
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
