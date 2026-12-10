import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, BriefcaseBusiness, LoaderCircle, LockKeyhole, Mail } from "lucide-react";
import { useForm } from "react-hook-form";
import { useLocation, useNavigate } from "react-router-dom";
import { z } from "zod";
import { useAuth } from "../context/AuthContext";
import { DEMO_CREDENTIALS, ROUTES } from "../utils/constants";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

type LoginValues = z.infer<typeof loginSchema>;
interface LoginLocationState {
  from?: {
    pathname: string;
  };
}

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [formError, setFormError] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: DEMO_CREDENTIALS,
  });

  async function onSubmit(values: LoginValues) {
    setFormError("");
    try {
      await login(values.email, values.password);
      const state = location.state as LoginLocationState | null;
      navigate(state?.from?.pathname ?? ROUTES.dashboard, { replace: true });
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Unable to sign in. Please try again.");
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-paper px-5 py-12">
      <section className="grid w-full max-w-5xl overflow-hidden rounded-md border border-line bg-surface lg:grid-cols-[1fr_0.92fr]">
        <div className="relative hidden min-h-[620px] flex-col justify-between overflow-hidden bg-accent p-12 text-on-accent lg:flex">
          <div className="absolute -right-24 -top-20 h-80 w-80 rounded-md border-[48px] border-accent-edge" />
          <div className="absolute -bottom-28 -left-20 h-96 w-96 rounded-md border-[64px] border-accent-edge" />
          <div className="relative flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-md border border-accent-edge">
              <BriefcaseBusiness size={22} />
            </span>
            <span className="font-display text-xl font-medium tracking-tight">Orbit People</span>
          </div>
          <div className="relative max-w-sm">
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em]">People, in sync</p>
            <h1 className="font-display text-4xl font-medium leading-tight tracking-tight">
              A clearer view of your most important asset.
            </h1>
            <p className="mt-5 leading-7">
              Bring employee information, teams, and workplace operations together in one calm workspace.
            </p>
          </div>
          <p className="relative text-sm">Employee management, made thoughtful.</p>
        </div>

        <div className="flex items-center px-7 py-12 sm:px-12 lg:px-14">
          <div className="mx-auto w-full max-w-sm">
            <div className="mb-10 lg:hidden">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-md bg-accent text-on-accent">
                <BriefcaseBusiness size={22} />
              </span>
            </div>
            <p className="eyebrow">Welcome back</p>
            <h2 className="mt-2 font-display text-3xl font-medium tracking-tight text-ink">Sign in to your account</h2>
            <p className="mt-3 text-sm leading-6 text-muted">Use your work account to continue to Orbit People.</p>

            <form className="mt-8 space-y-5" onSubmit={handleSubmit(onSubmit)} noValidate>
              <div>
                <label htmlFor="email" className="mb-2 block text-sm font-medium text-ink">Email address</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" size={18} />
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? "email-error" : undefined}
                    className="w-full rounded-md border border-line bg-surface py-3 pl-11 pr-4 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent"
                    placeholder="you@company.com"
                    {...register("email")}
                  />
                </div>
                {errors.email && <p id="email-error" className="mt-1.5 text-xs text-negative">{errors.email.message}</p>}
              </div>

              <div>
                <label htmlFor="password" className="mb-2 block text-sm font-medium text-ink">Password</label>
                <div className="relative">
                  <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" size={18} />
                  <input
                    id="password"
                    type="password"
                    autoComplete="current-password"
                    aria-invalid={Boolean(errors.password)}
                    aria-describedby={errors.password ? "password-error" : undefined}
                    className="w-full rounded-md border border-line bg-surface py-3 pl-11 pr-4 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent"
                    placeholder="Enter your password"
                    {...register("password")}
                  />
                </div>
                {errors.password && <p id="password-error" className="mt-1.5 text-xs text-negative">{errors.password.message}</p>}
              </div>

              {formError && <p role="alert" className="rounded-md border border-negative bg-negative-soft px-4 py-3 text-sm text-negative">{formError}</p>}

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex w-full items-center justify-center gap-2 rounded-md bg-accent px-4 py-3.5 text-sm font-semibold text-on-accent transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isSubmitting ? <LoaderCircle className="animate-spin" size={18} /> : <>Sign in <ArrowRight size={17} /></>}
              </button>
            </form>

            <div className="mt-7 rounded-md border border-line bg-accent-soft px-4 py-3.5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">Demo account</p>
              <p className="mt-1 font-mono text-xs text-ink">{DEMO_CREDENTIALS.email}</p>
              <p className="mt-0.5 font-mono text-xs text-muted">Password: {DEMO_CREDENTIALS.password}</p>
            </div>
            <p className="mt-8 text-center text-xs text-muted">© 2026 Orbit People. All rights reserved.</p>
          </div>
        </div>
      </section>
    </main>
  );
}
