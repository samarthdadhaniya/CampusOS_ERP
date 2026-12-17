export type AttendanceStatus = "Present" | "Late" | "Absent";

export type AttendanceRecord = { id: string; status: AttendanceStatus };
export type FeeRecord = {
  id: string;
  name: string;
  className: string;
  period: string;
  amount: number;
  status: "Paid" | "Pending" | "Overdue";
};
export type QuizQuestion = { correct: number; marks?: number };

export function updateAttendanceRecord<T extends AttendanceRecord>(
  records: T[],
  studentId: string,
  status: AttendanceStatus,
): T[] {
  return records.map((record) => (record.id === studentId ? { ...record, status } : record));
}

export function recordFeePayment<T extends { id: string; status: string; amount: number; paidAmount?: number }>(
  records: T[],
  feeId: string,
): T[] {
  return records.map((record) =>
    record.id === feeId
      ? {
          ...record,
          status: "Paid",
          ...(typeof record.paidAmount === "number" ? { paidAmount: record.amount } : {}),
        }
      : record,
  );
}

export function calculateQuizScore(
  questions: QuizQuestion[],
  answers: Record<number, number>,
): number {
  return questions.reduce(
    (score, question, index) => score + (answers[index] === question.correct ? 1 : 0),
    0,
  );
}

export function calculateWeightedQuizMarks(
  questions: QuizQuestion[],
  answers: Record<number, number>,
): number {
  return questions.reduce(
    (total, question, index) =>
      total + (answers[index] === question.correct ? (question.marks ?? 1) : 0),
    0,
  );
}

export function formatMoney(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function computeLetterGrade(obtained: number, max: number): string {
  if (max <= 0) return "—";
  const pct = (obtained / max) * 100;
  if (pct >= 92) return "A+";
  if (pct >= 84) return "A";
  if (pct >= 75) return "B+";
  if (pct >= 65) return "B";
  if (pct >= 55) return "C";
  if (pct >= 40) return "D";
  return "F";
}

export function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function downloadTextFile(filename: string, text: string): void {
  if (typeof window === "undefined") return;
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}
