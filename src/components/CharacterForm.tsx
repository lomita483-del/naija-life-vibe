import { FormEvent, useMemo, useState, useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ChevronRight, UserRound } from "lucide-react";
import { createCharacter } from "@/lib/game";

const avatars = [
  ["avatar-coral", "Coral", "CO"],
  ["avatar-emerald", "Emerald", "EM"],
  ["avatar-cobalt", "Cobalt", "CB"],
  ["avatar-gold", "Gold", "GO"],
  ["avatar-violet", "Violet", "VI"],
  ["avatar-sunset", "Sunset", "SU"],
] as const;
const genders = [
  ["man", "Man"],
  ["woman", "Woman"],
  ["non_binary", "Non-binary"],
  ["prefer_not_to_say", "Prefer not to say"],
] as const;

export function CharacterForm() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [gender, setGender] = useState<(typeof genders)[number][0]>("man");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [avatar, setAvatar] = useState<(typeof avatars)[number][0]>("avatar-coral");
  const [accountLocked, setAccountLocked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);

  useEffect(() => {
    void (async () => {
      const { supabase } = await import("@/integrations/supabase/client");
      const { data: { user } } = await supabase.auth.getUser();
      const meta = user?.user_metadata as { username?: string; display_name?: string } | undefined;
      if (meta?.username) setUsername(String(meta.username));
      if (meta?.display_name) setDisplayName(String(meta.display_name));
      setAccountLocked(Boolean(meta?.username && meta?.display_name));
    })();
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    const normalizedUsername = username.trim().toLowerCase();
    const name = displayName.trim();
    if (!/^[a-z0-9_]{3,20}$/.test(normalizedUsername)) { setError("Username must be 3–20 letters, numbers or underscores."); return; }
    if (name.length < 2 || name.length > 30) { setError("Display name must be 2–30 characters."); return; }
    if (!dateOfBirth || dateOfBirth > today) { setError("Choose a valid date of birth."); return; }
    setBusy(true);
    try {
      await createCharacter({ username: normalizedUsername, displayName: name, gender, dateOfBirth, avatar });
      await navigate({ to: "/game", replace: true });
    } catch (e) {
      const message = e instanceof Error ? e.message : "Unable to create character.";
      setError(message.toLowerCase().includes("username") ? "That username is unavailable. Choose another one." : message.toLowerCase().includes("display_name") ? "That in-game name is already taken. Choose another display name." : message);
    } finally { setBusy(false); }
  }

  return (
    <main className="min-h-screen bg-[#070807] px-5 py-10 text-white">
      <div className="mx-auto max-w-3xl">
        <div className="mb-10">
          <p className="text-xs font-semibold uppercase tracking-[.3em] text-amber-300">OASIS CITY • Character creation</p>
          <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">Meet your new life.</h1>
          <p className="mt-3 max-w-2xl text-white/50">Choose how the city will know you. Your character receives ₦1,000,000, then the city randomly assigns your Nigerian background, lifestyle origin and starter circumstances.</p>
        </div>
        <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[1.1fr_.9fr]">
          <div className="rounded-3xl border border-white/10 bg-white/[.035] p-6">
            <div className="mb-6 flex items-center gap-3"><div className="grid h-11 w-11 place-items-center rounded-2xl bg-amber-300/10 text-amber-300"><UserRound size={20} /></div><div><h2 className="font-bold">Identity</h2><p className="text-xs text-white/40">These details define your player profile.</p></div></div>
            <div className="space-y-5">
              <label className="block"><span className="mb-2 block text-xs uppercase tracking-widest text-white/45">Username</span><input className="w-full rounded-2xl border border-white/10 bg-white/[.04] px-4 py-4 outline-none focus:border-amber-300/50 disabled:opacity-50" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="e.g. viva_player" maxLength={20} autoComplete="username" disabled={accountLocked} /></label>
              <label className="block"><span className="mb-2 block text-xs uppercase tracking-widest text-white/45">Display name</span><input className="w-full rounded-2xl border border-white/10 bg-white/[.04] px-4 py-4 outline-none focus:border-amber-300/50 disabled:opacity-50" value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="What others will see" maxLength={30} disabled={accountLocked} /></label>
              <div><span className="mb-2 block text-xs uppercase tracking-widest text-white/45">Gender</span><div className="grid grid-cols-2 gap-3">{genders.map(([value,label]) => <button type="button" key={value} onClick={() => setGender(value)} className={"rounded-2xl border p-3 text-sm font-semibold " + (gender === value ? "border-amber-300/60 bg-amber-300/10 text-amber-200" : "border-white/10 bg-white/[.03] text-white/60")}>{label}</button>)}</div></div>
              <label className="block"><span className="mb-2 block text-xs uppercase tracking-widest text-white/45">Date of birth</span><input className="w-full rounded-2xl border border-white/10 bg-white/[.04] px-4 py-4 outline-none focus:border-amber-300/50" type="date" value={dateOfBirth} max={today} onChange={(e) => setDateOfBirth(e.target.value)} /></label>
            </div>
          </div>
          <div className="space-y-6">
            <div className="rounded-3xl border border-white/10 bg-white/[.035] p-6"><span className="mb-3 block text-xs uppercase tracking-widest text-white/45">Avatar</span><div className="grid grid-cols-3 gap-3">{avatars.map(([value,label,initials]) => <button type="button" key={value} onClick={() => setAvatar(value)} className={"rounded-2xl border p-2 " + (avatar === value ? "border-amber-300/60 bg-amber-300/10" : "border-white/10 bg-white/[.03]")}><span className="mx-auto grid aspect-square max-w-20 place-items-center rounded-xl bg-amber-300/10 text-xs font-black text-amber-100">{initials}</span><span className="mt-2 block text-[10px] font-semibold text-white/50">{label}</span></button>)}</div></div>
            <div className="rounded-3xl border border-amber-300/15 bg-amber-300/[.04] p-6"><p className="text-xs font-semibold uppercase tracking-widest text-amber-300">Starter package</p><div className="mt-4 text-3xl font-black">₦1,000,000</div><div className="mt-3 grid grid-cols-3 gap-2 text-xs text-white/50"><span>Health 100</span><span>Energy 100</span><span>Hunger 100</span></div></div>
            {error && <div className="rounded-2xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-200">{error}</div>}
            <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-300 px-5 py-4 font-bold text-black disabled:opacity-50">{busy ? "Creating your life..." : "Enter OASIS CITY"}<ChevronRight size={18} /></button>
          </div>
        </form>
      </div>
    </main>
  );
}