import { CHARACTERS, characterUrl, getPreferredCharacter, setPreferredCharacter } from "@/lib/characters";
import { Suspense, useEffect, useMemo, useState, type ReactNode } from "react";
import { Canvas } from "@react-three/fiber";
import { ContactShadows, Environment, OrbitControls } from "@react-three/drei";
import { useNavigate } from "@tanstack/react-router";
import { PlayerAvatar3D, avatarUrlFor } from "@/components/game/PlayerAvatar3D";
import { createCharacter, getLocations, getMyPlayer } from "@/lib/game";
import { wardrobeMine } from "@/lib/wardrobe";
import type { Worn } from "@/lib/clothing";
import { initializeLagosHustle, type HustleBackground } from "@/lib/lagosHustle";
import { saveGuestProfile, type GuestLook } from "@/lib/guest";

const SKINS: [string, string, string][] = [["fair", "Fair", "#e4b99a"], ["light_brown", "Light brown", "#b77b55"], ["brown", "Brown", "#805239"], ["dark", "Dark", "#603a27"], ["deep", "Deep", "#452719"]];
const HAIRS: [string, string][] = [["short", "Short"], ["low_cut", "Low cut"], ["fade", "Fade"], ["afro", "Afro"], ["parted", "Parted"], ["buzzed", "Buzzed"], ["beard", "Beard"], ["bun", "Buns"], ["braids", "Braids"], ["locs", "Locs"], ["long", "Long"], ["ponytail", "Ponytail"]];
const HAIR_COLORS: [string, string][] = [["black", "#171513"], ["dark_brown", "#3b261d"], ["brown", "#68432d"], ["auburn", "#7a3a22"], ["red", "#8c332c"], ["burgundy", "#572332"], ["blonde", "#c69a45"], ["platinum", "#d9d3bf"], ["grey", "#8d8d90"], ["blue", "#2863a4"]];
const FACES: [string, string][] = [["oval", "Oval"], ["round", "Round"], ["narrow", "Narrow"], ["broad", "Broad"]];
const BUILDS: [string, string][] = [["slim", "Slim"], ["average", "Average"], ["strong", "Strong"]];
const MALE_OUTFITS = ["casual", "streetwear", "polo", "hoodie", "jersey", "native", "senator", "agbada", "kaftan", "smart", "sport", "party"];
const FEMALE_OUTFITS = ["casual", "streetwear", "gown", "bubu", "ankara", "two_piece", "native", "smart", "sport", "party"];
const TOPS = ["#f2f2f2", "#171717", "#c0392b", "#2863a4", "#27734a", "#d4ad36", "#74469b", "#d878a5", "#e67e22", "#1abc9c"];
const PANTS = ["#2b3445", "#171717", "#4a3b2a", "#6b7280", "#1f4e79", "#7f1d1d", "#f5f0e6", "#14532d"];
const SHOES = ["#1c1b1a", "#f2f2f2", "#8b1e1e", "#2b4a7a", "#c9a227", "#4a3b2a", "#2f6f4f", "#d878a5"];
const GENDERS = [["man", "Man"], ["woman", "Woman"], ["non_binary", "Non-binary"], ["prefer_not_to_say", "Prefer not to say"]] as const;
const TABS = ["Body", "Face", "Hair", "Clothes", "Shoes"] as const;
const BG_TITLE: Record<string, [string, string]> = {
  nepo_baby: ["Nepo Baby", "💎 Island comfort, connections and expensive expectations."],
  lapo_hustler: ["Lapo Hustler", "🔥 You start from the street and build your own name."],
  japa_returnee: ["Japa Returnee", "✈️ Back home with savings, skills and tech ambition."],
};
const NAMED_TOPS: Record<string, string> = { white: "#f2f2f2", black: "#171717", red: "#c0392b", blue: "#2863a4", green: "#27734a", yellow: "#d4ad36", purple: "#74469b", pink: "#d878a5" };
const pretty = (s: string) => s.replace(/_/g, " ").replace(/^./, c => c.toUpperCase());
const today = new Date().toISOString().slice(0, 10);

function Swatches({ value, options, onPick }: { value: string; options: string[]; onPick: (v: string) => void }) {
  return <div className="flex flex-wrap items-center gap-2">
    {options.map(c => <button key={c} type="button" aria-label={c} onClick={() => onPick(c)} style={{ background: c }} className={"h-9 w-9 rounded-full border-2 " + (value.toLowerCase() === c ? "border-amber-300 ring-2 ring-amber-300/40" : "border-white/20")} />)}
    <label className="relative grid h-9 w-9 cursor-pointer place-items-center overflow-hidden rounded-full border-2 border-dashed border-white/30 text-[10px] text-white/60">+<input type="color" value={value} onChange={e => onPick(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0" /></label>
  </div>;
}
function Chips({ value, options, onPick }: { value: string; options: readonly (readonly [string, string])[]; onPick: (v: string) => void }) {
  return <div className="flex flex-wrap gap-2">{options.map(([v, l]) => <button key={v} type="button" onClick={() => onPick(v)} className={"rounded-xl border px-3 py-2 text-xs font-bold " + (value === v ? "border-amber-300/70 bg-amber-300/15 text-amber-200" : "border-white/10 bg-white/[.04] text-white/60")}>{l}</button>)}</div>;
}
const Row = ({ label, children }: { label: string; children: ReactNode }) => <div><div className="mb-2 text-[10px] font-black uppercase tracking-widest text-white/40">{label}</div>{children}</div>;

/** `edit` = change the look of the existing character (same studio, same 3D preview) and go back to the lobby. */
export function CharacterStudio({ guest = false, edit = false }: { guest?: boolean; edit?: boolean }) {
  const navigate = useNavigate();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Body");
  const [username, setUsername] = useState(""); const [displayName, setDisplayName] = useState(""); const [locked, setLocked] = useState(false);
  const [model, setModel] = useState(getPreferredCharacter());
  const [dob, setDob] = useState(""); const [gender, setGender] = useState<string>("man");
  const [skin, setSkin] = useState("brown"); const [build, setBuild] = useState("average"); const [face, setFace] = useState("oval");
  const [hair, setHair] = useState("short"); const [hairColor, setHairColor] = useState("black");
  const [outfit, setOutfit] = useState("casual"); const [top, setTop] = useState("#2863a4"); const [pants, setPants] = useState("#2b3445"); const [shoes, setShoes] = useState("#1c1b1a");
  const [worn, setWorn] = useState<Worn | null>(null);
  const [busy, setBusy] = useState(false); const [error, setError] = useState(""); const [reveal, setReveal] = useState<string | null>(null);
  const outfits = gender === "woman" ? FEMALE_OUTFITS : MALE_OUTFITS;

  useEffect(() => {
    if (!edit) return;
    let alive = true;
    void getMyPlayer().then((p: any) => {
      if (!alive || !p) return;
      setUsername(String(p.username ?? "")); setDisplayName(String(p.display_name ?? "")); setLocked(true);
      setGender(["woman", "female"].includes(String(p.gender)) ? "woman" : "man");
      if (p.skin_tone) setSkin(p.skin_tone); if (p.hair_style) setHair(p.hair_style); if (p.hair_color) setHairColor(p.hair_color);
      if (p.outfit_style) setOutfit(p.outfit_style); if (p.face_style) setFace(p.face_style); if (p.build_style) setBuild(p.build_style);
      const sc = String(p.shirt_color || "").toLowerCase(); if (sc) setTop(sc.startsWith("#") ? sc : NAMED_TOPS[sc] ?? "#2863a4");
      if (p.pants_color) setPants(String(p.pants_color)); if (p.shoe_color) setShoes(String(p.shoe_color));
    }).catch(() => undefined);
    void wardrobeMine().then(w => { if (alive) setWorn(w.worn ?? null); }).catch(() => undefined);
    return () => { alive = false; };
  }, [edit]);
  useEffect(() => {
    if (guest) { setUsername("guest_" + Math.random().toString(36).slice(2, 7)); return; }
    void (async () => {
      const { supabase } = await import("@/integrations/supabase/client");
      const { data: { user } } = await supabase.auth.getUser();
      const m = user?.user_metadata as { username?: string; display_name?: string } | undefined;
      if (m?.username) setUsername(String(m.username)); if (m?.display_name) setDisplayName(String(m.display_name));
      setLocked(Boolean(m?.username && m?.display_name));
    })();
  }, [guest]);
  useEffect(() => { if (!outfits.includes(outfit)) setOutfit("casual"); }, [outfits, outfit]);

  const style = useMemo(() => ({ skin, hair, hairColor, shirt: top, outfit, face, build }), [skin, hair, hairColor, top, outfit, face, build]);
  const clothes = useMemo(() => ({ top, bottom: pants, shoes }), [top, pants, shoes]);

  async function finish() {
    setError("");
    if (edit) {
      setBusy(true);
      try {
        const { supabase } = await import("@/integrations/supabase/client"); const db = supabase as any;
        const { error: le } = await db.rpc("update_character_look", { _skin: skin, _hair_style: hair, _hair_color: hairColor, _shirt_color: top, _outfit_style: outfit, _pants_color: pants, _shoe_color: shoes, _face: face, _build: build });
        if (le) throw le;
        await navigate({ to: "/lobby", replace: true });
      } catch (e) { setError(e instanceof Error ? e.message : (e as { message?: string })?.message ?? "Could not save your look."); }
      finally { setBusy(false); }
      return;
    }
    const uname = username.trim().toLowerCase(), name = displayName.trim();
    if (!/^[a-z0-9_]{3,20}$/.test(uname)) return setError("Username must be 3–20 letters, numbers or underscores.");
    if (name.length < 2 || name.length > 30) return setError("Display name must be 2–30 characters.");
    if (!guest && (!dob || dob > today)) return setError("Choose a valid date of birth.");
    setBusy(true);
    try {
      if (guest) {
        let loc: string | null = null;
        try { const rows = await getLocations(); loc = rows[0]?.id ?? null; } catch { /* offline locations */ }
        const look: GuestLook = { gender, skin_tone: skin, hair_style: hair, hair_color: hairColor, shirt_color: top, outfit_style: outfit, pants_color: pants, shoe_color: shoes, face_style: face, build_style: build };
        saveGuestProfile({ ...look, id: "guest-" + Math.random().toString(36).slice(2, 10), username: uname, display_name: name, location_id: loc, created_at: new Date().toISOString() });
        setReveal("guest"); window.setTimeout(() => { window.location.assign("/game"); }, 1400); return;
      }
      const { supabase } = await import("@/integrations/supabase/client"); const db = supabase as any;
      try { await createCharacter({ username: uname, displayName: name, gender, dateOfBirth: dob, avatar: "avatar-coral" }); }
      catch (e) { if (!String(e instanceof Error ? e.message : e).toLowerCase().includes("character already exists")) throw e; }
      const { error: le } = await db.rpc("update_character_look", { _skin: skin, _hair_style: hair, _hair_color: hairColor, _shirt_color: top, _outfit_style: outfit, _pants_color: pants, _shoe_color: shoes, _face: face, _build: build });
      if (le) throw le;
      const { data: bg } = await db.rpc("lagos_random_background");
      const background = (["nepo_baby", "lapo_hustler", "japa_returnee"].includes(String(bg)) ? String(bg) : "lapo_hustler") as HustleBackground;
      await initializeLagosHustle(background);
      setReveal(background);
      window.setTimeout(() => { void navigate({ to: "/lobby", replace: true }); }, 2600);
    } catch (e) {
      const m = e instanceof Error ? e.message : (e as { message?: string })?.message ?? "Unable to create character.";
      setError(m.toLowerCase().includes("username") ? "That username is unavailable. Choose another one." : m.toLowerCase().includes("display_name") ? "That in-game name is already taken." : m);
    } finally { setBusy(false); }
  }

  if (reveal) {
    const [title, line] = reveal === "guest" ? ["Welcome, guest", "Your progress stays on this device only."] : (BG_TITLE[reveal] ?? ["Your life", ""]);
    return <main className="grid min-h-screen place-items-center bg-[#050806] px-6 text-center text-white"><div><p className="text-xs font-black uppercase tracking-[.3em] text-emerald-300">{reveal === "guest" ? "Guest" : "The city has chosen your life"}</p><h1 className="mt-4 text-5xl font-black">{title}</h1><p className="mt-3 text-white/60">{line}</p></div></main>;
  }

  return <main className="fixed inset-0 flex flex-col bg-[#050806] text-white lg:flex-row">
    <section className="relative h-[46vh] shrink-0 lg:h-full lg:flex-1">
      <Canvas shadows dpr={[1, 1.75]} camera={{ position: [0, 1.25, 3.4], fov: 38 }}>
        <color attach="background" args={["#0b1210"]} />
        <ambientLight intensity={.7} /><directionalLight position={[3, 5, 4]} intensity={1.8} castShadow />
        <Suspense fallback={null}>
          <Environment preset="city" />
          <group position={[0, 0, 0]}>
            <PlayerAvatar3D url={characterUrl(model, gender === "woman" ? "female" : "male")} gender={gender === "woman" ? "female" : "male"} name="" animation="idle" scale={1.15} style={style} clothes={clothes} worn={edit ? worn : null} />
          </group>
        </Suspense>
        <ContactShadows position={[0, 0, 0]} opacity={.55} scale={6} blur={2.4} />
        <OrbitControls target={[0, 1, 0]} enablePan={false} enableZoom minDistance={2} maxDistance={5} minPolarAngle={Math.PI / 3.2} maxPolarAngle={Math.PI / 2} />
      </Canvas>
      <div className="pointer-events-none absolute left-4 top-4 text-[10px] font-black uppercase tracking-[.3em] text-emerald-300">{edit ? "Customize character" : guest ? "Guest creation" : "Character creation"}</div>
      {edit && <button type="button" onClick={() => void navigate({ to: "/lobby" })} className="absolute right-4 top-3 rounded-full border border-white/20 bg-black/50 px-4 py-2 text-xs font-black text-white backdrop-blur">← Lobby</button>}
      <div className="pointer-events-none absolute bottom-3 left-0 right-0 text-center text-[10px] text-white/40">Drag to rotate</div>
    </section>
    <section className="flex min-h-0 flex-1 flex-col border-t border-white/10 bg-[#0b0f0d] lg:max-w-md lg:flex-none lg:basis-[28rem] lg:border-l lg:border-t-0">
      <div className="flex gap-1 overflow-x-auto border-b border-white/10 px-2 py-2">{TABS.map(t => <button key={t} type="button" onClick={() => setTab(t)} className={"shrink-0 rounded-full px-4 py-2 text-xs font-black " + (tab === t ? "bg-amber-300 text-black" : "bg-white/[.06] text-white/60")}>{t}</button>)}</div>
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4">
        {tab === "Body" && <>
          <Row label="Character model"><select value={model} onChange={e => { setModel(e.target.value); setPreferredCharacter(e.target.value); }} className="w-full rounded-xl border border-white/10 bg-white/[.05] px-3 py-3 text-sm outline-none">{(["Standard", "Modern", "Services", "Medieval"] as const).map(g => <optgroup key={g} label={g}>{CHARACTERS.filter(c => c.group === g).map(c => <option key={c.id} value={c.id} className="text-black">{c.label}</option>)}</optgroup>)}</select></Row>
          {!locked && <Row label="Display name"><input value={displayName} onChange={e => setDisplayName(e.target.value)} maxLength={30} placeholder="e.g. John Smith" className="w-full rounded-xl border border-white/10 bg-white/[.05] px-3 py-3 text-sm outline-none" /></Row>}
          {!locked && !guest && <Row label="Username"><input value={username} onChange={e => setUsername(e.target.value)} maxLength={20} placeholder="@username" className="w-full rounded-xl border border-white/10 bg-white/[.05] px-3 py-3 text-sm outline-none" /></Row>}
          {!guest && !edit && <Row label="Date of birth"><input type="date" value={dob} max={today} onChange={e => setDob(e.target.value)} className="w-full rounded-xl border border-white/10 bg-white/[.05] px-3 py-3 text-sm outline-none" /></Row>}
          {!edit && <Row label="Gender"><Chips value={gender} options={GENDERS} onPick={setGender} /></Row>}
          <Row label="Skin colour"><div className="flex gap-2">{SKINS.map(([v, l, c]) => <button key={v} type="button" aria-label={l} onClick={() => setSkin(v)} style={{ background: c }} className={"h-10 w-10 rounded-full border-2 " + (skin === v ? "border-amber-300 ring-2 ring-amber-300/40" : "border-white/20")} />)}</div></Row>
          <Row label="Build"><Chips value={build} options={BUILDS} onPick={setBuild} /></Row>
        </>}
        {tab === "Face" && <Row label="Face shape"><Chips value={face} options={FACES} onPick={setFace} /></Row>}
        {tab === "Hair" && <>
          <Row label="Hair style"><Chips value={hair} options={HAIRS} onPick={setHair} /></Row>
          <Row label="Hair colour"><div className="flex flex-wrap gap-2">{HAIR_COLORS.map(([v, c]) => <button key={v} type="button" aria-label={v} onClick={() => setHairColor(v)} style={{ background: c }} className={"h-9 w-9 rounded-full border-2 " + (hairColor === v ? "border-amber-300 ring-2 ring-amber-300/40" : "border-white/20")} />)}</div></Row>
        </>}
        {tab === "Clothes" && <>
          <Row label="Outfit style"><Chips value={outfit} options={outfits.map(o => [o, pretty(o)] as const)} onPick={setOutfit} /></Row>
          <Row label="Top colour"><Swatches value={top} options={TOPS} onPick={setTop} /></Row>
          <Row label="Trousers colour"><Swatches value={pants} options={PANTS} onPick={setPants} /></Row>
        </>}
        {tab === "Shoes" && <Row label="Shoe colour"><Swatches value={shoes} options={SHOES} onPick={setShoes} /></Row>}
        {!edit && <div className="rounded-2xl border border-amber-300/15 bg-amber-300/[.05] p-3 text-xs text-white/60">🎲 Your starting life (Nepo Baby, Lapo Hustler or Japa Returnee) is chosen for you by the city when you finish.{guest && " As a guest, everything stays on this device only."}</div>}
      </div>
      <div className="border-t border-white/10 p-3">
        {error && <div className="mb-2 rounded-xl border border-red-400/30 bg-red-400/10 p-2 text-xs text-red-200">{error}</div>}
        <button type="button" disabled={busy} onClick={() => void finish()} className="w-full rounded-2xl bg-amber-300 py-4 font-black text-black disabled:opacity-50">{busy ? (edit ? "Saving…" : "Creating…") : edit ? "Save look" : guest ? "Play as guest" : "Enter Oasis City"}</button>
      </div>
    </section>
  </main>;
}
