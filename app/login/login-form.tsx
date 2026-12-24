"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth-provider";
import { supabase } from "@/lib/supabase";

type AuthMode = "login" | "signup";

function getSafeNextPath(): string {
  const candidate = new URLSearchParams(window.location.search).get("next");
  if (!candidate) {
    return "/";
  }

  const destination = new URL(candidate, window.location.origin);
  return destination.origin === window.location.origin
    ? `${destination.pathname}${destination.search}${destination.hash}`
    : "/";
}

export default function LoginForm() {
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const [mode, setMode] = useState<AuthMode>("login");
  const [errorMessage, setErrorMessage] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).has("passwordUpdated")) {
      setStatusMessage(
        "Your password has been updated. You can now log in with your new password.",
      );
    }
  }, []);

  useEffect(() => {
    if (!isLoading && user) {
      router.replace(getSafeNextPath());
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
        router.replace(getSafeNextPath());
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
        router.replace(getSafeNextPath());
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

  const inputClassName =
    "mt-1.5 h-11 w-full rounded-lg border border-[#dfe5e0] bg-white px-3 text-sm text-[#1d2925] outline-none transition focus:border-[#668b72] focus:ring-2 focus:ring-[#668b72]/15";

  return (
    <section className="rounded-2xl border border-[#e7ebe8] bg-white p-5 shadow-[0_8px_24px_rgba(25,48,37,0.04)] sm:p-8">
      <p className="mb-2 text-[11px] font-bold uppercase tracking-[1.5px] text-[#688573]">
        Your Nestory account
      </p>
      <h1 className="text-3xl font-semibold tracking-[-1.2px] text-[#1d2925]">
        {mode === "login" ? "Welcome back" : "Create your account"}
      </h1>
      <p className="mt-2 text-sm leading-6 text-[#78827d]">
        Sign in to post properties and manage your listings.
      </p>

      <div
        className="mt-6 grid grid-cols-2 rounded-xl bg-[#f1f5f1] p-1"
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
            className={`h-10 rounded-lg text-sm font-semibold transition ${
              mode === option
                ? "bg-white text-[#214f40] shadow-sm"
                : "text-[#78827d] hover:text-[#315d4c]"
            }`}
          >
            {option === "login" ? "Login" : "Sign up"}
          </button>
        ))}
      </div>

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
              className="text-xs font-semibold text-[#315d4c] underline-offset-2 hover:underline"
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
            className="rounded-lg border border-[#dce6de] bg-[#f4f8f5] px-3.5 py-3 text-sm text-[#315d4c]"
          >
            {statusMessage}
          </p>
        )}

        <button
          type="submit"
          disabled={isSubmitting || (isLoading && mode === "login")}
          className="h-11 w-full rounded-lg bg-[#214f40] px-6 text-sm font-semibold text-white transition hover:bg-[#193d32] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#214f40]"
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
