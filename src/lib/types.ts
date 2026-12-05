export type Role = "manager" | "tutor" | "parent";
export type EducationLevel = "PAUD" | "SD" | "SMP" | "SMA";

export interface Profile { id: string; role: Role; full_name: string; is_active: boolean }
export interface Student {
  id: string; full_name: string; nickname: string | null; education_level: EducationLevel;
  grade: number; class_label: string | null; school_name: string | null;
  is_active: boolean; archived_at: string | null;
}
export interface Tutor {
  id: string; profile_id: string; tutor_code: string; display_name: string;
  is_active: boolean; archived_at: string | null;
}

export const LEVELS: EducationLevel[] = ["PAUD", "SD", "SMP", "SMA"];
export const GRADE_RANGE: Record<EducationLevel, [number, number]> = {
  PAUD: [0, 0], SD: [1, 6], SMP: [7, 9], SMA: [10, 12],
};
export function gradeMatchesLevel(level: EducationLevel, grade: number) {
  const [min, max] = GRADE_RANGE[level];
  return Number.isInteger(grade) && grade >= min && grade <= max;
}
