import { useState } from 'react';
import { Link } from 'react-router-dom';
import AlternateEmailRounded from '@mui/icons-material/AlternateEmailRounded';
import ArrowBackRounded from '@mui/icons-material/ArrowBackRounded';
import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded';

import { requestPasswordReset } from '@/features/auth/services/passwordResetService';
import AuthLayout from '@/features/auth/components/AuthLayout';
import LoadingSpinner from '@/shared/components/ui/LoadingSpinner';
import { useToast } from '@/shared/hooks/useToast';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/;

const ForgotPassword = () => {
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(normalizedEmail) || normalizedEmail.length > 254) {
      showToast('Enter a valid email address.', 'warning');
      return;
    }

    setIsSubmitting(true);
    try {
      await requestPasswordReset(normalizedEmail);
      setSubmitted(true);
    } catch (error) {
      showToast(error?.response?.data?.message || 'Could not send the reset link. Please try again.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter the email connected to your MemeHub account."
      panelTitle="Back to the laughs, soon."
      panelDescription="We’ll send a secure, one-time link so you can choose a new password."
      footer={(
        <Link to="/login" className="inline-flex items-center gap-1.5 font-bold text-primary-600 underline-offset-4 hover:underline">
          <ArrowBackRounded fontSize="small" aria-hidden="true" />
          Back to sign in
        </Link>
      )}
    >
      {submitted ? (
        <div className="rounded-2xl border border-success/20 bg-success/10 p-5" role="status" aria-live="polite">
          <h2 className="font-bold">Check your inbox</h2>
          <p className="mt-2 text-sm leading-6 text-base-content/65">
            If an account exists for that email, a password reset link has been sent. The link expires in 15 minutes.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <div>
            <label htmlFor="reset-email" className="mb-2 block text-sm font-semibold">Email address</label>
            <div className="relative">
              <AlternateEmailRounded
                fontSize="small"
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-base-content/45"
              />
              <input
                id="reset-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                maxLength={254}
                required
                className="h-12 w-full rounded-xl border border-base-300 bg-base-100 pl-10 pr-3 text-sm text-base-content outline-none ring-2 ring-transparent transition placeholder:text-base-content/40 focus:border-primary-500 focus:ring-primary-500/15"
                placeholder="you@example.com"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={isSubmitting || !email.trim()}
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary-500 px-5 text-sm font-bold text-white shadow-lg shadow-primary-500/20 transition-colors hover:bg-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-base-100 disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none"
          >
            {isSubmitting ? <LoadingSpinner size="sm" color="text-white" /> : <ArrowForwardRounded fontSize="small" aria-hidden="true" />}
            {isSubmitting ? 'Sending link…' : 'Send reset link'}
          </button>
        </form>
      )}
    </AuthLayout>
  );
};

export default ForgotPassword;
