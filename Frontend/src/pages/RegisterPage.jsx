import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { motion } from 'framer-motion';
import {
  Eye,
  EyeOff,
  Loader2,
  ArrowRight,
  AlertCircle,
  Wrench,
} from 'lucide-react';
import authWorkshopImg from '../assets/images/auth-workshop.jpg';
import BrandLogo from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { EMAIL_REGEX } from '../utils/constants';
import { extractApiError, getPasswordStrength } from '../utils/formatters';

export default function RegisterPage() {
  const { register: registerUser, login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  });

  const passwordValue = watch('password');
  const strength = getPasswordStrength(passwordValue);

  const onSubmit = async (values) => {
    setServerError('');
    try {
      await registerUser({
        name: values.name,
        email: values.email,
        password: values.password,
      });

      // Authenticate using existing login endpoint
      await login({
        email: values.email,
        password: values.password,
      });

      toast.success('Account created', 'Your technician account is ready.');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setServerError(extractApiError(err, 'Could not create account. Please try again.'));
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F5F7] p-3 sm:p-5 lg:p-6 flex items-center justify-center">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-6xl min-h-[700px] grid grid-cols-1 lg:grid-cols-12 rounded-[32px] overflow-hidden bg-white border border-white/80 shadow-float"
      >
        {/* Left Photographic Showcase */}
        <div className="relative lg:col-span-6 bg-[#171717] p-8 sm:p-10 lg:p-12 flex flex-col justify-between min-h-[260px] lg:min-h-full overflow-hidden">
          <img
            src={authWorkshopImg}
            alt="Electronics repair workshop"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#171717]/95 via-[#171717]/55 to-[#2e1065]/40" />

          <div className="relative z-10">
            <BrandLogo dark />
          </div>

          <div className="relative z-10 mt-10 lg:mt-0 space-y-5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/20 px-3 py-1 text-[11px] font-semibold tracking-wide text-[#DDD6FE]">
              <Wrench className="w-3 h-3" />
              Technician Onboarding
            </span>
            <h1 className="text-3xl sm:text-4xl lg:text-[40px] font-extrabold text-white tracking-tight leading-[1.12]">
              Join the ServiceHub
              <br />
              Repair Team.
            </h1>
            <p className="text-sm sm:text-[15px] text-white/80 max-w-md leading-relaxed">
              Public signups automatically create technician accounts, giving you instant access to customer intake and repair tracking.
            </p>
          </div>
        </div>

        {/* Right Signup Form */}
        <div className="lg:col-span-6 p-8 sm:p-10 lg:p-12 flex flex-col justify-center bg-white">
          <div className="w-full max-w-md mx-auto">
            <div className="mb-7">
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#171717]">
                Create Account
              </h2>
              <p className="text-sm text-[#64748B] mt-1.5">
                Register as a technician. Administrator accounts are provisioned separately.
              </p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              <div>
                <label htmlFor="reg-name" className="sh-label">
                  Full Name
                </label>
                <input
                  id="reg-name"
                  type="text"
                  autoComplete="name"
                  placeholder="Kabir Sharma"
                  className="sh-input"
                  {...register('name', {
                    required: 'Full name is required.',
                    validate: (v) => v.trim().length > 0 || 'Full name cannot be empty.',
                  })}
                />
                {errors.name && (
                  <p className="text-xs font-medium text-[#DC2626] mt-1.5">
                    {errors.name.message}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="reg-email" className="sh-label">
                  Email Address
                </label>
                <input
                  id="reg-email"
                  type="email"
                  autoComplete="email"
                  placeholder="kabir@servicehub.com"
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
                <label htmlFor="reg-password" className="sh-label">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    className="sh-input pr-12"
                    {...register('password', {
                      required: 'Password is required.',
                      minLength: {
                        value: 8,
                        message: 'Password must be at least 8 characters long.',
                      },
                    })}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#171717] p-1"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>

                {/* Password Strength Indicator */}
                {passwordValue && (
                  <div className="mt-2 space-y-1">
                    <div className="flex gap-1.5">
                      {[1, 2, 3, 4].map((level) => (
                        <div
                          key={level}
                          className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${
                            level <= strength.score ? strength.color : 'bg-slate-200'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-[11px] font-medium text-[#64748B]">
                      Password strength:{' '}
                      <span className="font-semibold text-[#171717]">{strength.label}</span>
                    </p>
                  </div>
                )}

                {errors.password && (
                  <p className="text-xs font-medium text-[#DC2626] mt-1.5">
                    {errors.password.message}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="reg-confirm" className="sh-label">
                  Confirm Password
                </label>
                <div className="relative">
                  <input
                    id="reg-confirm"
                    type={showConfirm ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Re-enter your password"
                    className="sh-input pr-12"
                    {...register('confirmPassword', {
                      required: 'Please confirm your password.',
                      validate: (v) =>
                        v === passwordValue || 'Passwords do not match.',
                    })}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((prev) => !prev)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#171717] p-1"
                    aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                  >
                    {showConfirm ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <p className="text-xs font-medium text-[#DC2626] mt-1.5">
                    {errors.confirmPassword.message}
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
                className="sh-btn-primary w-full py-3.5 text-sm mt-2"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Creating account…
                  </>
                ) : (
                  <>
                    Create Account
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-7 pt-5 border-t border-slate-100 text-center">
              <p className="text-sm text-[#64748B]">
                Already have an account?{' '}
                <Link
                  to="/login"
                  className="font-semibold text-[#7C3AED] hover:text-[#6D28D9] transition-colors"
                >
                  Sign In
                </Link>
              </p>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
