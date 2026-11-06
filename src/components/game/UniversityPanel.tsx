import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { GraduationCap, X } from "lucide-react";
import { GRADE_SCALE, universityAttendLecture, universityBukkaMeal, universityCatalog, universityExamStart, universityExamSubmit, universityMatriculate, universityPayTuition, universityRegister, universityResit, universityStatus, universityStudy, type UniExam, type UniExamResult, type UniMajor, type UniState, type UniTab } from "@/lib/university";

const naira = (n: number) => "₦" + Math.round(n).toLocaleString("en-NG");
const TABS: { id: UniTab; icon: string; label: string }[] = [
  { id: "admissions", icon: "🏛️", label: "Admissions" },
  { id: "matric", icon: "🎓", label: "Matric Square" },
  { id: "lectures", icon: "📚", label: "Lectures & CBT" },
  { id: "sub", icon: "🍲", label: "SUB & Bukka" },
];

export function UniversityPanel({ tab: initial, onClose, onChanged }: { tab: UniTab; onClose: () => void; onChanged?: () => void }) {
  const [tab, setTab] = useState<UniTab>(initial);
  const [st, setSt] = useState<UniState | null>(null);
  const [majors, setMajors] = useState<UniMajor[]>([]);
  const [busy, setBusy] = useState(false);
  const [exam, setExam] = useState<UniExam | null>(null);
  const [step, setStep] = useState<"read" | "quiz">("read");
  const [answers, setAnswers] = useState<number[]>([]);
  const [result, setResult] = useState<UniExamResult | null>(null);

  const refresh = useCallback(async () => { try { setSt(await universityStatus()); } catch (e) { toast.error((e as Error).message); } }, []);
  useEffect(() => { void refresh(); void universityCatalog().then(setMajors).catch(() => {}); }, [refresh]);

  const run = async (fn: () => Promise<UniState | { message?: string } | unknown>, ok?: string) => {
    setBusy(true);
    try {
      const r = await fn() as any;
      if (r && typeof r === "object" && "status" in r) setSt(r as UniState); else await refresh();
      if (ok || r?.message) toast.success(ok ?? r.message);
      onChanged?.();
    } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };
  const startExam = async () => {
    setBusy(true);
    try { const e = await universityExamStart(); setExam(e); setAnswers([]); setStep("read"); setResult(null); } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };
  const submit = async () => {
    if (!exam || answers.length !== exam.questions.length || answers.some(a => a === undefined)) { toast.error("Answer every question first."); return; }
    setBusy(true);
    try { const r = await universityExamSubmit(answers); setResult(r); setSt(r.state); setExam(null); onChanged?.(); } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };

  const phase = st?.phase;
  const card = "rounded-2xl border border-white/10 bg-white/5 p-3";
  const btn = "w-full rounded-xl bg-emerald-400 px-3 py-2.5 text-xs font-black text-[#0d1a14] disabled:opacity-40";
  const ghost = "w-full rounded-xl bg-white/10 px-3 py-2.5 text-xs font-bold disabled:opacity-40";

  const header = st && st.status !== "unregistered" && (
    <div className={card + " text-[11px]"}>
      <div className="flex items-center justify-between gap-2"><b className="text-sm">{st.major_name}</b><span className="rounded-full bg-emerald-400/15 px-2 py-0.5 text-[10px] font-black text-emerald-300">{st.status === "graduated" ? "Graduate" : `Semester ${st.semester}/${st.total_semesters}`}</span></div>
      <div className="mt-1 text-white/60">{st.degree} · {st.matric_number ? <>Matric No. <b className="text-white">{st.matric_number}</b></> : "Not yet matriculated"}{st.cgpa ? <> · CGPA <b className="text-white">{Number(st.cgpa).toFixed(2)}</b></> : null}</div>
    </div>
  );

  const admissions = <>
    {header}
    {st?.status === "unregistered" && <>
      <p className="text-[11px] text-white/70">Choose a major and pay the first semester's tuition to register. Your major cannot be changed once you enrol. The degree runs for {st.total_semesters} semesters; each has a 3-day lecture cycle that ends with a CBT exam.</p>
      {majors.map(m => <div key={m.code} className={card}>
        <div className="flex items-start justify-between gap-2"><div><b className="text-sm">{m.name}</b><span className="ml-1 text-[10px] text-white/50">({m.degree})</span></div><b className="text-emerald-300">{naira(m.tuition)}</b></div>
        <p className="mt-1 text-[10px] text-white/60">Unlocks: {m.perk}</p>
        <button disabled={busy} onClick={() => run(() => universityRegister(m.code), "Registered. Head to Matriculation Square next.")} className={btn + " mt-2"}>Pay tuition & register</button>
      </div>)}
    </>}
    {st?.status === "registered" && <p className={card + " text-[11px] text-white/80"}>Tuition paid. Go to <b>Matriculation Square</b> to complete matriculation and receive your matric number.</p>}
    {st?.status === "active" && <>
      <div className={card + " text-[11px]"}>
        <b>Semester requirements</b>
        <ul className="mt-1 list-disc space-y-0.5 pl-4 text-white/70"><li>Pay tuition ({naira(st.tuition ?? 0)} per semester)</li><li>Attend the morning lecture (before 12:00) on Days 1, 2 and 3</li><li>Optional: library study from Day 2 for a ×1.25 exam score boost</li><li>Pass the Day 3 afternoon CBT with at least a C (3.0 GP)</li></ul>
      </div>
      {phase === "pay_tuition" && <button disabled={busy} onClick={() => run(universityPayTuition, "Tuition paid. Your 3-day cycle starts today.")} className={btn}>Pay semester {st.semester} tuition · {naira(st.tuition ?? 0)}</button>}
      {phase === "term" && <p className="text-[11px] text-emerald-300">Tuition paid · Day {st.day} of 3.</p>}
    </>}
    {st?.status === "graduated" && <p className="text-[11px] text-white/70">You have graduated. Congratulations!</p>}
    <div className={card + " text-[10px]"}><b className="text-[11px]">Grade scale (5.0 CGPA)</b>{GRADE_SCALE.map(g => <div key={g.grade} className="mt-0.5 flex justify-between text-white/65"><span><b className="text-white">{g.grade}</b> · {g.range}</span><span>{g.points.toFixed(1)} · {g.pass ? "Pass" : "Carryover"}</span></div>)}<div className="mt-1 text-white/50">CGPA: 4.50+ First Class · 3.50–4.49 Second Upper · 2.40–3.49 Second Lower · 1.50–2.39 Third Class</div></div>
  </>;

  const matric = <>
    {header}
    <div className={card + " text-center"}>
      <div className="text-4xl">🎓</div><b className="mt-1 block text-sm">Matriculation Square</b>
      {st?.status === "unregistered" && <p className="mt-1 text-[11px] text-white/65">Register and pay tuition at the Admissions Hub first.</p>}
      {st?.status === "registered" && <><p className="mt-1 text-[11px] text-white/65">Take the matriculation oath, put on your cap and gown and receive your permanent matric number.</p><button disabled={busy} onClick={() => run(universityMatriculate, "Matriculation complete. Welcome, Active Student!")} className={btn + " mt-3"}>Attend matriculation</button></>}
      {(st?.status === "active" || st?.status === "graduated") && <><div className="mt-2 text-[10px] text-white/50">Your permanent matric number</div><div className="mt-1 rounded-xl border border-amber-300/30 bg-amber-300/10 px-3 py-3 font-mono text-xl font-black tracking-wider text-amber-200">{st.matric_number}</div><p className="mt-2 text-[11px] text-emerald-300">Active Student · cap & gown conferred 🎉</p></>}
    </div>
  </>;

  const lectures = <>
    {header}
    {st?.status !== "active" && st?.status !== "graduated" && <p className={card + " text-[11px] text-white/70"}>Only active students can attend lectures. Register at Admissions, then matriculate.</p>}
    {st?.status === "active" && <>
      {phase === "pay_tuition" && <p className={card + " text-[11px] text-white/70"}>Pay this semester's tuition at the Admissions Hub to start your 3-day cycle.</p>}
      {(phase === "term" || phase === "result_in" || phase === "lapsed") && <div className={card}>
        <b className="text-xs">Semester {st.semester} · {phase === "term" ? `Day ${st.day} of 3` : phase === "lapsed" ? "Cycle ended" : "Exam taken"}</b>
        <div className="mt-2 grid grid-cols-3 gap-2">{[1, 2, 3].map(d => { const done = st.attended?.includes(d); return <div key={d} className={"rounded-xl p-2 text-center text-[10px] " + (done ? "bg-emerald-400/20 text-emerald-200" : st.day === d ? "bg-amber-300/20 text-amber-100" : "bg-white/5 text-white/50")}><b className="block text-xs">Day {d}</b>{done ? "✓ Attended" : st.day === d ? "Today" : "Lecture " + d}</div>; })}</div>
        <p className="mt-2 text-[10px] text-white/50">Lagos time now: {String(Math.floor(st.lagos_hour ?? 0)).padStart(2, "0")}:{String(Math.round(((st.lagos_hour ?? 0) % 1) * 60)).padStart(2, "0")} · lectures run before 12:00, the exam from 12:00 on Day 3.</p>
      </div>}
      {phase === "term" && <>
        <button disabled={busy || !st.can_lecture} onClick={() => run(universityAttendLecture, "Lecture attended. Attendance logged.")} className={btn}>{st.can_lecture ? `Attend Day ${st.day} lecture` : (st.attended?.includes(st.day ?? 0) ? "Today's lecture attended" : "Lectures are in the morning (before 12:00)")}</button>
        <button disabled={busy || !st.can_study} onClick={() => run(universityStudy, "You studied in the library. Exam score boost ×1.25 earned.")} className={ghost}>{st.studied ? "📖 Library study done (×1.25 boost)" : (st.can_study ? "📖 Study in the library (optional, ×1.25 boost)" : "📖 Library opens from Day 2")}</button>
        <button disabled={busy || !st.can_exam} onClick={startExam} className={btn}>{st.can_exam ? "🖥️ Enter CBT Exam Center" : "🖥️ CBT exam: Day 3 afternoon after the Day 3 lecture"}</button>
      </>}
      {(phase === "result_in" || phase === "lapsed") && <button disabled={busy} onClick={() => run(universityResit, "New 3-day cycle started. No fee needed.")} className={btn}>{phase === "lapsed" ? "Restart this semester's cycle" : "Re-sit this semester (carryover)"}</button>}
    </>}
    {st && st.results.length > 0 && <div className={card + " text-[10px]"}><b className="text-[11px]">Result history</b>{st.results.map((r, i) => <div key={i} className="mt-0.5 flex justify-between"><span>Semester {r.semester} · {r.correct}/6</span><span className={r.passed ? "text-emerald-300" : "text-red-300"}><b>{r.grade}</b> · {r.points.toFixed(1)} · {r.passed ? "Pass" : "Carryover"}</span></div>)}</div>}
  </>;

  const sub = <div className={card + " text-center"}>
    <div className="text-4xl">🍲</div><b className="mt-1 block text-sm">Student Union Building & Campus Bukka</b>
    <p className="mt-1 text-[11px] text-white/65">Jollof rice and plantain, cold zobo and gist with fellow students. A plate restores hunger, energy and stamina.</p>
    <button disabled={busy} onClick={() => run(universityBukkaMeal)} className={btn + " mt-3"}>Buy a plate · ₦1,500</button>
  </div>;

  const examView = exam && <div className="space-y-3">
    {step === "read" && <><div className={card}><b className="text-xs">📖 Reading passage · {exam.major}</b><p className="mt-2 text-[12px] leading-relaxed text-white/85">{exam.passage}</p></div><button onClick={() => setStep("quiz")} className={btn}>I have read it, start the quiz</button></>}
    {step === "quiz" && <>
      <details className={card}><summary className="cursor-pointer text-[11px] font-bold">Show passage again</summary><p className="mt-2 text-[11px] leading-relaxed text-white/75">{exam.passage}</p></details>
      {exam.questions.map((q, qi) => <div key={qi} className={card}><b className="text-xs">{qi + 1}. {q.q}</b><div className="mt-2 grid gap-1.5">{q.options.map((o, oi) => <button key={oi} onClick={() => setAnswers(a => { const n = [...a]; n[qi] = oi; return n; })} className={"rounded-xl px-3 py-2 text-left text-[11px] font-semibold " + (answers[qi] === oi ? "bg-emerald-400 text-[#0d1a14]" : "bg-white/10")}>{"ABCD"[oi]}. {o}</button>)}</div></div>)}
      <button disabled={busy} onClick={submit} className={btn}>Submit exam</button>
    </>}
  </div>;

  const resultView = result && <div className={card + " text-center"}>
    <div className="text-5xl">{result.passed ? "🎉" : "📉"}</div>
    <div className="mt-1 text-5xl font-black">{result.grade}</div>
    <b className={"mt-1 block text-sm " + (result.passed ? "text-emerald-300" : "text-red-300")}>{result.passed ? "PASS" : "CARRYOVER / FAIL"} · {result.correct}/6 · {result.percent}% · {result.points.toFixed(1)} GP</b>
    {result.graduated ? <p className="mt-2 text-xs text-amber-200">🎓 Degree Certificate awarded: {result.degree_class} (CGPA {result.cgpa?.toFixed(2)}). White-collar careers and alumni perks are unlocked.</p>
      : result.passed ? <p className="mt-2 text-[11px] text-white/70">You advance to semester {result.state.semester}. Pay the new term's tuition at Admissions. CGPA now {result.cgpa?.toFixed(2)}.</p>
      : <p className="mt-2 text-[11px] text-white/70">You need at least a C. Re-sit the semester from the Lectures tab.</p>}
    <button onClick={() => setResult(null)} className={ghost + " mt-3"}>Continue</button>
  </div>;

  return createPortal(
    <div className="fixed inset-0 z-[140] flex flex-col bg-[#0d1512]/98 text-white">
      <div className="flex items-center gap-2 border-b border-white/10 p-3"><span className="grid h-8 w-8 place-items-center rounded-full bg-emerald-400/15 text-emerald-300"><GraduationCap size={17} /></span><b className="flex-1 text-sm">University Campus</b><button onClick={onClose} aria-label="Close" className="rounded-full bg-white/10 p-2"><X size={15} /></button></div>
      {!exam && !result && <div className="grid grid-cols-4 gap-1.5 p-2">{TABS.map(t => <button key={t.id} onClick={() => setTab(t.id)} className={"rounded-xl px-1 py-2 text-[10px] font-black " + (tab === t.id ? "bg-emerald-400 text-[#0d1a14]" : "bg-white/10")}><span className="block text-base">{t.icon}</span>{t.label}</button>)}</div>}
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3 pb-10">
        {!st ? <p className="text-center text-xs text-white/50">Loading your student record…</p> : examView || resultView || (tab === "admissions" ? admissions : tab === "matric" ? matric : tab === "lectures" ? lectures : sub)}
      </div>
    </div>, document.body);
}
