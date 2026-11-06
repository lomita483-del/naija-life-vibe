import { supabase as typedSupabase } from "@/integrations/supabase/client";
const supabase: any = typedSupabase;

export type UniMajor = { code: string; name: string; degree: string; tuition: number; perk: string };
export type UniResult = { semester: number; correct: number; percent: number; grade: string; points: number; passed: boolean; created_at: string };
export type UniState = {
  status: "unregistered" | "registered" | "active" | "graduated";
  phase?: "registered" | "pay_tuition" | "term" | "result_in" | "lapsed" | "graduated";
  major?: string; major_name?: string; degree?: string; tuition?: number; perk?: string;
  semester?: number; total_semesters: number; tuition_paid?: boolean; matric_number?: string | null;
  day?: number | null; lagos_hour?: number; attended?: number[]; studied?: boolean; exam_taken?: boolean;
  can_lecture?: boolean; can_study?: boolean; can_exam?: boolean;
  cgpa?: number | null; degree_class?: string | null; results: UniResult[];
};
export type UniExam = { major: string; passage: string; questions: { q: string; options: string[] }[] };
export type UniExamResult = { correct: number; percent: number; grade: string; points: number; passed: boolean; graduated: boolean; cgpa: number | null; degree_class: string | null; state: UniState };

async function call<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args ?? {});
  if (error) throw new Error(error.message || "Request failed");
  return data as T;
}
export const universityCatalog = () => call<UniMajor[]>("university_catalog");
export const universityStatus = () => call<UniState>("university_status");
export const universityRegister = (major: string) => call<UniState>("university_register", { _major: major });
export const universityMatriculate = () => call<UniState>("university_matriculate");
export const universityPayTuition = () => call<UniState>("university_pay_tuition");
export const universityAttendLecture = () => call<UniState>("university_attend_lecture");
export const universityStudy = () => call<UniState>("university_study");
export const universityExamStart = () => call<UniExam>("university_exam_start");
export const universityExamSubmit = (answers: number[]) => call<UniExamResult>("university_exam_submit", { _answers: answers });
export const universityResit = () => call<UniState>("university_resit");
export const universityBukkaMeal = () => call<{ ok: boolean; message: string }>("university_bukka_meal");

export type UniTab = "admissions" | "matric" | "lectures" | "sub";
export const GRADE_SCALE = [
  { grade: "A", range: "83–100% (5–6 correct)", points: 5, pass: true },
  { grade: "B", range: "66% (4 correct)", points: 4, pass: true },
  { grade: "C", range: "50% (3 correct)", points: 3, pass: true },
  { grade: "D", range: "33% (2 correct)", points: 2, pass: false },
  { grade: "F", range: "below 33% (0–1 correct)", points: 0, pass: false },
];
