import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import AlternateEmailRounded from "@mui/icons-material/AlternateEmailRounded";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import LockOutlined from "@mui/icons-material/LockOutlined";
import PersonOutlineRounded from "@mui/icons-material/PersonOutlineRounded";
import VisibilityRounded from "@mui/icons-material/VisibilityRounded";
import VisibilityOffRounded from "@mui/icons-material/VisibilityOffRounded";

import AuthLayout from "@/features/auth/components/AuthLayout";
import GoogleAuthButton from "@/features/auth/components/GoogleAuthButton";
import LoadingSpinner from "@/shared/components/ui/LoadingSpinner";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useToast } from "@/shared/hooks/useToast";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/;
const USERNAME_PATTERN = /^[A-Za-z0-9_]{6,30}$/;
const googleSignInAvailable = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim());

const Register = () => {
  const { register: registerUser, googleLogin } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isValid },
  } = useForm({ mode: "onChange" });

  const onSubmit = async (data) => {
    try {
      await registerUser(data.username, data.email.trim().toLowerCase(), data.password);
      showToast("Account created successfully!", "success");
      navigate("/");
    } catch (error) {
      const message = error?.response?.data?.message || "Signup failed. Please check your details and try again.";
      showToast(message, "error");
    }
  };

  const handleGoogleSuccess = async (response) => {
    if (!response.credential) {
      showToast("Google signup failed. Please try again.", "error");
      return;
    }
    try {
      await googleLogin(response.credential);
      showToast("Signed up with Google!", "success");
      navigate("/");
    } catch (error) {
      showToast(error?.response?.data?.message || "Google signup failed. Please try again.", "error");
    }
  };

  return (
    <AuthLayout
      compact
      title="Create your account"
      subtitle="A username, email, and password are all you need to join in."
      panelTitle="Bring your sense of humor."
      panelDescription="Find a feed full of new memes, meet the people behind them, and save the ones worth sharing."
      footer={(
        <>
          Already have an account?{" "}
          <Link to="/login" className="font-bold text-primary-600 underline-offset-4 hover:underline">Sign in</Link>
        </>
      )}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 lg:space-y-3" noValidate>
        <div>
          <label htmlFor="username" className="mb-2 block text-sm font-semibold">Username</label>
          <div className="relative">
            <PersonOutlineRounded
              fontSize="small"
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-base-content/45"
            />
            <input
              id="username"
              type="text"
              autoComplete="username"
              maxLength={30}
              aria-invalid={Boolean(errors.username)}
              aria-describedby={errors.username ? "username-error" : "username-help"}
              {...register("username", {
                required: "Username is required.",
                minLength: { value: 6, message: "Username must be at least 6 characters." },
                maxLength: { value: 30, message: "Username can be up to 30 characters." },
                pattern: {
                  value: USERNAME_PATTERN,
                  message: "Use letters, numbers, and underscores only. Spaces aren't allowed.",
                },
              })}
              className={`h-11 w-full rounded-xl border bg-base-100 pl-10 pr-3 text-sm text-base-content outline-none ring-2 ring-transparent transition placeholder:text-base-content/40 ${errors.username ? "border-error/50 focus:border-error focus:ring-error/15" : "border-base-300 focus:border-primary-500 focus:ring-primary-500/15"}`}
              placeholder="memeCreator"
              spellCheck="false"
            />
          </div>
          {errors.username ? (
            <p id="username-error" className="mt-1.5 text-xs text-error" role="alert">{errors.username.message}</p>
          ) : (
            <p id="username-help" className="mt-1.5 text-xs text-base-content/55">6–30 characters; letters, numbers, and underscores.</p>
          )}
        </div>

        <div>
          <label htmlFor="email" className="mb-2 block text-sm font-semibold">Email address</label>
          <div className="relative">
            <AlternateEmailRounded
              fontSize="small"
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-base-content/45"
            />
            <input
              id="email"
              type="email"
              autoComplete="email"
              maxLength={254}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "email-error" : undefined}
              {...register("email", {
                required: "Email address is required.",
                maxLength: { value: 254, message: "Email address can be up to 254 characters." },
                pattern: { value: EMAIL_PATTERN, message: "Enter a valid email address." },
              })}
              className={`h-11 w-full rounded-xl border bg-base-100 pl-10 pr-3 text-sm text-base-content outline-none ring-2 ring-transparent transition placeholder:text-base-content/40 ${errors.email ? "border-error/50 focus:border-error focus:ring-error/15" : "border-base-300 focus:border-primary-500 focus:ring-primary-500/15"}`}
              placeholder="you@example.com"
              spellCheck="false"
            />
          </div>
          {errors.email && <p id="email-error" className="mt-1.5 text-xs text-error" role="alert">{errors.email.message}</p>}
        </div>

        <div>
          <label htmlFor="password" className="mb-2 block text-sm font-semibold">Password</label>
          <div className="relative">
            <LockOutlined
              fontSize="small"
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-base-content/45"
            />
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              maxLength={128}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "password-error" : "password-help"}
              {...register("password", {
                required: "Password is required.",
                minLength: { value: 8, message: "Password must be at least 8 characters." },
                maxLength: { value: 128, message: "Password can be up to 128 characters." },
                validate: (value) => value.trim().length > 0 || "Password can't contain only spaces.",
              })}
              className={`h-11 w-full rounded-xl border bg-base-100 pl-10 pr-12 text-sm text-base-content outline-none ring-2 ring-transparent transition placeholder:text-base-content/40 ${errors.password ? "border-error/50 focus:border-error focus:ring-error/15" : "border-base-300 focus:border-primary-500 focus:ring-primary-500/15"}`}
              placeholder="At least 8 characters"
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-base-content/55 transition hover:bg-base-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
            >
              {showPassword ? <VisibilityOffRounded fontSize="small" /> : <VisibilityRounded fontSize="small" />}
            </button>
          </div>
          {errors.password ? (
            <p id="password-error" className="mt-1.5 text-xs text-error" role="alert">{errors.password.message}</p>
          ) : (
            <p id="password-help" className="mt-1.5 text-xs text-base-content/55">Use 8–128 characters. Keep it private.</p>
          )}
        </div>

        <button
          type="submit"
          disabled={isSubmitting || !isValid}
          className="mt-2 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary-500 px-5 text-sm font-bold text-white shadow-lg shadow-primary-500/20 transition hover:bg-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-base-100 disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none"
        >
          {isSubmitting ? <LoadingSpinner size="sm" color="text-white" /> : <ArrowForwardRounded fontSize="small" aria-hidden="true" />}
          {isSubmitting ? "Creating account…" : "Create account"}
        </button>
      </form>

      <div className="mt-4">
        {googleSignInAvailable ? (
          <>
            <div className="mb-3 flex items-center gap-3 text-xs font-medium text-base-content/45">
              <span className="h-px flex-1 bg-base-300" />
              OR
              <span className="h-px flex-1 bg-base-300" />
            </div>
            <GoogleAuthButton
              onSuccess={handleGoogleSuccess}
              onError={() => showToast("Google signup failed. Please try again.", "error")}
              text="signup_with"
            />
          </>
        ) : (
          <p className="rounded-xl bg-base-200 px-4 py-3 text-center text-xs text-base-content/60">
            Google sign-in is not configured here yet. Use the form above instead.
          </p>
        )}
      </div>
    </AuthLayout>
  );
};

export default Register;
