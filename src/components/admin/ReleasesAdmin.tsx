import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

/** Admin: publish the newest Android app (download link + what's new, optionally required) or web notes. Only app versions OLDER than the published one see the banner. */
type Row = { id: string; platform: string; version: string; url: string | null; whats_new: string; required: boolean; created_at: string };
const field = "mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-sm normal-case tracking-normal text-white";
const lab = "block text-[10px] font-semibold uppercase tracking-wider text-white/35";
export function ReleasesAdmin() {
  const [platform, setPlatform] = useState<"android" | "web">("android"), [version, setVersion] = useState(""), [url, setUrl] = useState(""), [notes, setNotes] = useState(""), [required, setRequired] = useState(false);
  const [rows, setRows] = useState<Row[]>([]), [busy, setBusy] = useState(false), [msg, setMsg] = useState("");
  const load = useCallback(async () => {
    const { data, error } = await supabase.rpc("app_release_history" as never);
    if (error) setMsg(error.message); else setRows((data as unknown as Row[]) ?? []);
  }, []);
  useEffect(() => { void load(); }, [load]);
  const upload = async (f: File | undefined) => {
    if (!f) return;
    if (!/\.apk$/i.test(f.name)) { setMsg("That file is not an APK (" + f.name + "). Pick the OasisCity-….apk file you downloaded from GitHub."); return; }
    if (!/^[0-9]+\.[0-9]+\.[0-9]+$/.test(version)) { setMsg("Type the version first (for example 1.0.1), then pick the APK."); return; }
    setBusy(true); setMsg("Uploading… keep this page open.");
    const path = `OasisCity-${version}-${Date.now()}.apk`;
    const { error } = await supabase.storage.from("app-releases").upload(path, f, { contentType: "application/vnd.android.package-archive", upsert: false });
    setBusy(false);
    if (error) { setMsg("Upload failed: " + error.message); return; }
    setUrl(supabase.storage.from("app-releases").getPublicUrl(path).data.publicUrl); setMsg("Uploaded. The download link is filled in below.");
  };
  const publish = async () => {
    if (platform === "android" && !/\.apk(\?.*)?$/i.test(url)) { setMsg("The download link must end in .apk (the app file itself), not a picture or a web page."); return; }
    setBusy(true); setMsg("");
    const { error } = await supabase.rpc("app_release_publish" as never, { _platform: platform, _version: version, _url: platform === "android" ? url : null, _whats_new: notes, _required: required } as never);
    setBusy(false);
    if (error) { setMsg(error.message); return; }
    setMsg(platform === "android" ? "Sent. Only apps older than " + version + " will see the banner." : "Web notes saved. They show in the web update banner."); setNotes(""); await load();
  };
  return <div className="space-y-5">
    <div className="rounded-2xl border border-white/10 bg-white/[.03] p-4">
      <div className="mb-1 font-bold">Send an update banner</div>
      <div className="mb-3 text-xs text-white/40">Android: players on an older installed app get a banner with your download link and what's new. Web: notes appear in the web "new version ready" banner (publish the site first).</div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={lab}>Platform<select value={platform} onChange={e => setPlatform(e.target.value as "android" | "web")} className={field}><option value="android">Android app</option><option value="web">Web version</option></select></label>
        <label className={lab}>Version<input value={version} onChange={e => setVersion(e.target.value.trim())} placeholder="1.0.1" className={field} /></label>
      </div>
      {platform === "android" && <div className="mt-3 space-y-2">
        <label className={lab}>Download link<input value={url} onChange={e => setUrl(e.target.value.trim())} placeholder="https://…" className={field} /></label>
        <label className={lab}>…or upload the APK here to host it<input type="file" accept=".apk,application/vnd.android.package-archive" disabled={busy} onChange={e => void upload(e.target.files?.[0])} className={field} /></label>
        <label className="flex items-center gap-2 text-xs text-white/70"><input type="checkbox" checked={required} onChange={e => setRequired(e.target.checked)} /> Required: block the game on older apps until they install this</label>
      </div>}
      <label className={lab + " mt-3"}>What's new<textarea value={notes} onChange={e => setNotes(e.target.value)} rows={5} maxLength={1500} placeholder={"- New hills\n- Messenger fixes"} className={field} /></label>
      <button type="button" disabled={busy || !version} onClick={() => void publish()} className="mt-3 rounded-xl bg-amber-300 px-4 py-2.5 text-xs font-black text-black disabled:opacity-40">{busy ? "Working…" : platform === "android" ? "Send to older app versions" : "Save web notes"}</button>
      {msg && <div className="mt-2 text-xs text-amber-200">{msg}</div>}
    </div>
    <div className="rounded-2xl border border-white/10 bg-white/[.03] p-4">
      <div className="mb-2 font-bold">Recent releases</div>
      {rows.length === 0 ? <div className="text-xs text-white/30">Nothing published yet.</div> : rows.map(r => <div key={r.id} className="border-t border-white/5 py-2 text-xs"><b>{r.platform === "android" ? "Android" : "Web"} {r.version}</b>{r.required ? " · required" : ""} <span className="text-white/30">{new Date(r.created_at).toLocaleString()}</span>{r.whats_new && <div className="whitespace-pre-line text-white/55">{r.whats_new}</div>}{r.url && <div className="break-all text-white/30">{r.url}</div>}</div>)}
    </div>
  </div>;
}
