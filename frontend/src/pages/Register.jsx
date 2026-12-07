import { useEffect, useState } from "react";
import { Check, Eye, EyeOff } from "lucide-react";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";
import AuthLayout from "../components/AuthLayout.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import useAuthLanguage from "../hooks/useAuthLanguage.js";
import { getAuthErrorMessage } from "../lib/authErrors.js";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const phonePattern = /^03\d{2}-\d{7}$/;
const inputClass =
  "mt-2 w-full rounded-xl border border-lilac/20 bg-ink px-4 py-3 text-sm text-cream outline-none transition placeholder:text-cream/60 focus:border-saffron focus:ring-2 focus:ring-saffron/35";

export default function Register() {
  const { language, setLanguage, direction, copy } = useAuthLanguage();
  const { register: createAccount, loading } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [notice, setNotice] = useState(null);
  const {
    register,
    handleSubmit,
    watch,
    clearErrors,
    formState: { errors, isSubmitting }
  } = useForm({
    mode: "onTouched",
    defaultValues: { requestedRole: "customer" }
  });

  useEffect(() => clearErrors(), [clearErrors, language]);

  const requestedRole = watch("requestedRole");
  const watchedPassword = watch("password");
  const password = typeof watchedPassword === "string" ? watchedPassword : "";
  const passwordLength = password?.length ?? 0;
  const hasMinimumLength = passwordLength >= 8;
  const hasNumber = /\d/.test(password);
  const strongPassword = hasMinimumLength && hasNumber && passwordLength >= 12 && /[^A-Za-z0-9]/.test(password);
  const strength = passwordLength === 0
    ? 0
    : strongPassword
      ? 3
      : hasMinimumLength && hasNumber
        ? 2
        : 1;
  const strengthLabel = strength === 3
    ? copy.register.strength.strong
    : strength === 2
      ? copy.register.strength.good
      : copy.register.strength.weak;
  const busy = loading || isSubmitting;

  async function onSubmit(values) {
    setNotice(null);

    try {
      const details = {
        name: values.name.trim(),
        email: values.email.trim(),
        phone: values.phone.trim(),
        password: values.password,
        role: {
          customer: "Customer",
          provider: "Provider",
          admin: "Admin"
        }[values.requestedRole]
      };
      if (values.requestedRole === "admin") {
        details.inviteCode = values.inviteCode.trim();
      }
      await createAccount(details);
      setNotice({ type: "success", key: "success" });
    } catch (error) {
      setNotice({ type: "error", error });
    }
  }

  const noticeText = notice
    ? notice.error
      ? getAuthErrorMessage(notice.error, copy)
      : copy.register[notice.key]
    : "";

  return (
    <AuthLayout
      language={language}
      onLanguageChange={setLanguage}
      direction={direction}
      copy={copy}
    >
      <section className="rounded-3xl border border-lilac/15 bg-inkSoft p-6 shadow-2xl shadow-black/20 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-saffron">{copy.register.eyebrow}</p>
        <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-cream">
          {copy.register.title}
        </h2>
        <p className="mt-3 text-sm leading-7 text-cream/75">{copy.register.description}</p>

        <form className="mt-6 space-y-4" noValidate onSubmit={handleSubmit(onSubmit)}>
          <div>
            <label htmlFor="register-role" className="text-sm font-semibold text-cream">
              {copy.register.roleLabel}
            </label>
            <select
              id="register-role"
              className={`${inputClass} cursor-pointer`}
              {...register("requestedRole")}
            >
              <option value="customer">{copy.register.roles.customer}</option>
              <option value="provider">{copy.register.roles.provider}</option>
              <option value="admin">{copy.register.roles.admin}</option>
            </select>
            <p className="mt-2 text-xs leading-5 text-cream/70">{copy.register.customerNote}</p>
          </div>

          {requestedRole === "admin" && (
            <div>
              <label htmlFor="admin-invite" className="text-sm font-semibold text-cream">
                {copy.register.inviteCode}
              </label>
              <input
                id="admin-invite"
                type="password"
                autoComplete="off"
                dir="ltr"
                aria-invalid={Boolean(errors.inviteCode)}
                aria-describedby={errors.inviteCode ? "admin-invite-error" : "admin-invite-note"}
                className={inputClass}
                {...register("inviteCode", { required: copy.register.errors.inviteRequired })}
              />
              <p id="admin-invite-note" className="mt-2 text-xs leading-5 text-cream/70">
                {copy.register.inviteNote}
              </p>
              {errors.inviteCode && (
                <p id="admin-invite-error" className="mt-2 text-xs text-cream" role="alert">
                  {errors.inviteCode.message}
                </p>
              )}
            </div>
          )}

          <div>
            <label htmlFor="register-name" className="text-sm font-semibold text-cream">
              {copy.register.name}
            </label>
            <input
              id="register-name"
              type="text"
              autoComplete="name"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? "register-name-error" : undefined}
              className={inputClass}
              {...register("name", {
                required: copy.register.errors.nameRequired,
                validate: (value) => (
                  typeof value === "string"
                  && value.trim().length > 0
                ) || copy.register.errors.nameRequired,
                setValueAs: (value) => value.trim()
              })}
            />
            {errors.name && (
              <p id="register-name-error" className="mt-2 text-xs text-cream" role="alert">
                {errors.name.message}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="register-email" className="text-sm font-semibold text-cream">
              {copy.register.email}
            </label>
            <input
              id="register-email"
              type="email"
              dir="ltr"
              autoComplete="email"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "register-email-error" : undefined}
              className={inputClass}
              {...register("email", {
                required: copy.register.errors.emailRequired,
                pattern: { value: emailPattern, message: copy.register.errors.invalidEmail },
                setValueAs: (value) => value.trim()
              })}
            />
            {errors.email && (
              <p id="register-email-error" className="mt-2 text-xs text-cream" role="alert">
                {errors.email.message}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="register-phone" className="text-sm font-semibold text-cream">
              {copy.register.phone}
            </label>
            <input
              id="register-phone"
              type="tel"
              dir="ltr"
              autoComplete="tel"
              placeholder={copy.register.phonePlaceholder}
              aria-invalid={Boolean(errors.phone)}
              aria-describedby={errors.phone ? "register-phone-error" : "register-phone-note"}
              className={inputClass}
              {...register("phone", {
                required: copy.register.errors.phoneRequired,
                pattern: { value: phonePattern, message: copy.register.errors.phoneFormat },
                setValueAs: (value) => value.trim()
              })}
            />
            {errors.phone && (
              <p id="register-phone-error" className="mt-2 text-xs text-cream" role="alert">
                {errors.phone.message}
              </p>
            )}
            <p id="register-phone-note" className="mt-2 text-xs leading-5 text-cream/70">
              {copy.register.phoneNote}
            </p>
          </div>

          <div>
            <label htmlFor="register-password" className="text-sm font-semibold text-cream">
              {copy.register.password}
            </label>
            <div className="relative mt-2">
              <input
                id="register-password"
                type={showPassword ? "text" : "password"}
                dir="ltr"
                autoComplete="new-password"
                aria-invalid={Boolean(errors.password)}
                aria-describedby="password-guidance register-password-error"
                className={`${inputClass} mt-0 pe-12`}
                {...register("password", {
                  required: copy.register.errors.passwordRequired,
                  minLength: { value: 8, message: copy.register.errors.passwordLength },
                  pattern: { value: /\d/, message: copy.register.errors.passwordNumber }
                })}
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
            <div id="password-guidance" className="mt-3 space-y-2">
              <div className="flex items-center gap-2 text-xs text-cream/80">
                <Check className={`h-4 w-4 ${hasMinimumLength ? "text-firoza" : "text-cream/50"}`} aria-hidden="true" />
                {copy.register.passwordLength}
              </div>
              <div className="flex items-center gap-2 text-xs text-cream/80">
                <Check className={`h-4 w-4 ${hasNumber ? "text-firoza" : "text-cream/50"}`} aria-hidden="true" />
                {copy.register.passwordNumber}
              </div>
              <div className="flex items-center gap-2">
                {[1, 2, 3].map((level) => (
                  <span
                    key={level}
                    className={`h-1.5 flex-1 rounded-full ${
                      level <= strength
                        ? strength === 3
                          ? "bg-firoza"
                          : "bg-saffron"
                        : "bg-cream/15"
                    }`}
                    aria-hidden="true"
                  />
                ))}
                <span className="ms-2 text-xs text-cream/75" aria-live="polite">
                  {strengthLabel}
                </span>
              </div>
            </div>
            {errors.password && (
              <p id="register-password-error" className="mt-2 text-xs text-cream" role="alert">
                {errors.password.message}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="register-confirm-password" className="text-sm font-semibold text-cream">
              {copy.register.confirmPassword}
            </label>
            <div className="relative mt-2">
              <input
                id="register-confirm-password"
                type={showConfirmPassword ? "text" : "password"}
                dir="ltr"
                autoComplete="new-password"
                aria-invalid={Boolean(errors.confirmPassword)}
                aria-describedby={errors.confirmPassword ? "register-confirm-error" : undefined}
                className={`${inputClass} mt-0 pe-12`}
                {...register("confirmPassword", {
                  required: copy.register.errors.passwordRequired,
                  validate: (value) => value === password || copy.register.errors.passwordMismatch
                })}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((visible) => !visible)}
                className="absolute inset-y-0 end-2 grid w-10 place-items-center rounded-lg text-cream/70 hover:text-saffron focus-visible:outline focus-visible:outline-2 focus-visible:outline-saffron"
                aria-label={showConfirmPassword ? copy.login.hidePassword : copy.login.showPassword}
                aria-pressed={showConfirmPassword}
              >
                {showConfirmPassword ? (
                  <EyeOff className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Eye className="h-5 w-5" aria-hidden="true" />
                )}
              </button>
            </div>
            {errors.confirmPassword && (
              <p id="register-confirm-error" className="mt-2 text-xs text-cream" role="alert">
                {errors.confirmPassword.message}
              </p>
            )}
          </div>

          {notice && (
            <div
              className={`rounded-xl border px-4 py-3 text-sm leading-6 text-cream ${
                notice.type === "success"
                  ? "border-firoza/50 bg-firoza/10"
                  : "border-terracotta/60 bg-terracotta/10"
              }`}
              role={notice.type === "error" ? "alert" : "status"}
              aria-live={notice.type === "error" ? "assertive" : "polite"}
            >
              {noticeText}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="flex min-h-12 w-full items-center justify-center rounded-full bg-saffron px-6 text-sm font-bold text-ink transition hover:bg-cream focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-saffron disabled:cursor-wait disabled:opacity-70"
          >
            {busy ? copy.register.submitting : copy.register.submit}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-cream/75">
          {copy.register.existingAccount}{" "}
          <Link to="/login" className="font-bold text-saffron underline-offset-4 hover:underline">
            {copy.register.loginLink}
          </Link>
        </p>
      </section>
    </AuthLayout>
  );
}
