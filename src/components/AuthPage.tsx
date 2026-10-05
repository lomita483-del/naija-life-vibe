import { FormEvent, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  LockKeyhole,
  Mail,
  Sparkles,
} from "lucide-react";

import { supabase } from "@/integrations/supabase/client";

type Mode = "login" | "register" | "forgot";

export function AuthPage({ mode }: { mode: Mode }) {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();

    setBusy(true);
    setMessage("");

    try {
      if (mode === "forgot") {
        const { error } =
          await supabase.auth.resetPasswordForEmail(email, {
            redirectTo:
              window.location.origin + "/reset-password",
          });

        if (error) throw error;

        setMessage(
          "Password reset instructions have been sent if the email exists."
        );

        return;
      }

      if (mode === "register") {
        const { data, error } =
          await supabase.auth.signUp({
            email,
            password,
          });

        if (error) throw error;

        if (!data.session) {
          setMessage(
            "Account created. Check your email to confirm it, then sign in."
          );

          return;
        }

        await navigate({
          to: "/create-character",
        });

        return;
      }

      const { error } =
        await supabase.auth.signInWithPassword({
          email,
          password,
        });

      if (error) throw error;

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        await navigate({ to: "/login" });
        return;
      }

      const { data: player } = await supabase
        .from("players")
        .select("id")
        .eq("user_id", user.id)
        .maybeSingle();

      await navigate({
        to: player ? "/game" : "/create-character",
      });
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong."
      );
    } finally {
      setBusy(false);
    }
  }

  const title =
    mode === "login"
      ? "Welcome back"
      : mode === "register"
        ? "Enter VIVA CITY"
        : "Reset your password";

  const subtitle =
    mode === "login"
      ? "Your city is waiting."
      : mode === "register"
        ? "Create your account and build your life."
        : "We'll send you a secure reset link.";

  return (
    <main className="min-h-screen bg-[#070807] text-white">
      <div className="mx-auto grid min-h-screen max-w-6xl lg:grid-cols-2">

        <section className="relative hidden overflow-hidden border-r border-white/10 lg:block">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_25%,rgba(214,174,75,.24),transparent_32%),radial-gradient(circle_at_70%_80%,rgba(20,120,80,.18),transparent_30%)]" />

          <div className="relative flex h-full flex-col justify-between p-12">
            <div className="text-sm font-semibold uppercase tracking-[0.35em] text-amber-300">
              VIVA CITY
            </div>

            <div>
              <p className="mb-4 text-xs uppercase tracking-[0.28em] text-white/45">
                Oasis City Life
              </p>

              <h1 className="max-w-lg text-6xl font-black leading-[.95] tracking-tight">
                Your city.
                <br />
                Your choices.
                <br />
                <span className="text-amber-300">
                  Your life.
                </span>
              </h1>

              <p className="mt-7 max-w-md text-base leading-7 text-white/60">
                A persistent Nigerian urban life simulation set
                in a fictional city built for players.
              </p>
            </div>

            <div className="text-xs text-white/35">
              Foundation release • VIVA CITY
            </div>
          </div>
        </section>

        <section className="flex items-center justify-center px-5 py-10 sm:px-8">
          <div className="w-full max-w-md">

            <div className="mb-8 flex items-center gap-3 lg:hidden">
              <div className="grid h-11 w-11 place-items-center rounded-2xl border border-amber-300/30 bg-amber-300/10 text-amber-300">
                <Sparkles size={20} />
              </div>

              <div>
                <div className="text-sm font-bold tracking-[0.25em]">
                  VIVA CITY
                </div>

                <div className="text-xs text-white/40">
                  Oasis City Life
                </div>
              </div>
            </div>

            <h2 className="text-3xl font-bold">
              {title}
            </h2>

            <p className="mt-2 text-sm text-white/50">
              {subtitle}
            </p>

            <form
              onSubmit={submit}
              className="mt-8 space-y-4"
            >
              <label className="block">
                <span className="mb-2 block text-xs font-semibold uppercase tracking-widest text-white/45">
                  Email
                </span>

                <div className="flex items-center rounded-2xl border border-white/10 bg-white/[.04] px-4 focus-within:border-amber-300/50">
                  <Mail
                    size={17}
                    className="text-white/35"
                  />

                  <input
                    value={email}
                    onChange={(e) =>
                      setEmail(e.target.value)
                    }
                    type="email"
                    required
                    placeholder="you@example.com"
                    className="w-full bg-transparent px-3 py-4 outline-none placeholder:text-white/20"
                  />
                </div>
              </label>

              {mode !== "forgot" && (
                <label className="block">
                  <span className="mb-2 block text-xs font-semibold uppercase tracking-widest text-white/45">
                    Password
                  </span>

                  <div className="flex items-center rounded-2xl border border-white/10 bg-white/[.04] px-4 focus-within:border-amber-300/50">
                    <LockKeyhole
                      size={17}
                      className="text-white/35"
                    />

                    <input
                      value={password}
                      onChange={(e) =>
                        setPassword(e.target.value)
                      }
                      type="password"
                      minLength={6}
                      required
                      placeholder="At least 6 characters"
                      className="w-full bg-transparent px-3 py-4 outline-none placeholder:text-white/20"
                    />
                  </div>
                </label>
              )}

              {message && (
                <div className="rounded-2xl border border-amber-300/20 bg-amber-300/5 p-3 text-sm text-amber-100">
                  {message}
                </div>
              )}

              <button
                disabled={busy}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-300 px-5 py-4 font-bold text-black transition hover:bg-amber-200 disabled:opacity-50"
              >
                {busy
                  ? "Please wait..."
                  : mode === "login"
                    ? "Sign in"
                    : mode === "register"
                      ? "Create account"
                      : "Send reset link"}

                <ArrowRight size={18} />
              </button>
            </form>

            <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-white/45">
              {mode !== "login" && (
                <Link
                  to="/login"
                  className="hover:text-white"
                >
                  Sign in
                </Link>
              )}

              {mode !== "register" && (
                <Link
                  to="/register"
                  className="hover:text-white"
                >
                  Create account
                </Link>
              )}

              {mode !== "forgot" && (
                <Link
                  to="/forgot-password"
                  className="hover:text-white"
                >
                  Forgot password?
                </Link>
              )}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
