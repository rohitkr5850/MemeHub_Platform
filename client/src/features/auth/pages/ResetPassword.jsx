import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import ArrowBackRounded from '@mui/icons-material/ArrowBackRounded';
import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded';
import LockOutlined from '@mui/icons-material/LockOutlined';
import VisibilityRounded from '@mui/icons-material/VisibilityRounded';
import VisibilityOffRounded from '@mui/icons-material/VisibilityOffRounded';

import AuthLayout from '@/features/auth/components/AuthLayout';
import LoadingSpinner from '@/shared/components/ui/LoadingSpinner';
import { useToast } from '@/shared/hooks/useToast';
import { resetPassword } from '@/features/auth/services/passwordResetService';

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const token = searchParams.get('token') || '';
  const validToken = /^[a-f0-9]{64}$/i.test(token);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (password.length < 8 || password.length > 128 || !password.trim()) {
      showToast('Password must be 8–128 characters and cannot be blank.', 'warning');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await resetPassword(token, password);
      showToast(result.message, 'success');
      navigate('/login', { replace: true });
    } catch (error) {
      showToast(error?.response?.data?.message || 'Could not reset the password. Please try again.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Choose a new password"
      subtitle="Use 8–128 characters. You can sign in with it after saving."
      panelTitle="One quick reset."
      panelDescription="Your password is stored securely, and this reset link can only be used once."
      footer={(
        <Link to="/login" className="inline-flex items-center gap-1.5 font-bold text-primary-600 underline-offset-4 hover:underline">
          <ArrowBackRounded fontSize="small" aria-hidden="true" />
          Back to sign in
        </Link>
      )}
    >
      {!validToken ? (
        <div className="rounded-2xl border border-warning/25 bg-warning/10 p-5" role="alert">
          <h2 className="font-bold">This reset link is invalid</h2>
          <p className="mt-2 text-sm leading-6 text-base-content/65">Request a fresh password reset link and open it from your email.</p>
          <Link to="/forgot-password" className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary-500 px-4 text-sm font-bold text-white transition-colors hover:bg-primary-600">
            Request a new link
            <ArrowForwardRounded fontSize="small" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <div>
            <label htmlFor="new-password" className="mb-2 block text-sm font-semibold">New password</label>
            <div className="relative">
              <LockOutlined fontSize="small" aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-base-content/45" />
              <input
                id="new-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                required
                aria-describedby="new-password-help"
                className="h-12 w-full rounded-xl border border-base-300 bg-base-100 pl-10 pr-12 text-sm text-base-content outline-none ring-2 ring-transparent transition placeholder:text-base-content/40 focus:border-primary-500 focus:ring-primary-500/15"
                placeholder="Enter your new password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-base-content/55 transition-colors hover:bg-base-200 hover:text-base-content focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
              >
                {showPassword ? <VisibilityOffRounded fontSize="small" /> : <VisibilityRounded fontSize="small" />}
              </button>
            </div>
            <p id="new-password-help" className="mt-2 text-xs text-base-content/55">Use 8–128 characters. Avoid an all-space password.</p>
          </div>
          <button
            type="submit"
            disabled={isSubmitting || !password}
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary-500 px-5 text-sm font-bold text-white shadow-lg shadow-primary-500/20 transition-colors hover:bg-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-base-100 disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none"
          >
            {isSubmitting ? <LoadingSpinner size="sm" color="text-white" /> : <ArrowForwardRounded fontSize="small" aria-hidden="true" />}
            {isSubmitting ? 'Saving password…' : 'Save new password'}
          </button>
        </form>
      )}
    </AuthLayout>
  );
};

export default ResetPassword;
