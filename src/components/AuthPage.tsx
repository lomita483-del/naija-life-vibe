import { FormEvent, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, Sparkles, UserRound } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { clearGuest } from "@/lib/guest";

type Mode = "login" | "register" | "forgot";

function PasswordField({
  label, value, onChange, show, setShow, confirm = false,
}: {
  label: string; value: string; onChange: (v: string) => void; show: boolean; setShow: (v: boolean) => void; confirm?: boolean;
}) {
  return <label className="block">
    <span className="mb-2 block text-xs font-semibold uppercase tracking-widest text-white/45">{label}</span>
    <div className="flex items-center rounded-2xl border border-white/10 bg-white/[.04] px-4 focus-within:border-amber-300/50">
      <LockKeyhole size={17} className="text-white/35"/>
      <input
        value={value}
        onChange={e=>onChange(e.target.value)}
        type={show ? "text" : "password"}
        minLength={8}
        required
        autoComplete={confirm ? "new-password" : "new-password"}
        placeholder={confirm ? "Re-enter your password" : "At least 8 characters"}
        className="w-full bg-transparent px-3 py-4 outline-none placeholder:text-white/20"
      />
      <button type="button" onClick={()=>setShow(!show)} aria-label={show ? "Hide password" : "Show password"} className="p-1 text-white/35 hover:text-white">
        {show ? <EyeOff size={18}/> : <Eye size={18}/>}
      </button>
    </div>
  </label>;
}

export function AuthPage({ mode }: { mode: Mode }) {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setMessage(""); clearGuest();
    try {
      if (mode === "forgot") {
        const cleanUsername = username.trim().replace(/^@/,"").toLowerCase();
        if (!/^[a-z0-9_]{3,20}$/.test(cleanUsername)) throw new Error("Enter the username you registered with.");
        if (!email.trim()) throw new Error("Enter the recovery email you added to this username.");
        const { data: matches, error: resolveError } = await (supabase as any).rpc("verify_recovery_email", { _username: cleanUsername, _recovery_email: email.trim().toLowerCase() });
        if (resolveError) throw resolveError;
        if (!matches) throw new Error("Username and recovery email do not match.");
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: window.location.origin + "/reset-password" });
        if (error) throw error;
        setMessage("Password reset instructions have been sent to your recovery email.");
        return;
      }

      const cleanUsername = username.trim().replace(/^@/,"").toLowerCase();
      if (!/^[a-z0-9_]{3,20}$/.test(cleanUsername)) throw new Error("Username must be 3–20 letters, numbers or underscores.");
      if (mode === "register") {
        const name = displayName.trim();
        if (name.length < 2 || name.length > 30) throw new Error("Preferred displayed name must be 2–30 characters.");
        if (password.length < 8) throw new Error("Password must be at least 8 characters.");
        if (password !== confirmPassword) throw new Error("Passwords do not match.");

        const suppliedEmail = email.trim().toLowerCase();
        if (suppliedEmail) {
          const domain = suppliedEmail.split("@")[1] ?? "";
          const reservedDomains = new Set(["example.com","example.org","example.net","localhost","test","invalid"]);
          if (reservedDomains.has(domain) || domain.endsWith(".example")) throw new Error("Use a real recovery email address or leave it blank.");
        }

        const { data: available, error: availabilityError } = await (supabase as any).rpc("username_available", { _username: cleanUsername });
        if (availabilityError) throw availabilityError;
        if (available === false) throw new Error("That username is already taken. Choose another one.");

        // Supabase Auth's password provider currently authenticates with an email/phone
        // identity. The player never enters this implementation email when no recovery
        // email is supplied; the username is the only game-facing login identifier.
        const authEmail = suppliedEmail || `${cleanUsername}@accounts.oasiscitylife.com`;
        const { data, error } = await supabase.auth.signUp({
          email: authEmail,
          password,
          options: {
            data: {
              username: cleanUsername,
              display_name: name,
              recovery_email: suppliedEmail || null,
            },
          },
        });
        if (error) throw error;

        if (!data.session) {
          if (suppliedEmail) {
            setMessage("Account created. Confirm the recovery email, then sign in with your username and password.");
          } else {
            setMessage("Account created, but Supabase email confirmation is enabled. Disable Confirm Email in Supabase Authentication settings so username-only accounts can enter immediately.");
          }
          return;
        }

        await navigate({ to: "/create-character", replace: true });
        return;
      }

      if (password.length < 8) throw new Error("Password must be at least 8 characters.");
      const { data: resolved, error: resolveError } = await (supabase as any).rpc("resolve_login_email", { _username: cleanUsername });
      if (resolveError) throw new Error("Username login is not configured yet. Apply the username-first Supabase migration.");
      if (!resolved) throw new Error("Username or password is incorrect.");

      const { error } = await supabase.auth.signInWithPassword({ email: String(resolved), password });
      if (error) throw error;

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Unable to establish your session.");
      const { data: player } = await (supabase as any).from("players").select("id").eq("user_id", user.id).maybeSingle();
      await navigate({ to: player ? "/game" : "/create-character", replace: true });
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Something went wrong.");
    } finally { setBusy(false); }
  }

  const title = mode === "login" ? "Welcome back" : mode === "register" ? "Enter MICHAEL CITY" : "Recover your account";
  const subtitle = mode === "login"
    ? "Sign in with your username and password."
    : mode === "register"
      ? "Create your account. A recovery email is completely optional."
      : "Enter your username and the recovery email you added during registration.";

  return <main className="min-h-screen bg-[#070807] text-white">
    <div className="mx-auto grid min-h-screen max-w-6xl lg:grid-cols-2">
      <section className="relative hidden overflow-hidden border-r border-white/10 lg:block">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_25%,rgba(214,174,75,.24),transparent_32%),radial-gradient(circle_at_70%_80%,rgba(20,120,80,.18),transparent_30%)]"/>
        <div className="relative flex h-full flex-col justify-between p-12">
          <div className="text-sm font-semibold uppercase tracking-[0.35em] text-amber-300">MICHAEL CITY</div>
          <div><p className="mb-4 text-xs uppercase tracking-[0.28em] text-white/45">Michael City RP</p><h1 className="max-w-lg text-6xl font-black leading-[.95] tracking-tight">Your city.<br/>Your choices.<br/><span className="text-amber-300">Your life.</span></h1><p className="mt-7 max-w-md text-base leading-7 text-white/60">A persistent Nigerian urban life simulation set in a fictional city built for players.</p></div>
          <div className="text-xs text-white/35">Foundation release • MICHAEL CITY</div>
        </div>
      </section>

      <section className="flex items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden"><div className="grid h-11 w-11 place-items-center rounded-2xl border border-amber-300/30 bg-amber-300/10 text-amber-300"><Sparkles size={20}/></div><div><div className="text-sm font-bold tracking-[0.25em]">MICHAEL CITY</div><div className="text-xs text-white/40">Michael City RP</div></div></div>
          <h2 className="text-3xl font-bold">{title}</h2>
          <p className="mt-2 text-sm text-white/50">{subtitle}</p>

          <form onSubmit={submit} className="mt-8 space-y-4">
            <label className="block">
              <span className="mb-2 block text-xs font-semibold uppercase tracking-widest text-white/45">{mode === "forgot" ? "Username" : "Username"}</span>
              <div className="flex items-center rounded-2xl border border-white/10 bg-white/[.04] px-4 focus-within:border-amber-300/50">
                <UserRound size={17} className="text-white/35"/>
                <input value={username} onChange={e=>setUsername(e.target.value)} required autoComplete="username" maxLength={20} placeholder="@user_name" className="w-full bg-transparent px-3 py-4 outline-none placeholder:text-white/20"/>
              </div>
              {mode !== "forgot" && <p className="mt-1.5 text-[11px] text-white/30">Your @username is your login ID and must be unique.</p>}
            </label>

            {mode === "forgot" && <label className="block">
              <span className="mb-2 block text-xs font-semibold uppercase tracking-widest text-white/45">Recovery email</span>
              <div className="flex items-center rounded-2xl border border-white/10 bg-white/[.04] px-4 focus-within:border-amber-300/50"><Mail size={17} className="text-white/35"/><input value={email} onChange={e=>setEmail(e.target.value)} type="email" required autoComplete="email" placeholder="The email you added for recovery" className="w-full bg-transparent px-3 py-4 outline-none placeholder:text-white/20"/></div>
            </label>}
            {mode === "register" && <>
              <label className="block">
                <span className="mb-2 block text-xs font-semibold uppercase tracking-widest text-white/45">Preferred displayed name</span>
                <input value={displayName} onChange={e=>setDisplayName(e.target.value)} required maxLength={30} placeholder="John Smith" className="w-full rounded-2xl border border-white/10 bg-white/[.04] px-4 py-4 outline-none focus:border-amber-300/50 placeholder:text-white/20"/>
              </label>
              <label className="block">
                <span className="mb-2 block text-xs font-semibold uppercase tracking-widest text-white/45">Recovery email <span className="normal-case tracking-normal text-white/25">(optional)</span></span>
                <div className="flex items-center rounded-2xl border border-white/10 bg-white/[.04] px-4 focus-within:border-amber-300/50"><Mail size={17} className="text-white/35"/><input value={email} onChange={e=>setEmail(e.target.value)} type="email" autoComplete="email" placeholder="Only if you want password recovery" className="w-full bg-transparent px-3 py-4 outline-none placeholder:text-white/20"/></div>
              </label>
            </>}

            {mode !== "forgot" && <PasswordField label="Password" value={password} onChange={setPassword} show={showPassword} setShow={setShowPassword}/>}
            {mode === "register" && <PasswordField label="Confirm password" value={confirmPassword} onChange={setConfirmPassword} show={showConfirm} setShow={setShowConfirm} confirm/>}

            {message && <div className="rounded-2xl border border-amber-300/20 bg-amber-300/5 p-3 text-sm text-amber-100">{message}</div>}
            <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-300 px-5 py-4 font-bold text-black transition hover:bg-amber-200 disabled:opacity-50">{busy ? "Please wait..." : mode === "login" ? "Sign in" : mode === "register" ? "Create account" : "Send recovery link"}<ArrowRight size={18}/></button>
          </form>

          <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-white/45">
            {mode !== "login" && <Link to="/login" className="hover:text-white">Sign in</Link>}
            {mode !== "register" && <Link to="/register" className="hover:text-white">Create account</Link>}
            {mode === "login" && <Link to="/create-character" search={{ guest: 1 } as any} className="font-bold text-amber-300 hover:text-amber-200">Play as guest</Link>}
            {mode !== "forgot" && <Link to="/forgot-password" className="hover:text-white">Forgot password?</Link>}
          </div>
        </div>
      </section>
    </div>
  </main>;
}
