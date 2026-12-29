import { useState } from 'react';
import { Link } from 'react-router-dom';
import AlternateEmailRounded from '@mui/icons-material/AlternateEmailRounded';
import ArrowBackRounded from '@mui/icons-material/ArrowBackRounded';
import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded';
import PersonOutlineRounded from '@mui/icons-material/PersonOutlineRounded';

import { requestPasswordReset } from '@/features/auth/services/passwordResetService';
import AuthLayout from '@/features/auth/components/AuthLayout';
import LoadingSpinner from '@/shared/components/ui/LoadingSpinner';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/;
const USERNAME_PATTERN = /^[A-Za-z0-9_]{6,30}$/;

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [identifierError, setIdentifierError] = useState('');
  const [identifierErrorField, setIdentifierErrorField] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [formError, setFormError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const submittedEmail = String(formData.get('resetEmail') || '');
    const submittedUsername = String(formData.get('resetUsername') || '');
    setEmail(submittedEmail);
    setUsername(submittedUsername);
    const normalizedEmail = submittedEmail.trim().toLowerCase();
    const normalizedUsername = submittedUsername.trim();
    const hasEmail = Boolean(normalizedEmail);
    const hasUsername = Boolean(normalizedUsername);

    if (hasEmail && hasUsername) {
      setIdentifierErrorField('both');
      setIdentifierError('Use either your email address or username, not both.');
      return;
    }
    if (!hasEmail && !hasUsername) {
      setIdentifierErrorField('required');
      setIdentifierError('Enter your email address or username.');
      return;
    }
    if (hasEmail && (normalizedEmail.length > 254 || !EMAIL_PATTERN.test(normalizedEmail))) {
      setIdentifierErrorField('email');
      setIdentifierError('Enter a valid email address.');
      return;
    }
    if (hasUsername && !USERNAME_PATTERN.test(normalizedUsername)) {
      setIdentifierErrorField('username');
      setIdentifierError('Use 6–30 letters, numbers, or underscores for your username.');
      return;
    }

    setIdentifierError('');
    setIdentifierErrorField('');
    setFormError('');
    setIsSubmitting(true);
    try {
      const response = await requestPasswordReset(hasEmail ? normalizedEmail : normalizedUsername);
      setSuccessMessage(response?.message || 'Password reset link has been sent to your registered email ID.');
      setSubmitted(true);
    } catch (error) {
      const timedOut = error?.code === 'ECONNABORTED' || error?.code === 'ETIMEDOUT';
      setFormError(timedOut
        ? 'The request timed out. Check your inbox before requesting another reset link.'
        : error?.response?.data?.message || 'Could not send the reset link. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Use the email address or username on your MemeHub account."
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
          <p className="text-sm leading-6 text-base-content/65">{successMessage}</p>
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
                name="resetEmail"
                type="email"
                value={email}
                autoComplete="email"
                maxLength={254}
                aria-invalid={identifierErrorField === 'email' || identifierErrorField === 'both'}
                aria-describedby={identifierErrorField === 'email' ? 'reset-email-error' : undefined}
                onChange={(event) => {
                  setEmail(event.target.value);
                  if (event.target.value.trim()) setUsername('');
                  setIdentifierError('');
                  setIdentifierErrorField('');
                  setFormError('');
                }}
                className={`h-12 w-full rounded-xl border bg-base-100 pl-10 pr-3 text-sm text-base-content outline-none ring-2 ring-transparent transition placeholder:text-base-content/40 ${identifierErrorField === 'email' || identifierErrorField === 'both' ? 'border-error/50 focus:border-error focus:ring-error/15' : 'border-base-300 focus:border-primary-500 focus:ring-primary-500/15'}`}
                placeholder="you@example.com"
              />
            </div>
            {identifierErrorField === 'email' && <p id="reset-email-error" className="mt-2 text-xs font-medium text-red-600" role="alert">{identifierError}</p>}
          </div>

          <div className="flex items-center gap-3 text-xs font-bold uppercase tracking-[0.16em] text-base-content/40" aria-hidden="true">
            <span className="h-px flex-1 bg-base-300" />
            OR
            <span className="h-px flex-1 bg-base-300" />
          </div>

          <div>
            <label htmlFor="reset-username" className="mb-2 block text-sm font-semibold">Username</label>
            <div className="relative">
              <PersonOutlineRounded
                fontSize="small"
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-base-content/45"
              />
              <input
                id="reset-username"
                name="resetUsername"
                type="text"
                value={username}
                autoComplete="off"
                maxLength={30}
                spellCheck="false"
                data-1p-ignore="true"
                data-lpignore="true"
                aria-invalid={identifierErrorField === 'username' || identifierErrorField === 'both' || identifierErrorField === 'required'}
                aria-describedby={['username', 'both', 'required'].includes(identifierErrorField) ? 'reset-username-error' : undefined}
                onChange={(event) => {
                  setUsername(event.target.value);
                  if (event.target.value.trim()) setEmail('');
                  setIdentifierError('');
                  setIdentifierErrorField('');
                  setFormError('');
                }}
                className={`h-12 w-full rounded-xl border bg-base-100 pl-10 pr-3 text-sm text-base-content outline-none ring-2 ring-transparent transition placeholder:text-base-content/40 ${['username', 'both', 'required'].includes(identifierErrorField) ? 'border-error/50 focus:border-error focus:ring-error/15' : 'border-base-300 focus:border-primary-500 focus:ring-primary-500/15'}`}
                placeholder="Your username"
              />
            </div>
            {['username', 'both', 'required'].includes(identifierErrorField) && <p id="reset-username-error" className="mt-2 text-xs font-medium text-red-600" role="alert">{identifierError}</p>}
          </div>

          {formError && <p className="rounded-xl border border-red-600/20 bg-red-600/10 px-4 py-3 text-sm font-medium text-red-600" role="alert">{formError}</p>}
          <button
            type="submit"
            disabled={isSubmitting}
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
