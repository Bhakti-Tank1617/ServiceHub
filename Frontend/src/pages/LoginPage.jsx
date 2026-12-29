import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { motion } from 'framer-motion';
import {
  Eye,
  EyeOff,
  Loader2,
  ArrowRight,
  ShieldCheck,
  Wrench,
  Clock,
  AlertCircle,
} from 'lucide-react';
import authWorkshopImg from '../assets/images/auth-workshop.jpg';
import BrandLogo from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { EMAIL_REGEX } from '../utils/constants';
import { extractApiError } from '../utils/formatters';

const HIGHLIGHTS = [
  { icon: Wrench, text: 'Unified repair intake & status tracking' },
  { icon: ShieldCheck, text: 'Role-based access for admins & technicians' },
  { icon: Clock, text: 'Live customer history synced with MongoDB' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/dashboard';

  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const user = await login(values);
      toast.success('Welcome back', `Signed in as ${user.name}.`);
      navigate(from === '/login' || from === '/register' ? '/dashboard' : from, {
        replace: true,
      });
    } catch (err) {
      setServerError(extractApiError(err, 'Invalid email or password.'));
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F5F7] p-3 sm:p-5 lg:p-6 flex items-center justify-center">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-6xl min-h-[680px] grid grid-cols-1 lg:grid-cols-12 rounded-[32px] overflow-hidden bg-white border border-white/80 shadow-float"
      >
        {/* Left Photographic Showcase */}
        <div className="relative lg:col-span-6 bg-[#171717] p-8 sm:p-10 lg:p-12 flex flex-col justify-between min-h-[300px] lg:min-h-full overflow-hidden">
          <img
            src={authWorkshopImg}
            alt="Modern electronics repair studio"
            className="absolute inset-0 w-full h-full object-cover object-center scale-[1.02]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#171717]/95 via-[#171717]/55 to-[#2e1065]/40" />

          <div className="relative z-10">
            <BrandLogo dark />
          </div>

          <div className="relative z-10 mt-10 lg:mt-0 space-y-6">
            <div className="space-y-3">
              <span className="inline-flex items-center rounded-full bg-white/15 backdrop-blur-md border border-white/20 px-3 py-1 text-[11px] font-semibold tracking-wide text-[#DDD6FE]">
                Service Operations Platform
              </span>
              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-white tracking-tight leading-[1.12]">
                Manage Repairs.
                <br />
                Simplify Service.
              </h1>
              <p className="text-sm sm:text-[15px] text-white/80 max-w-md leading-relaxed">
                Track every device intake, diagnose issues accurately, and coordinate your technicians from one calm, focused workspace.
              </p>
            </div>

            <div className="hidden sm:grid gap-2.5 pt-2">
              {HIGHLIGHTS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.text}
                    className="flex items-center gap-3 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 px-3.5 py-2.5"
                  >
                    <div className="w-7 h-7 rounded-xl bg-[#7C3AED]/40 border border-[#A78BFA]/30 flex items-center justify-center shrink-0">
                      <Icon className="w-3.5 h-3.5 text-[#DDD6FE]" />
                    </div>
                    <span className="text-xs font-medium text-white/90">{item.text}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Sign-In Form */}
        <div className="lg:col-span-6 p-8 sm:p-10 lg:p-14 flex flex-col justify-center bg-white">
          <div className="w-full max-w-md mx-auto">
            <div className="mb-8">
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#171717]">
                Welcome back
              </h2>
              <p className="text-sm text-[#64748B] mt-1.5">
                Sign in with your ServiceHub credentials to access your workspace.
              </p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
              <div>
                <label htmlFor="login-email" className="sh-label">
                  Email Address
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@servicehub.com"
                  className="sh-input"
                  {...register('email', {
                    required: 'Email address is required.',
                    pattern: {
                      value: EMAIL_REGEX,
                      message: 'Enter a valid email address.',
                    },
                  })}
                />
                {errors.email && (
                  <p className="text-xs font-medium text-[#DC2626] mt-1.5">
                    {errors.email.message}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="login-password" className="sh-label">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    className="sh-input pr-12"
                    {...register('password', {
                      required: 'Password is required.',
                    })}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#171717] p-1 transition-colors"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-xs font-medium text-[#DC2626] mt-1.5">
                    {errors.password.message}
                  </p>
                )}
              </div>

              {serverError && (
                <div className="flex items-start gap-2.5 rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-medium text-[#DC2626]">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{serverError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="sh-btn-primary w-full py-3.5 text-sm"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Signing in…
                  </>
                ) : (
                  <>
                    Sign In
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-8 pt-6 border-t border-slate-100 text-center">
              <p className="text-sm text-[#64748B]">
                New technician?{' '}
                <Link
                  to="/register"
                  className="font-semibold text-[#7C3AED] hover:text-[#6D28D9] transition-colors"
                >
                  Create an account
                </Link>
              </p>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
