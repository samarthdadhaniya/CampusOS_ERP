import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock3,
  FileText,
  Plus,
  Sparkles,
  XCircle,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Avatar, ModalShell, Panel, StatusPill } from "@/components/school-ui";
import { CLASS_NAMES, SUBJECTS } from "@/data/seed-school-data";
import { createClientId, useSchoolStore } from "@/hooks/use-school-store";
import { calculateQuizScore, calculateWeightedQuizMarks } from "@/lib/school-demo-rules";
import type { MockTest, QuizAttempt, QuizQuestion } from "@/types/school";

export function MockTestsView({ onNotify }: { onNotify: (msg: string) => void }) {
  const { state, isClient, updateState, logActivity } = useSchoolStore();
  const [tab, setTab] = useState<"tests" | "leaderboard" | "analytics">("tests");
  const [activeTest, setActiveTest] = useState<MockTest | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [paused, setPaused] = useState(false);
  const [reviewAttempt, setReviewAttempt] = useState<QuizAttempt | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const [draftQuestions, setDraftQuestions] = useState<
    { question: string; a: string; b: string; c: string; d: string; correct: number }[]
  >([
    {
      question: "What is the derivative of x² with respect to x?",
      a: "x",
      b: "2x",
      c: "x²",
      d: "2",
      correct: 1,
    },
  ]);

  useEffect(() => {
    if (!activeTest || paused) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeTest, paused]);

  const startTest = (test: MockTest) => {
    setActiveTest(test);
    setCurrentIdx(0);
    setAnswers({});
    setSecondsLeft(test.durationMinutes * 60);
    setPaused(false);
    setReviewAttempt(null);
  };

  const submitTest = () => {
    if (!activeTest) return;
    const correctCount = calculateQuizScore(activeTest.questions, answers);
    const score = calculateWeightedQuizMarks(activeTest.questions, answers);
    const spent = Math.max(10, activeTest.durationMinutes * 60 - secondsLeft);

    const studentLabel =
      state.activeRole === "Student" ? "Aarav Sharma" : "Alex Morgan";

    const attempt: QuizAttempt = {
      id: createClientId("qa"),
      testId: activeTest.id,
      testTitle: activeTest.title,
      subject: activeTest.subject,
      studentName: studentLabel,
      score,
      totalMarks: activeTest.totalMarks,
      correctCount,
      totalQuestions: activeTest.questions.length,
      timeSpentSeconds: spent,
      completedAt: "Just now",
      answers,
    };

    updateState((prev) => ({
      ...prev,
      mockTests: prev.mockTests.map((t) =>
        t.id === activeTest.id ? { ...t, attempts: t.attempts + 1 } : t,
      ),
      quizAttempts: [attempt, ...prev.quizAttempts],
    }));

    logActivity(
      studentLabel,
      `scored ${score}/${activeTest.totalMarks} on ${activeTest.title}`,
      "Mock Tests",
      "violet",
    );
    onNotify(`Submitted! You scored ${score}/${activeTest.totalMarks} (${correctCount}/${activeTest.questions.length} correct).`);
    setReviewAttempt(attempt);
  };

  useEffect(() => {
    if (activeTest && secondsLeft === 0 && !reviewAttempt) {
      submitTest();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft]);

  const leaderboard = useMemo(
    () =>
      [...state.quizAttempts].sort(
        (a, b) =>
          b.score / Math.max(1, b.totalMarks) - a.score / Math.max(1, a.totalMarks) ||
          a.timeSpentSeconds - b.timeSpentSeconds,
      ),
    [state.quizAttempts],
  );

  const subjectReport = useMemo(() => {
    const map = new Map<string, { totalPct: number; count: number }>();
    for (const attempt of state.quizAttempts) {
      const pct = Math.round((attempt.score / Math.max(1, attempt.totalMarks)) * 100);
      const curr = map.get(attempt.subject) ?? { totalPct: 0, count: 0 };
      map.set(attempt.subject, { totalPct: curr.totalPct + pct, count: curr.count + 1 });
    }
    return Array.from(map.entries()).map(([subject, data]) => ({
      subject,
      average: Math.round(data.totalPct / data.count),
      attempts: data.count,
    }));
  }, [state.quizAttempts]);

  const handleCreateTest = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const val = (k: string) => String(form.get(k) ?? "").trim();
    const questions: QuizQuestion[] = draftQuestions.map((dq, idx) => ({
      id: `cq-${idx + 1}`,
      question: dq.question || `Question ${idx + 1}`,
      options: [dq.a || "Option A", dq.b || "Option B", dq.c || "Option C", dq.d || "Option D"],
      correct: dq.correct,
      explanation: "Instructor-authored mock assessment question.",
      marks: 5,
    }));

    const newTest: MockTest = {
      id: createClientId("mt"),
      title: val("title"),
      subject: val("subject"),
      className: val("className"),
      durationMinutes: Number(val("duration")) || 5,
      totalMarks: questions.length * 5,
      attempts: 0,
      difficulty: val("difficulty") as MockTest["difficulty"],
      questions,
    };

    updateState((prev) => ({ ...prev, mockTests: [newTest, ...prev.mockTests] }));
    logActivity("Assessment Desk", `created mock test "${newTest.title}"`, "Mock Tests");
    onNotify(`Created mock test "${newTest.title}" with ${questions.length} question(s).`);
    setCreateOpen(false);
  };

  return (
    <div className="view-enter space-y-4">
      <div className="test-hero">
        <div className="test-hero-icon">
          <Sparkles size={22} />
        </div>
        <div>
          <p className="eyebrow">ASSESSMENT CENTRE</p>
          <h2>Small quizzes. Big confidence.</h2>
          <p>Create timed MCQ tests, get instant auto-evaluation, and track subject mastery.</p>
        </div>
        <button
          type="button"
          className="button button-primary"
          onClick={() => setCreateOpen(true)}
        >
          <Plus size={15} /> Create mock test
        </button>
      </div>

      <div className="segmented-tabs">
        <button
          type="button"
          className={tab === "tests" ? "is-active" : ""}
          onClick={() => setTab("tests")}
        >
          Practice Tests ({state.mockTests.length})
        </button>
        <button
          type="button"
          className={tab === "leaderboard" ? "is-active" : ""}
          onClick={() => setTab("leaderboard")}
        >
          Leaderboard & Rankings
        </button>
        <button
          type="button"
          className={tab === "analytics" ? "is-active" : ""}
          onClick={() => setTab("analytics")}
        >
          Subject Reports
        </button>
      </div>

      {tab === "tests" ? (
        <div className="two-column-panels">
          <Panel>
            <div className="panel-heading">
              <div>
                <p className="eyebrow">READY TO TAKE</p>
                <h2>Available mock tests</h2>
              </div>
              <StatusPill status={`${state.mockTests.length} active`} />
            </div>
            <div className="mt-2">
              {state.mockTests.map((test) => (
                <div className="test-row" key={test.id}>
                  <span className="quiz-icon">
                    <FileText size={18} />
                  </span>
                  <div className="grow">
                    <b>{test.title}</b>
                    <p>
                      {test.subject} · {test.className} · {test.questions.length} MCQs ·{" "}
                      {test.totalMarks} marks · {test.attempts} attempts
                    </p>
                  </div>
                  <span className="test-time">
                    <Clock3 size={14} /> {test.durationMinutes}m
                  </span>
                  <button
                    type="button"
                    className="button button-primary button-small"
                    onClick={() => startTest(test)}
                  >
                    Start
                  </button>
                </div>
              ))}
            </div>
          </Panel>

          <Panel>
            <div className="panel-heading">
              <div>
                <p className="eyebrow">TOP PERFORMERS</p>
                <h2>Recent leaderboard</h2>
              </div>
              <button
                type="button"
                className="text-button"
                onClick={() => setTab("leaderboard")}
              >
                Full rankings <ArrowRight size={14} />
              </button>
            </div>
            <div className="leader-list">
              {leaderboard.slice(0, 5).map((attempt, index) => {
                const pct = Math.round(
                  (attempt.score / Math.max(1, attempt.totalMarks)) * 100,
                );
                return (
                  <div className="leader-row" key={attempt.id}>
                    <span className="leader-rank">{String(index + 1).padStart(2, "0")}</span>
                    <Avatar
                      initials={attempt.studentName
                        .split(" ")
                        .map((p) => p[0] ?? "")
                        .join("")
                        .slice(0, 2)}
                    />
                    <div className="min-w-0">
                      <b className="block truncate text-xs">{attempt.studentName}</b>
                      <span className="text-[11px] text-muted-foreground">
                        {attempt.testTitle}
                      </span>
                    </div>
                    <span className="leader-score">
                      {attempt.score}/{attempt.totalMarks} ({pct}%)
                    </span>
                    <span className="score-track">
                      <i style={{ width: `${pct}%` }} />
                    </span>
                  </div>
                );
              })}
            </div>
          </Panel>
        </div>
      ) : null}

      {tab === "leaderboard" ? (
        <Panel>
          <div className="panel-heading">
            <div>
              <p className="eyebrow">RANKINGS & PREVIOUS ATTEMPTS</p>
              <h2>Student leaderboard</h2>
            </div>
            <Award size={19} className="text-primary" />
          </div>
          <div className="table-wrap mt-3">
            <table>
              <thead>
                <tr>
                  <th>RANK</th>
                  <th>STUDENT</th>
                  <th>ASSESSMENT</th>
                  <th>SUBJECT</th>
                  <th>SCORE</th>
                  <th>TIME TAKEN</th>
                  <th>COMPLETED</th>
                </tr>
              </thead>
              <tbody>
                {leaderboard.map((att, idx) => {
                  const pct = Math.round((att.score / Math.max(1, att.totalMarks)) * 100);
                  return (
                    <tr key={att.id}>
                      <td>
                        <b>#{idx + 1}</b>
                      </td>
                      <td>
                        <b>{att.studentName}</b>
                      </td>
                      <td>{att.testTitle}</td>
                      <td>{att.subject}</td>
                      <td>
                        <StatusPill status={`${att.score}/${att.totalMarks} (${pct}%)`} />
                      </td>
                      <td className="muted-cell">
                        {Math.floor(att.timeSpentSeconds / 60)}m {att.timeSpentSeconds % 60}s
                      </td>
                      <td className="muted-cell">{att.completedAt}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Panel>
      ) : null}

      {tab === "analytics" ? (
        <Panel>
          <div className="panel-heading">
            <div>
              <p className="eyebrow">SUBJECT PERFORMANCE</p>
              <h2>Average score by subject (%)</h2>
            </div>
          </div>
          <div className="chart-box-tall">
            {isClient ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={subjectReport} barSize={32}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e7e6ef" />
                  <XAxis dataKey="subject" axisLine={false} tickLine={false} fontSize={11} />
                  <YAxis axisLine={false} tickLine={false} fontSize={11} unit="%" domain={[0, 100]} />
                  <Tooltip
                    formatter={(value) => `${Number(value ?? 0)}%`}
                    contentStyle={{ borderRadius: 10, border: "1px solid #e7e6ef", fontSize: 12 }}
                  />
                  <Bar dataKey="average" name="Avg Score %" fill="#6851d8" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="chart-skeleton" />
            )}
          </div>
        </Panel>
      ) : null}

      {activeTest ? (
        <ModalShell
          eyebrow={reviewAttempt ? "EVALUATION COMPLETE" : "TIMED MOCK EXAMINATION"}
          title={activeTest.title}
          wide
          onClose={() => {
            setActiveTest(null);
            setReviewAttempt(null);
          }}
        >
          {reviewAttempt ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-brand-tint/60 p-4">
                <div>
                  <b className="text-lg font-extrabold">
                    Score: {reviewAttempt.score} / {reviewAttempt.totalMarks} marks
                  </b>
                  <p className="text-xs text-muted-foreground">
                    {reviewAttempt.correctCount} of {reviewAttempt.totalQuestions} questions
                    correct · Completed in {Math.floor(reviewAttempt.timeSpentSeconds / 60)}m{" "}
                    {reviewAttempt.timeSpentSeconds % 60}s
                  </p>
                </div>
                <StatusPill
                  status={`${Math.round((reviewAttempt.score / Math.max(1, reviewAttempt.totalMarks)) * 100)}%`}
                />
              </div>

              <div className="space-y-3">
                {activeTest.questions.map((q, idx) => {
                  const chosen = reviewAttempt.answers[idx];
                  const isCorrect = chosen === q.correct;
                  return (
                    <div
                      key={q.id}
                      className="rounded-xl border border-border p-3.5 text-xs space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <b>
                          Q{idx + 1}. {q.question}
                        </b>
                        {isCorrect ? (
                          <CheckCircle2 size={16} className="shrink-0 text-emerald-600" />
                        ) : (
                          <XCircle size={16} className="shrink-0 text-rose-500" />
                        )}
                      </div>
                      <p className="text-muted-foreground">
                        Your answer:{" "}
                        <b>{chosen !== undefined ? q.options[chosen] : "Not answered"}</b> ·
                        Correct: <b className="text-emerald-700">{q.options[q.correct]}</b>
                      </p>
                      <p className="rounded bg-muted/60 px-2.5 py-1.5 text-[11px] text-muted-foreground">
                        {q.explanation}
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="modal-footer">
                <span />
                <div>
                  <button
                    type="button"
                    className="button button-primary"
                    onClick={() => {
                      setActiveTest(null);
                      setReviewAttempt(null);
                    }}
                  >
                    Back to Mock Tests
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="quiz-timer">
                <Clock3 size={16} />
                <b>
                  {String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:
                  {String(secondsLeft % 60).padStart(2, "0")}
                </b>
                <span>time remaining</span>
                <button
                  type="button"
                  className="text-button"
                  onClick={() => setPaused((p) => !p)}
                >
                  {paused ? "Resume timer" : "Pause timer"}
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {activeTest.questions.map((q, idx) => (
                  <button
                    key={q.id}
                    type="button"
                    className={`h-8 w-8 rounded-lg border text-xs font-bold ${
                      currentIdx === idx
                        ? "border-primary bg-primary text-primary-foreground"
                        : answers[idx] !== undefined
                          ? "border-primary/40 bg-brand-tint text-brand-ink"
                          : "border-border bg-card text-muted-foreground"
                    }`}
                    onClick={() => setCurrentIdx(idx)}
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>

              {(() => {
                const q = activeTest.questions[currentIdx];
                if (!q) return null;
                return (
                  <fieldset className="quiz-question">
                    <legend>
                      <span>
                        QUESTION {currentIdx + 1} OF {activeTest.questions.length} · {q.marks} MARKS
                      </span>
                      {q.question}
                    </legend>
                    <div className="quiz-options">
                      {q.options.map((opt, optIdx) => (
                        <button
                          key={opt}
                          type="button"
                          className={`quiz-option ${
                            answers[currentIdx] === optIdx ? "quiz-option-selected" : ""
                          }`}
                          onClick={() =>
                            setAnswers((curr) => ({ ...curr, [currentIdx]: optIdx }))
                          }
                        >
                          <i>{String.fromCharCode(65 + optIdx)}</i>
                          {opt}
                        </button>
                      ))}
                    </div>
                  </fieldset>
                );
              })()}

              <div className="modal-footer">
                <span className="muted-cell">
                  {Object.keys(answers).length} of {activeTest.questions.length} answered
                </span>
                <div>
                  <button
                    type="button"
                    className="button button-secondary"
                    disabled={currentIdx === 0}
                    onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  >
                    Previous
                  </button>
                  {currentIdx < activeTest.questions.length - 1 ? (
                    <button
                      type="button"
                      className="button button-secondary"
                      onClick={() =>
                        setCurrentIdx((i) => Math.min(activeTest.questions.length - 1, i + 1))
                      }
                    >
                      Next
                    </button>
                  ) : null}
                  <button type="button" className="button button-primary" onClick={submitTest}>
                    Submit & Evaluate <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            </div>
          )}
        </ModalShell>
      ) : null}

      {createOpen ? (
        <ModalShell title="Create mock test" wide onClose={() => setCreateOpen(false)}>
          <form onSubmit={handleCreateTest}>
            <div className="modal-fields">
              <label className="span-full">
                Test title
                <input name="title" placeholder="e.g. Calculus & Kinematics Quick Check" required />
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
                Duration (minutes)
                <input name="duration" type="number" defaultValue={5} min={1} max={120} />
              </label>
              <label>
                Difficulty
                <select name="difficulty" defaultValue="Intermediate">
                  <option>Beginner</option>
                  <option>Intermediate</option>
                  <option>Advanced</option>
                </select>
              </label>
            </div>

            <div className="mt-4 space-y-3 border-t border-border pt-3">
              <div className="flex items-center justify-between">
                <b className="text-xs uppercase tracking-wider text-muted-foreground">
                  Multiple-Choice Questions ({draftQuestions.length})
                </b>
                <button
                  type="button"
                  className="text-button"
                  onClick={() =>
                    setDraftQuestions((curr) => [
                      ...curr,
                      { question: "", a: "", b: "", c: "", d: "", correct: 0 },
                    ])
                  }
                >
                  <Plus size={13} /> Add question
                </button>
              </div>
              {draftQuestions.map((dq, idx) => (
                <div key={idx} className="rounded-xl border border-border p-3 space-y-2">
                  <input
                    className="w-full rounded-lg border border-border px-2.5 py-1.5 text-xs"
                    placeholder={`Question ${idx + 1} prompt`}
                    value={dq.question}
                    onChange={(e) =>
                      setDraftQuestions((curr) =>
                        curr.map((item, i) =>
                          i === idx ? { ...item, question: e.target.value } : item,
                        ),
                      )
                    }
                    required
                  />
                  <div className="grid grid-cols-2 gap-2">
                    {(["a", "b", "c", "d"] as const).map((key, optI) => (
                      <input
                        key={key}
                        className="rounded-lg border border-border px-2.5 py-1.5 text-xs"
                        placeholder={`Option ${key.toUpperCase()}`}
                        value={dq[key]}
                        onChange={(e) =>
                          setDraftQuestions((curr) =>
                            curr.map((item, i) =>
                              i === idx ? { ...item, [key]: e.target.value } : item,
                            ),
                          )
                        }
                        required
                      />
                    ))}
                  </div>
                  <label className="flex items-center gap-2 text-xs text-muted-foreground">
                    Correct option:
                    <select
                      className="rounded border border-border px-2 py-1 text-xs"
                      value={dq.correct}
                      onChange={(e) =>
                        setDraftQuestions((curr) =>
                          curr.map((item, i) =>
                            i === idx ? { ...item, correct: Number(e.target.value) } : item,
                          ),
                        )
                      }
                    >
                      <option value={0}>Option A</option>
                      <option value={1}>Option B</option>
                      <option value={2}>Option C</option>
                      <option value={3}>Option D</option>
                    </select>
                  </label>
                </div>
              ))}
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
                  Publish test
                </button>
              </div>
            </div>
          </form>
        </ModalShell>
      ) : null}
    </div>
  );
}
