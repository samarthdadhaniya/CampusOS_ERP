import {
  ArrowDownToLine,
  CheckCircle2,
  ClipboardCheck,
  GraduationCap,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";

import { ConfirmDialog, EmptyState, ModalShell, Panel, StatusPill } from "@/components/school-ui";
import { CLASS_NAMES, SUBJECTS } from "@/data/seed-school-data";
import { createClientId, useSchoolStore } from "@/hooks/use-school-store";
import { computeLetterGrade, downloadTextFile } from "@/lib/school-demo-rules";
import type { Assignment, ExamScheduleItem } from "@/types/school";

export function ExamsResultsView({ onNotify }: { onNotify: (msg: string) => void }) {
  const { state, updateState, logActivity } = useSchoolStore();
  const [tab, setTab] = useState<"schedule" | "marks" | "reportCards">("schedule");
  const [selectedExamId, setSelectedExamId] = useState(state.exams[0]?.id ?? "e01");
  const [selectedStudentId, setSelectedStudentId] = useState(state.students[0]?.id ?? "s01");
  const [addExamOpen, setAddExamOpen] = useState(false);
  const [deleteExam, setDeleteExam] = useState<ExamScheduleItem | null>(null);

  const selectedExam = state.exams.find((e) => e.id === selectedExamId) ?? state.exams[0];

  const examMarks = useMemo(() => {
    if (!selectedExam) return [];
    const cohort = state.students.filter((s) => s.className === selectedExam.className);
    const list = cohort.length > 0 ? cohort : state.students.slice(0, 5);
    return list.map((stu) => {
      const existing = state.marks.find(
        (m) => m.examId === selectedExam.id && m.studentId === stu.id,
      );
      return {
        student: stu,
        marksObtained: existing?.marksObtained ?? 0,
        maxMarks: selectedExam.maxMarks,
        remarks: existing?.remarks ?? "Pending review",
      };
    });
  }, [selectedExam, state.students, state.marks]);

  const updateStudentMark = (
    studentId: string,
    studentName: string,
    className: string,
    value: number,
  ) => {
    if (!selectedExam) return;
    const clamped = Math.max(0, Math.min(selectedExam.maxMarks, value));
    updateState((prev) => {
      const idx = prev.marks.findIndex(
        (m) => m.examId === selectedExam.id && m.studentId === studentId,
      );
      if (idx >= 0) {
        return {
          ...prev,
          marks: prev.marks.map((m, i) =>
            i === idx ? { ...m, marksObtained: clamped } : m,
          ),
        };
      }
      return {
        ...prev,
        marks: [
          ...prev.marks,
          {
            id: createClientId("mk"),
            examId: selectedExam.id,
            studentId,
            studentName,
            className,
            subject: selectedExam.subject,
            marksObtained: clamped,
            maxMarks: selectedExam.maxMarks,
            remarks: "Updated via marks register",
          },
        ],
      };
    });
  };

  const publishResults = () => {
    if (!selectedExam) return;
    updateState((prev) => ({
      ...prev,
      exams: prev.exams.map((e) =>
        e.id === selectedExam.id ? { ...e, status: "Published" } : e,
      ),
    }));
    logActivity("Exam Cell", `published results for ${selectedExam.title}`, "Exams & Results", "mint");
    onNotify(`Published results for ${selectedExam.title}.`);
  };

  const handleAddExam = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const val = (k: string) => String(form.get(k) ?? "").trim();
    const newExam: ExamScheduleItem = {
      id: createClientId("ex"),
      title: val("title"),
      subject: val("subject"),
      className: val("className"),
      date: val("date"),
      time: val("time") || "09:00 AM",
      room: val("room") || "Hall A",
      maxMarks: Number(val("maxMarks")) || 100,
      status: "Upcoming",
    };
    updateState((prev) => ({ ...prev, exams: [newExam, ...prev.exams] }));
    logActivity("Exam Cell", `scheduled ${newExam.title}`, "Exams & Results");
    onNotify(`Scheduled "${newExam.title}".`);
    setAddExamOpen(false);
  };

  const reportStudent =
    state.students.find((s) => s.id === selectedStudentId) ?? state.students[0];
  const studentReportMarks = reportStudent
    ? state.marks.filter((m) => m.studentId === reportStudent.id)
    : [];
  const totalObtained = studentReportMarks.reduce((s, m) => s + m.marksObtained, 0);
  const totalMax = studentReportMarks.reduce((s, m) => s + m.maxMarks, 0);

  return (
    <div className="view-enter space-y-4">
      <Panel>
        <div className="panel-heading">
          <div>
            <p className="eyebrow">EXAMINATION MANAGEMENT</p>
            <h2>Schedules, marks entry & report cards</h2>
          </div>
          <div className="toolbar-actions">
            <div className="segmented-tabs">
              <button
                type="button"
                className={tab === "schedule" ? "is-active" : ""}
                onClick={() => setTab("schedule")}
              >
                Exam Schedule
              </button>
              <button
                type="button"
                className={tab === "marks" ? "is-active" : ""}
                onClick={() => setTab("marks")}
              >
                Marks Entry
              </button>
              <button
                type="button"
                className={tab === "reportCards" ? "is-active" : ""}
                onClick={() => setTab("reportCards")}
              >
                Report Cards
              </button>
            </div>
            <button
              type="button"
              className="button button-primary"
              onClick={() => setAddExamOpen(true)}
            >
              <Plus size={15} /> Add exam
            </button>
          </div>
        </div>

        {tab === "schedule" ? (
          <div className="table-wrap mt-4">
            <table>
              <thead>
                <tr>
                  <th>EXAMINATION</th>
                  <th>CLASS</th>
                  <th>DATE & TIME</th>
                  <th>VENUE</th>
                  <th>MAX MARKS</th>
                  <th>STATUS</th>
                  <th className="align-right">ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {state.exams.map((exam) => (
                  <tr key={exam.id}>
                    <td>
                      <b>{exam.title}</b>
                    </td>
                    <td>{exam.className}</td>
                    <td>
                      {exam.date} · {exam.time}
                    </td>
                    <td>{exam.room}</td>
                    <td>{exam.maxMarks}</td>
                    <td>
                      <StatusPill status={exam.status} />
                    </td>
                    <td className="align-right">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          className="button button-secondary button-small"
                          onClick={() => {
                            setSelectedExamId(exam.id);
                            setTab("marks");
                          }}
                        >
                          Enter marks
                        </button>
                        <button
                          type="button"
                          className="icon-button"
                          aria-label={`Delete ${exam.title}`}
                          onClick={() => setDeleteExam(exam)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}

        {tab === "marks" && selectedExam ? (
          <div className="mt-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/40 p-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-muted-foreground">Examination:</span>
                <select
                  className="select-chip"
                  value={selectedExam.id}
                  onChange={(e) => setSelectedExamId(e.target.value)}
                >
                  {state.exams.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.title} ({e.className})
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                className="button button-primary button-small"
                onClick={publishResults}
              >
                <CheckCircle2 size={14} /> Publish results
              </button>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>STUDENT</th>
                    <th>ROLL</th>
                    <th>MARKS (OUT OF {selectedExam.maxMarks})</th>
                    <th>PERCENTAGE</th>
                    <th>GRADE</th>
                  </tr>
                </thead>
                <tbody>
                  {examMarks.map(({ student, marksObtained, maxMarks }) => {
                    const pct = Math.round((marksObtained / Math.max(1, maxMarks)) * 100);
                    return (
                      <tr key={student.id}>
                        <td>
                          <b>{student.name}</b>
                        </td>
                        <td className="muted-cell">{student.roll}</td>
                        <td>
                          <input
                            type="number"
                            min={0}
                            max={maxMarks}
                            value={marksObtained}
                            onChange={(e) =>
                              updateStudentMark(
                                student.id,
                                student.name,
                                student.className,
                                Number(e.target.value),
                              )
                            }
                            className="w-24 rounded-lg border border-border px-2.5 py-1 text-xs font-bold"
                          />
                        </td>
                        <td>{pct}%</td>
                        <td>
                          <StatusPill status={computeLetterGrade(marksObtained, maxMarks)} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}

        {tab === "reportCards" && reportStudent ? (
          <div className="mt-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <select
                className="select-chip"
                value={reportStudent.id}
                onChange={(e) => setSelectedStudentId(e.target.value)}
              >
                {state.students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.className})
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="button button-primary button-small"
                onClick={() => {
                  const text = [
                    `ASTER ACADEMY · TERM II REPORT CARD`,
                    `Student: ${reportStudent.name} | Roll: ${reportStudent.roll} | Class: ${reportStudent.className}`,
                    `Attendance: ${reportStudent.attendanceRate}% | GPA: ${reportStudent.gpa}`,
                    "",
                    ...studentReportMarks.map(
                      (m) =>
                        `${m.subject}: ${m.marksObtained}/${m.maxMarks} (${computeLetterGrade(m.marksObtained, m.maxMarks)}) - ${m.remarks}`,
                    ),
                    "",
                    `Overall: ${totalObtained}/${totalMax} (${totalMax ? Math.round((totalObtained / totalMax) * 100) : 0}%)`,
                  ].join("\n");
                  downloadTextFile(
                    `report-card-${reportStudent.name.toLowerCase().replace(/\s+/g, "-")}.txt`,
                    text,
                  );
                  onNotify(`Downloaded report card for ${reportStudent.name}.`);
                }}
              >
                <ArrowDownToLine size={14} /> Download report card
              </button>
            </div>

            <div className="rounded-2xl border border-border bg-muted/30 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
                <div className="flex items-center gap-3">
                  <span className="file-tile">
                    <GraduationCap size={18} />
                  </span>
                  <div>
                    <b className="text-base">{reportStudent.name}</b>
                    <span className="block text-xs text-muted-foreground">
                      Roll {reportStudent.roll} · {reportStudent.className} · Guardian:{" "}
                      {reportStudent.parent}
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[11px] text-muted-foreground">Overall Grade</span>
                  <b className="block text-xl font-extrabold text-primary">
                    {totalMax ? computeLetterGrade(totalObtained, totalMax) : reportStudent.gpa}
                  </b>
                </div>
              </div>

              {studentReportMarks.length > 0 ? (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>SUBJECT</th>
                        <th>OBTAINED</th>
                        <th>MAX</th>
                        <th>GRADE</th>
                        <th>REMARKS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {studentReportMarks.map((mk) => (
                        <tr key={mk.id}>
                          <td>
                            <b>{mk.subject}</b>
                          </td>
                          <td>{mk.marksObtained}</td>
                          <td>{mk.maxMarks}</td>
                          <td>
                            <StatusPill status={computeLetterGrade(mk.marksObtained, mk.maxMarks)} />
                          </td>
                          <td className="muted-cell">{mk.remarks}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <EmptyState
                  title="No marks entered yet"
                  description="Switch to the Marks Entry tab to record scores for this student."
                />
              )}
            </div>
          </div>
        ) : null}
      </Panel>

      {addExamOpen ? (
        <ModalShell title="Schedule examination" onClose={() => setAddExamOpen(false)}>
          <form onSubmit={handleAddExam}>
            <div className="modal-fields">
              <label className="span-full">
                Examination title
                <input name="title" placeholder="e.g. Term II · Chemistry Theory" required />
              </label>
              <label>
                Subject
                <select name="subject" defaultValue="Chemistry">
                  {SUBJECTS.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label>
                Class
                <select name="className" defaultValue="Grade 10A">
                  {CLASS_NAMES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label>
                Date
                <input name="date" type="date" defaultValue="2026-12-21" required />
              </label>
              <label>
                Start time
                <input name="time" defaultValue="09:00 AM" required />
              </label>
              <label>
                Room / Hall
                <input name="room" defaultValue="Hall A" required />
              </label>
              <label>
                Max marks
                <input name="maxMarks" type="number" defaultValue={100} min={10} max={200} />
              </label>
            </div>
            <div className="modal-footer">
              <span />
              <div>
                <button
                  type="button"
                  className="button button-secondary"
                  onClick={() => setAddExamOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="button button-primary">
                  Save exam
                </button>
              </div>
            </div>
          </form>
        </ModalShell>
      ) : null}

      {deleteExam ? (
        <ConfirmDialog
          title="Remove examination?"
          message={`Delete "${deleteExam.title}" from the examination schedule?`}
          onCancel={() => setDeleteExam(null)}
          onConfirm={() => {
            updateState((prev) => ({
              ...prev,
              exams: prev.exams.filter((e) => e.id !== deleteExam.id),
            }));
            onNotify(`Removed "${deleteExam.title}".`);
            setDeleteExam(null);
          }}
        />
      ) : null}
    </div>
  );
}

export function AssignmentsView({ onNotify }: { onNotify: (msg: string) => void }) {
  const { state, updateState, logActivity } = useSchoolStore();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Assignment | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const filtered = useMemo(
    () =>
      state.assignments.filter((a) =>
        `${a.title} ${a.subject} ${a.className}`.toLowerCase().includes(query.toLowerCase()),
      ),
    [state.assignments, query],
  );

  const activeAssignment = selected
    ? state.assignments.find((a) => a.id === selected.id) ?? null
    : null;

  const gradeSubmission = (
    assignmentId: string,
    studentId: string,
    score: number,
    feedback: string,
  ) => {
    updateState((prev) => ({
      ...prev,
      assignments: prev.assignments.map((a) =>
        a.id === assignmentId
          ? {
              ...a,
              submissions: a.submissions.map((sub) =>
                sub.studentId === studentId
                  ? { ...sub, status: "Graded", score, feedback }
                  : sub,
              ),
            }
          : a,
      ),
    }));
    onNotify("Saved grade and feedback.");
  };

  const handleCreate = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const val = (k: string) => String(form.get(k) ?? "").trim();
    const className = val("className");
    const cohort = state.students.filter((s) => s.className === className).slice(0, 4);

    const newAssignment: Assignment = {
      id: createClientId("asg"),
      title: val("title"),
      subject: val("subject"),
      className,
      teacher: val("teacher"),
      dueDate: val("dueDate"),
      maxMarks: Number(val("maxMarks")) || 25,
      description: val("description"),
      status: "Active",
      submissions: (cohort.length ? cohort : state.students.slice(0, 3)).map((s) => ({
        studentId: s.id,
        studentName: s.name,
        status: "Pending",
        submittedAt: "—",
      })),
    };

    updateState((prev) => ({
      ...prev,
      assignments: [newAssignment, ...prev.assignments],
    }));
    logActivity(newAssignment.teacher, `assigned "${newAssignment.title}"`, "Assignments");
    onNotify(`Created assignment "${newAssignment.title}".`);
    setCreateOpen(false);
  };

  return (
    <div className="view-enter space-y-4">
      <Panel>
        <div className="panel-heading">
          <div>
            <p className="eyebrow">HOMEWORK & ASSIGNMENTS</p>
            <h2>Submissions, deadlines & grading</h2>
          </div>
          <button
            type="button"
            className="button button-primary"
            onClick={() => setCreateOpen(true)}
          >
            <Plus size={15} /> Create assignment
          </button>
        </div>

        <div className="table-toolbar">
          <label className="search-control">
            <Search size={16} />
            <input
              aria-label="Search assignments"
              placeholder="Search homework, subject, or grade…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <span className="table-count">{filtered.length} assignments</span>
        </div>

        {filtered.length > 0 ? (
          <div className="space-y-3">
            {filtered.map((asg) => {
              const submitted = asg.submissions.filter(
                (s) => s.status !== "Pending",
              ).length;
              return (
                <article
                  key={asg.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-4"
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <span className="file-tile">
                      <ClipboardCheck size={17} />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <b className="text-sm">{asg.title}</b>
                        <StatusPill status={asg.status} />
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {asg.subject} · {asg.className} · Due {asg.dueDate} · {submitted}/
                        {asg.submissions.length} submitted
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="button button-primary button-small"
                    onClick={() => setSelected(asg)}
                  >
                    Review & grade
                  </button>
                </article>
              );
            })}
          </div>
        ) : (
          <EmptyState
            title="No assignments match"
            description="Create a new assignment or adjust your search."
          />
        )}
      </Panel>

      {activeAssignment ? (
        <ModalShell
          eyebrow={`${activeAssignment.subject} · ${activeAssignment.className} · MAX ${activeAssignment.maxMarks} MARKS`}
          title={activeAssignment.title}
          wide
          onClose={() => setSelected(null)}
        >
          <div className="space-y-4">
            <p className="rounded-xl bg-muted/40 p-3 text-xs text-muted-foreground">
              {activeAssignment.description}
            </p>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>STUDENT</th>
                    <th>STATUS</th>
                    <th>SUBMITTED</th>
                    <th>SCORE</th>
                    <th className="align-right">QUICK GRADE</th>
                  </tr>
                </thead>
                <tbody>
                  {activeAssignment.submissions.map((sub) => (
                    <tr key={sub.studentId}>
                      <td>
                        <b>{sub.studentName}</b>
                      </td>
                      <td>
                        <StatusPill status={sub.status} />
                      </td>
                      <td className="muted-cell">{sub.submittedAt}</td>
                      <td>
                        {sub.score !== undefined
                          ? `${sub.score}/${activeAssignment.maxMarks}`
                          : "—"}
                      </td>
                      <td className="align-right">
                        <div className="flex justify-end gap-2">
                          <input
                            type="number"
                            min={0}
                            max={activeAssignment.maxMarks}
                            defaultValue={sub.score ?? activeAssignment.maxMarks - 2}
                            id={`grade-${sub.studentId}`}
                            className="w-16 rounded border border-border px-2 py-1 text-xs"
                          />
                          <button
                            type="button"
                            className="button button-primary button-small"
                            onClick={() => {
                              const el = document.getElementById(
                                `grade-${sub.studentId}`,
                              ) as HTMLInputElement | null;
                              const val = Number(el?.value ?? activeAssignment.maxMarks);
                              gradeSubmission(
                                activeAssignment.id,
                                sub.studentId,
                                Math.max(0, Math.min(activeAssignment.maxMarks, val)),
                                "Reviewed and graded",
                              );
                            }}
                          >
                            Grade
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </ModalShell>
      ) : null}

      {createOpen ? (
        <ModalShell title="Create homework assignment" onClose={() => setCreateOpen(false)}>
          <form onSubmit={handleCreate}>
            <div className="modal-fields">
              <label className="span-full">
                Title
                <input name="title" placeholder="e.g. Trigonometry Identities Worksheet" required />
              </label>
              <label>
                Subject
                <select name="subject" defaultValue="Mathematics">
                  {SUBJECTS.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label>
                Class
                <select name="className" defaultValue="Grade 10A">
                  {CLASS_NAMES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label>
                Teacher
                <select
                  name="teacher"
                  defaultValue={state.teachers[0]?.name ?? "Priya Menon"}
                >
                  {state.teachers.map((t) => (
                    <option key={t.id}>{t.name}</option>
                  ))}
                </select>
              </label>
              <label>
                Due date
                <input name="dueDate" type="date" defaultValue="2026-12-20" required />
              </label>
              <label>
                Max marks
                <input name="maxMarks" type="number" defaultValue={25} min={5} max={100} />
              </label>
              <label className="span-full">
                Instructions
                <textarea
                  name="description"
                  rows={3}
                  placeholder="Instructions and submission expectations…"
                  required
                />
              </label>
            </div>
            <div className="modal-footer">
              <span />
              <div>
                <button
                  type="button"
                  className="button button-secondary"
                  onClick={() => setCreateOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="button button-primary">
                  Publish assignment
                </button>
              </div>
            </div>
          </form>
        </ModalShell>
      ) : null}
    </div>
  );
}
