"use client";

import React, { useState } from "react";
import { Lock, LogIn, Mail, X } from "lucide-react";
import { useLumenStore } from "@/lib/store";

interface Props {
  open: boolean;
  onClose: () => void;
  onSuccess?: (msg: string) => void;
}

export function SupabaseAuthModal({ open, onClose, onSuccess }: Props) {
  const { signInSupabase, sendMagicLinkSupabase } = useLumenStore();
  const [mode, setMode] = useState<"password" | "magic">("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [magicSent, setMagicSent] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);

    if (mode === "password") {
      const res = await signInSupabase(email, password);
      setBusy(false);
      if (res.ok) {
        setPassword("");
        onSuccess?.("Signed in — syncing with Supabase");
        onClose();
      } else {
        setError(res.error ?? "Sign-in failed.");
      }
    } else {
      const res = await sendMagicLinkSupabase(email);
      setBusy(false);
      if (res.ok) {
        setMagicSent(true);
      } else {
        setError(res.error ?? "Could not send sign-in link.");
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Supabase Cloud Sign In"
    >
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-100 text-teal-700 dark:bg-teal-500/20 dark:text-teal-300">
              <Lock className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Cloud Sync Sign In
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Private Supabase sync across phones
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1 text-xs dark:bg-slate-950">
          <button
            type="button"
            onClick={() => {
              setMode("password");
              setError(null);
              setMagicSent(false);
            }}
            className={`rounded-lg py-1.5 font-semibold transition ${
              mode === "password"
                ? "bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white"
                : "text-slate-500 dark:text-slate-400"
            }`}
          >
            Password
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("magic");
              setError(null);
              setMagicSent(false);
            }}
            className={`rounded-lg py-1.5 font-semibold transition ${
              mode === "magic"
                ? "bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white"
                : "text-slate-500 dark:text-slate-400"
            }`}
          >
            Magic Link
          </button>
        </div>

        {magicSent ? (
          <div className="mt-4 space-y-3 rounded-xl border border-emerald-300 bg-emerald-50 p-3.5 text-xs text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-950/30 dark:text-emerald-200">
            <div className="font-semibold">Check your email</div>
            <p>
              We sent a sign-in link to <strong>{email}</strong>. Tap the link on this device to
              finish signing in.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-lg bg-emerald-600 py-2 font-semibold text-white dark:bg-emerald-500 dark:text-slate-950"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-3 text-xs">
            <label className="block text-slate-600 dark:text-slate-400">
              Authorized Email
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="mom@example.com"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </label>

            {mode === "password" && (
              <label className="block text-slate-600 dark:text-slate-400">
                Password
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </label>
            )}

            {error && (
              <p className="rounded-lg bg-rose-50 px-2.5 py-1.5 text-[11px] font-medium text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-teal-600 py-2.5 text-sm font-semibold text-white disabled:opacity-50 dark:bg-teal-400 dark:text-slate-950"
            >
              {mode === "password" ? (
                <>
                  <LogIn className="h-4 w-4" /> {busy ? "Signing in..." : "Sign In"}
                </>
              ) : (
                <>
                  <Mail className="h-4 w-4" /> {busy ? "Sending..." : "Send Magic Link"}
                </>
              )}
            </button>

            <p className="text-center text-[11px] text-slate-500 dark:text-slate-400">
              Without signing in, logs stay private in Local Device Mode.
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
