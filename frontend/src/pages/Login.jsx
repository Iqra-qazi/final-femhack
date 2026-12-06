import { useEffect, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import AuthLayout from "../components/AuthLayout.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import useAuthLanguage from "../hooks/useAuthLanguage.js";
import { getAuthErrorMessage } from "../lib/authErrors.js";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const inputClass =
  "mt-2 w-full rounded-xl border border-lilac/20 bg-ink px-4 py-3 text-sm text-cream outline-none transition placeholder:text-cream/60 focus:border-saffron focus:ring-2 focus:ring-saffron/35";

export default function Login() {
  const { language, setLanguage, direction, copy } = useAuthLanguage();
  const { login, loading } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState("");
  const {
    register,
    handleSubmit,
    clearErrors,
    formState: { errors, isSubmitting }
  } = useForm({ mode: "onTouched" });

  useEffect(() => clearErrors(), [clearErrors, language]);

  async function onSubmit(values) {
    setServerError("");
    try {
      await login({ email: values.email.trim(), password: values.password });
      navigate("/auth/redirect", { replace: true });
    } catch (error) {
      setServerError(error);
    }
  }

  const busy = loading || isSubmitting;

  return (
    <AuthLayout
      language={language}
      onLanguageChange={setLanguage}
      direction={direction}
      copy={copy}
    >
      <section className="rounded-3xl border border-lilac/15 bg-inkSoft p-6 shadow-2xl shadow-black/20 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-saffron">{copy.login.eyebrow}</p>
        <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-cream">
          {copy.login.title}
        </h2>
        <p className="mt-3 text-sm leading-7 text-cream/75">{copy.login.description}</p>

        <form className="mt-6 space-y-5" noValidate onSubmit={handleSubmit(onSubmit)}>
          <div>
            <label htmlFor="login-email" className="text-sm font-semibold text-cream">
              {copy.login.email}
            </label>
            <input
              id="login-email"
              type="email"
              dir="ltr"
              autoComplete="email"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "login-email-error" : undefined}
              className={inputClass}
              {...register("email", {
                required: copy.register.errors.emailRequired,
                pattern: { value: emailPattern, message: copy.register.errors.invalidEmail },
                setValueAs: (value) => value.trim()
              })}
            />
            {errors.email && (
              <p id="login-email-error" className="mt-2 text-xs text-cream" role="alert">
                {errors.email.message}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="login-password" className="text-sm font-semibold text-cream">
              {copy.login.password}
            </label>
            <div className="relative mt-2">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                dir="ltr"
                autoComplete="current-password"
                aria-invalid={Boolean(errors.password)}
                aria-describedby={errors.password ? "login-password-error" : undefined}
                className={`${inputClass} mt-0 pe-12`}
                {...register("password", { required: copy.register.errors.passwordRequired })}
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                className="absolute inset-y-0 end-2 grid w-10 place-items-center rounded-lg text-cream/70 hover:text-saffron focus-visible:outline focus-visible:outline-2 focus-visible:outline-saffron"
                aria-label={showPassword ? copy.login.hidePassword : copy.login.showPassword}
                aria-pressed={showPassword}
              >
                {showPassword ? (
                  <EyeOff className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Eye className="h-5 w-5" aria-hidden="true" />
                )}
              </button>
            </div>
            {errors.password && (
              <p id="login-password-error" className="mt-2 text-xs text-cream" role="alert">
                {errors.password.message}
              </p>
            )}
          </div>

          {serverError && (
            <div className="rounded-xl border border-terracotta/60 bg-terracotta/10 px-4 py-3 text-sm leading-6 text-cream" role="alert" aria-live="assertive">
              {getAuthErrorMessage(serverError, copy)}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="flex min-h-12 w-full items-center justify-center rounded-full bg-saffron px-6 text-sm font-bold text-ink transition hover:bg-cream focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-saffron disabled:cursor-wait disabled:opacity-70"
          >
            {busy ? copy.login.submitting : copy.login.submit}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-cream/75">
          {copy.login.noAccount}{" "}
          <Link to="/register" className="font-bold text-saffron underline-offset-4 hover:underline">
            {copy.login.registerLink}
          </Link>
        </p>
      </section>
    </AuthLayout>
  );
}
