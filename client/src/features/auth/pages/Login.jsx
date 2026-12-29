import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import AlternateEmailRounded from "@mui/icons-material/AlternateEmailRounded";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import LockOutlined from "@mui/icons-material/LockOutlined";
import VisibilityRounded from "@mui/icons-material/VisibilityRounded";
import VisibilityOffRounded from "@mui/icons-material/VisibilityOffRounded";

import AuthLayout from "@/features/auth/components/AuthLayout";
import GoogleAuthButton from "@/features/auth/components/GoogleAuthButton";
import LoadingSpinner from "@/shared/components/ui/LoadingSpinner";
import { useAuth } from "@/features/auth/hooks/useAuth";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/;
const USERNAME_PATTERN = /^[A-Za-z0-9_]{3,30}$/;
const googleSignInAvailable = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim());

const validateIdentifier = (value) => {
  const identifier = value.trim();
  if (!identifier) return "Enter your email address or username.";
  if (identifier.length > 320) return "Email or username is too long.";
  if (identifier.includes("@")) {
    return identifier.length <= 254 && EMAIL_PATTERN.test(identifier)
      ? true
      : "Enter a valid email address.";
  }
  return USERNAME_PATTERN.test(identifier)
    ? true
    : "Use a valid 3–30 character username, with no spaces.";
};

const Login = () => {
  const { login, googleLogin } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState("");
  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors, isSubmitting, isValid },
  } = useForm({ mode: "onChange" });

  const onSubmit = async ({ identifier, password }) => {
    setFormError("");
    try {
      await login(identifier.trim(), password);
      navigate("/");
    } catch (error) {
      const message = error?.response?.data?.message || "Login failed. Please check your details and try again.";
      if (/invalid email or password/i.test(message)) {
        setError("password", { type: "server", message: "Email or password is incorrect." });
        setFocus("password");
      } else {
        setFormError(message);
      }
    }
  };

  const handleGoogleSuccess = async (response) => {
    if (!response.credential) {
      setFormError("Google login failed. Please try again.");
      return;
    }
    try {
      await googleLogin(response.credential);
      navigate("/");
    } catch (error) {
      setFormError(error?.response?.data?.message || "Google login failed. Please try again.");
    }
  };

  return (
    <AuthLayout
      compact
      title="Welcome back"
      subtitle="Sign in to pick up where your meme feed left off."
      panelTitle="Your meme people are here."
      panelDescription="Get back to the jokes, creators, and saved memes that make MemeHub yours."
      footer={(
        <>
          New to MemeHub?{" "}
          <Link to="/register" className="font-bold text-primary-600 underline-offset-4 hover:underline">Create an account</Link>
        </>
      )}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 lg:space-y-3" noValidate>
        <div>
          <label htmlFor="identifier" className="mb-2 block text-sm font-semibold">Email or username</label>
          <div className="relative">
            <AlternateEmailRounded
              fontSize="small"
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-base-content/45"
            />
            <input
              id="identifier"
              type="text"
              autoComplete="username"
              maxLength={320}
              aria-invalid={Boolean(errors.identifier)}
              aria-describedby={errors.identifier ? "identifier-error" : undefined}
              {...register("identifier", {
                required: "Enter your email address or username.",
                onChange: () => setFormError(""),
                validate: validateIdentifier,
                maxLength: { value: 320, message: "Email or username is too long." },
              })}
              className={`h-12 w-full rounded-xl border bg-base-100 pl-10 pr-3 text-sm text-base-content outline-none ring-2 ring-transparent transition placeholder:text-base-content/40 ${errors.identifier ? "border-error/50 focus:border-error focus:ring-error/15" : "border-base-300 focus:border-primary-500 focus:ring-primary-500/15"}`}
              placeholder="you@example.com or memeUser"
              spellCheck="false"
            />
          </div>
          {errors.identifier && <p id="identifier-error" className="mt-2 text-xs font-medium text-red-600" role="alert">{errors.identifier.message}</p>}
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
              autoComplete="current-password"
              maxLength={128}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "password-error" : undefined}
              {...register("password", {
                required: "Password is required.",
                onChange: () => setFormError(""),
                maxLength: { value: 128, message: "Password can be up to 128 characters." },
              })}
              className={`h-12 w-full rounded-xl border bg-base-100 pl-10 pr-12 text-sm text-base-content outline-none ring-2 ring-transparent transition placeholder:text-base-content/40 ${errors.password ? "border-error/50 focus:border-error focus:ring-error/15" : "border-base-300 focus:border-primary-500 focus:ring-primary-500/15"}`}
              placeholder="Enter your password"
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-base-content/55 transition hover:bg-base-200 hover:text-base-content focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
            >
              {showPassword ? <VisibilityOffRounded fontSize="small" /> : <VisibilityRounded fontSize="small" />}
            </button>
          </div>
          <div className="mt-2 flex items-start justify-between gap-3">
            {errors.password ? <p id="password-error" className="text-xs font-medium text-red-600" role="alert">{errors.password.message}</p> : <span />}
            <Link to="/forgot-password" className="shrink-0 text-xs font-semibold text-primary-600 underline-offset-4 hover:underline">Forgot password?</Link>
          </div>
        </div>

        {formError && (
          <p className="rounded-xl border border-red-600/20 bg-red-600/10 px-4 py-3 text-sm font-medium text-red-600" role="alert">
            {formError}
          </p>
        )}

        <button
          type="submit"
          disabled={isSubmitting || !isValid}
          className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary-500 px-5 text-sm font-bold text-white shadow-lg shadow-primary-500/20 transition hover:bg-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-base-100 disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none"
        >
          {isSubmitting ? <LoadingSpinner size="sm" color="text-white" /> : <ArrowForwardRounded fontSize="small" aria-hidden="true" />}
          {isSubmitting ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <div className="mt-6">
        {googleSignInAvailable ? (
          <>
            <div className="mb-5 flex items-center gap-3 text-xs font-medium text-base-content/45">
              <span className="h-px flex-1 bg-base-300" />
              OR
              <span className="h-px flex-1 bg-base-300" />
            </div>
            <GoogleAuthButton
              onSuccess={handleGoogleSuccess}
              onError={() => setFormError("Google login failed. Please try again.")}
              text="signin_with"
            />
          </>
        ) : (
          <p className="rounded-xl bg-base-200 px-4 py-3 text-center text-xs text-base-content/60">
            Google sign-in is not configured here yet. Use your email or username instead.
          </p>
        )}
      </div>
    </AuthLayout>
  );
};

export default Login;
