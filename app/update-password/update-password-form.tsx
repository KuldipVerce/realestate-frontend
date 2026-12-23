"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type RecoveryStatus = "checking" | "ready" | "invalid";

export default function UpdatePasswordForm() {
  const router = useRouter();
  const [recoveryStatus, setRecoveryStatus] =
    useState<RecoveryStatus>("checking");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const recoveryConfirmed = useRef(false);
  const inputClassName =
    "mt-1.5 h-11 w-full rounded-lg border border-[#dfe5e0] bg-white px-3 text-sm text-[#1d2925] outline-none transition focus:border-[#668b72] focus:ring-2 focus:ring-[#668b72]/15";

  useEffect(() => {
    let isCurrent = true;
    const searchParams = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.slice(1));
    const code = searchParams.get("code");
    const recoveryHash = hashParams.get("type") === "recovery";
    const callbackError =
      searchParams.get("error_description") ??
      hashParams.get("error_description") ??
      searchParams.get("error") ??
      searchParams.get("error_code") ??
      hashParams.get("error_code");

    const markReady = () => {
      recoveryConfirmed.current = true;
      setRecoveryStatus("ready");
      window.history.replaceState(
        window.history.state,
        "",
        window.location.pathname,
      );
    };

    if (callbackError) {
      setRecoveryStatus("invalid");
      return;
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" && session && isCurrent) {
        markReady();
      }
    });

    async function resolveRecoverySession() {
      const {
        data: { session },
        error,
      } = await supabase.auth.getSession();

      if (!isCurrent || recoveryConfirmed.current) {
        return;
      }

      if (error) {
        setRecoveryStatus("invalid");
        return;
      }

      const codeWasExchanged =
        code !== null &&
        !new URLSearchParams(window.location.search).has("code");
      if (session && (!code || codeWasExchanged || recoveryHash)) {
        markReady();
        return;
      }

      if (code) {
        const { data, error: exchangeError } =
          await supabase.auth.exchangeCodeForSession(code);

        if (!isCurrent || recoveryConfirmed.current) {
          return;
        }

        if (!exchangeError && data.session) {
          markReady();
          return;
        }
      }

      setRecoveryStatus("invalid");
    }

    void resolveRecoverySession();

    return () => {
      isCurrent = false;
      subscription.unsubscribe();
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setStatusMessage("");

    const formData = new FormData(event.currentTarget);
    const password = String(formData.get("password") ?? "");
    const confirmPassword = String(formData.get("confirm_password") ?? "");

    if (password.length < 6 || password.length > 72) {
      setErrorMessage("Your password must be between 6 and 72 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage("The passwords do not match.");
      return;
    }

    setIsSubmitting(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setErrorMessage(
          "We couldn't update your password. Please try again or request a new reset link.",
        );
        return;
      }

      const { error: signOutError } = await supabase.auth.signOut({
        scope: "local",
      });
      if (signOutError) {
        setStatusMessage(
          "Your password was updated, but we couldn't sign you out automatically. You can continue to your account.",
        );
        return;
      }

      router.replace("/login?passwordUpdated=1");
    } catch {
      setErrorMessage(
        "We couldn't update your password. Please check your connection and try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="rounded-2xl border border-[#e7ebe8] bg-white p-5 shadow-[0_8px_24px_rgba(25,48,37,0.04)] sm:p-8">
      <p className="mb-2 text-[11px] font-bold uppercase tracking-[1.5px] text-[#688573]">
        Account recovery
      </p>

      {recoveryStatus === "checking" ? (
        <>
          <h1 className="text-3xl font-semibold tracking-[-1.2px] text-[#1d2925]">
            Checking your reset link
          </h1>
          <p role="status" className="mt-3 text-sm leading-6 text-[#78827d]">
            Please wait while we verify your password reset link.
          </p>
        </>
      ) : recoveryStatus === "invalid" ? (
        <>
          <h1 className="text-3xl font-semibold tracking-[-1.2px] text-[#1d2925]">
            Reset link unavailable
          </h1>
          <p className="mt-3 text-sm leading-6 text-[#78827d]">
            This password reset link is invalid or has expired. Request a new
            link to try again.
          </p>
          <Link
            href="/forgot-password"
            className="mt-6 inline-flex h-11 items-center justify-center rounded-lg bg-[#214f40] px-6 text-sm font-semibold text-white transition hover:bg-[#193d32]"
          >
            Request a new reset link
          </Link>
        </>
      ) : (
        <>
          <h1 className="text-3xl font-semibold tracking-[-1.2px] text-[#1d2925]">
            Choose a new password
          </h1>
          <p className="mt-2 text-sm leading-6 text-[#78827d]">
            Use at least 6 characters for your new password.
          </p>

          <form
            noValidate
            onSubmit={handleSubmit}
            className="mt-6 space-y-4"
          >
            <label className="block text-xs font-semibold text-[#46544c]">
              New password
              <input
                className={inputClassName}
                name="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={6}
                maxLength={72}
                placeholder="At least 6 characters"
              />
            </label>
            <label className="block text-xs font-semibold text-[#46544c]">
              Confirm new password
              <input
                className={inputClassName}
                name="confirm_password"
                type="password"
                autoComplete="new-password"
                required
                minLength={6}
                maxLength={72}
                placeholder="Re-enter your new password"
              />
            </label>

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
                {statusMessage}{" "}
                <Link
                  href="/"
                  className="font-semibold underline underline-offset-2"
                >
                  Continue
                </Link>
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="h-11 w-full rounded-lg bg-[#214f40] px-6 text-sm font-semibold text-white transition hover:bg-[#193d32] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#214f40]"
            >
              {isSubmitting ? "Updating password..." : "Update password"}
            </button>
          </form>
        </>
      )}
    </section>
  );
}
