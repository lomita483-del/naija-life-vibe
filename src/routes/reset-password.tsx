
import { FormEvent, useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({ component: ResetPassword });

function ResetPassword() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (active) setReady(Boolean(data.session));
    });
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === "PASSWORD_RECOVERY" || session) setReady(true);
    });
    return () => { active = false; data.subscription.unsubscribe(); };
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setMessage("");
    if (password.length < 6) { setMessage("Your new password must be at least 6 characters."); return; }
    if (password !== confirm) { setMessage("The passwords do not match."); return; }
    setBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setMessage("Password updated successfully. Redirecting to sign in...");
      await supabase.auth.signOut();
      window.setTimeout(() => void navigate({ to: "/login", replace: true }), 900);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to update password.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-[#070807] px-5 text-white">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-white/[.035] p-7">
        <p className="text-xs font-semibold uppercase tracking-[.3em] text-amber-300">VIVA CITY</p>
        <h1 className="mt-3 text-3xl font-black">Choose a new password</h1>
        {!ready ? (
          <div className="mt-6 space-y-3 text-sm text-white/50">
            <p>Open the password reset link from your email to continue.</p>
            <Link to="/forgot-password" className="block font-semibold text-amber-300">Request another link</Link>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-7 space-y-4">
            <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="New password" className="w-full rounded-2xl border border-white/10 bg-white/[.04] px-4 py-4 outline-none focus:border-amber-300/50" />
            <input type="password" required minLength={6} value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Confirm new password" className="w-full rounded-2xl border border-white/10 bg-white/[.04] px-4 py-4 outline-none focus:border-amber-300/50" />
            {message && <div className="rounded-2xl border border-amber-300/20 bg-amber-300/5 p-3 text-sm text-amber-100">{message}</div>}
            <button disabled={busy} className="w-full rounded-2xl bg-amber-300 px-5 py-4 font-bold text-black disabled:opacity-50">{busy ? "Updating..." : "Update password"}</button>
          </form>
        )}
      </div>
    </main>
  );
}
