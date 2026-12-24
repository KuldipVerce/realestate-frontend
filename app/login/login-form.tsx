"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { useAuth } from "@/components/auth-provider";
import { supabase } from "@/lib/supabase";

type AuthMode = "login" | "signup";

function containsUnsafeCharacters(value: string): boolean {
  return value.includes("\\") || [...value].some((character) => {
    const code = character.charCodeAt(0);
    return code < 32 || code === 127;
  });
}

function getSafeRedirectPath(): string {
  const candidate = new URLSearchParams(window.location.search).get("next");
  if (
    !candidate ||
    !candidate.startsWith("/") ||
    candidate.startsWith("//") ||
    containsUnsafeCharacters(candidate)
  ) {
    return "/";
  }

  try {
    const decoded = decodeURIComponent(candidate);
    if (
      !decoded.startsWith("/") ||
      decoded.startsWith("//") ||
      containsUnsafeCharacters(decoded)
    ) {
      return "/";
    }
    const destination = new URL(candidate, window.location.origin);
    return destination.origin === window.location.origin
      ? `${destination.pathname}${destination.search}${destination.hash}`
      : "/";
  } catch {
    return "/";
  }
}

export default function LoginForm() {
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const [mode, setMode] = useState<AuthMode>("login");
  const [errorMessage, setErrorMessage] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false);
  const googleOAuthEnabled =
    process.env.NEXT_PUBLIC_GOOGLE_OAUTH_ENABLED === "true";

  useEffect(() => {
    if (new URLSearchParams(window.location.search).has("passwordUpdated")) {
      setStatusMessage(
        "Your password has been updated. You can now log in with your new password.",
      );
    }
  }, []);

  useEffect(() => {
    if (!isLoading && user) {
      router.replace(getSafeRedirectPath());
    }
  }, [isLoading, router, user]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setStatusMessage("");

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");

    setIsSubmitting(true);
    try {
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) {
          throw error;
        }
        router.replace(getSafeRedirectPath());
        return;
      }

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
      });
      if (error) {
        throw error;
      }

      if (data.session) {
        router.replace(getSafeRedirectPath());
      } else {
        setStatusMessage(
          "Account created. Check your email to confirm your address, then log in.",
        );
        setMode("login");
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Authentication failed.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleGoogleSignIn() {
    setErrorMessage("");
    setStatusMessage("");
    setIsGoogleSubmitting(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}${getSafeRedirectPath()}`,
        },
      });
      if (error) throw error;
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Google sign-in failed.",
      );
      setIsGoogleSubmitting(false);
    }
  }

  const inputClassName =
    "mt-1.5 h-12 w-full rounded-xl border border-input bg-card px-3.5 text-sm text-foreground outline-none transition placeholder:text-muted-foreground/70 focus:border-ring focus:ring-2 focus:ring-ring/20";

  return (
    <section className="w-full">
      <p className="mb-2 text-[11px] font-bold uppercase tracking-[1.5px] text-primary/75">
        Your Nviraa account
      </p>
      <h1 className="font-display text-3xl font-semibold tracking-[-1.2px] text-foreground">
        {mode === "login" ? "Welcome back" : "Create your account"}
      </h1>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        Sign in to post properties and manage your listings.
      </p>

      <div
        className="mt-6 grid grid-cols-2 rounded-xl bg-secondary/70 p-1"
        role="group"
        aria-label="Choose login or signup"
      >
        {(["login", "signup"] as const).map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={mode === option}
            onClick={() => {
              setMode(option);
              setErrorMessage("");
              setStatusMessage("");
            }}
            className={`relative h-10 rounded-lg text-sm font-semibold transition ${
              mode === option
                ? "text-primary"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {mode === option && (
              <motion.span
                layoutId="login-mode-indicator"
                className="absolute inset-0 rounded-lg bg-card shadow-sm"
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              />
            )}
            <span className="relative z-10">
              {option === "login" ? "Login" : "Sign up"}
            </span>
          </button>
        ))}
      </div>

      {googleOAuthEnabled && (
        <>
          <button
            type="button"
            disabled={isGoogleSubmitting || isSubmitting}
            onClick={() => void handleGoogleSignIn()}
            className="mt-5 inline-flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-border bg-card text-sm font-semibold text-foreground transition hover:bg-secondary/50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <svg aria-hidden="true" viewBox="0 0 48 48" className="size-5">
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" />
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.76 7.18l7.73 6C44.42 38.05 46.98 31.86 46.98 24.55Z" />
              <path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.88.93 7.55 2.56 10.78l7.97-6.19Z" />
              <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.91-5.8l-7.73-6c-2.14 1.45-4.89 2.3-8.18 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z" />
            </svg>
            {isGoogleSubmitting ? "Connecting to Google..." : "Continue with Google"}
          </button>
          <div className="my-5 flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            or continue with email
            <span className="h-px flex-1 bg-border" />
          </div>
        </>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <label className="block text-xs font-semibold text-[#46544c]">
          Email
          <input
            className={inputClassName}
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={254}
            placeholder="you@example.com"
          />
        </label>

        <label className="block text-xs font-semibold text-[#46544c]">
          Password
          <input
            className={inputClassName}
            name="password"
            type="password"
            autoComplete={
              mode === "login" ? "current-password" : "new-password"
            }
            required
            minLength={6}
            maxLength={72}
            placeholder="At least 6 characters"
          />
        </label>

        {mode === "login" && (
          <div className="-mt-2 text-right">
            <Link
              href="/forgot-password"
              className="text-xs font-semibold text-primary underline-offset-2 hover:underline"
            >
              Forgot password?
            </Link>
          </div>
        )}

        {errorMessage && (
          <p
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800"
          >
            {errorMessage}
          </p>
        )}
        {statusMessage && (
          <p
            role="status"
            className="rounded-lg border border-primary/20 bg-primary/5 px-3.5 py-3 text-sm text-primary"
          >
            {statusMessage}
          </p>
        )}

        <button
          type="submit"
          disabled={isSubmitting || (isLoading && mode === "login")}
          className="h-12 w-full rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting
            ? "Please wait..."
            : mode === "login"
              ? "Login"
              : "Create account"}
        </button>
      </form>
    </section>
  );
}
