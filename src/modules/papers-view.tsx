import { ArrowDownToLine, Eye, FileText, Plus, Search } from "lucide-react";
import { useMemo, useState } from "react";

import { EmptyState, ModalShell, Panel, StatusPill } from "@/components/school-ui";
import { BOARDS, SUBJECTS } from "@/data/seed-school-data";
import { createClientId, useSchoolStore } from "@/hooks/use-school-store";
import { downloadTextFile } from "@/lib/school-demo-rules";
import type { ExamPaper } from "@/types/school";

export function PapersView({ onNotify }: { onNotify: (msg: string) => void }) {
  const { state, updateState, logActivity } = useSchoolStore();
  const [query, setQuery] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("All subjects");
  const [classFilter, setClassFilter] = useState("All classes");
  const [boardFilter, setBoardFilter] = useState("All boards");
  const [yearFilter, setYearFilter] = useState("All years");
  const [groupBy, setGroupBy] = useState<"all" | "year" | "examType">("all");
  const [previewPaper, setPreviewPaper] = useState<ExamPaper | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const years = useMemo(
    () => Array.from(new Set(state.papers.map((p) => p.year))).sort().reverse(),
    [state.papers],
  );

  const filtered = useMemo(() => {
    return state.papers.filter((paper) => {
      if (classFilter !== "All classes" && paper.className !== classFilter) return false;
      if (subjectFilter !== "All subjects" && paper.subject !== subjectFilter) return false;
      if (boardFilter !== "All boards" && paper.board !== boardFilter) return false;
      if (yearFilter !== "All years" && paper.year !== yearFilter) return false;
      return `${paper.title} ${paper.subject} ${paper.board} ${paper.year} ${paper.examType}`
        .toLowerCase()
        .includes(query.toLowerCase());
    });
  }, [state.papers, classFilter, subjectFilter, boardFilter, yearFilter, query]);

  const grouped = useMemo(() => {
    if (groupBy === "all") return [["All Papers", filtered] as const];
    const map = new Map<string, ExamPaper[]>();
    for (const paper of filtered) {
      const key = groupBy === "year" ? `Academic Year ${paper.year}` : paper.examType;
      const list = map.get(key) ?? [];
      list.push(paper);
      map.set(key, list);
    }
    return Array.from(map.entries());
  }, [filtered, groupBy]);

  const exportPaper = (paper: ExamPaper) => {
    const content = [
      `ASTER ACADEMY · PREVIOUS YEAR QUESTION PAPER`,
      `${paper.title} (${paper.board} · ${paper.className} · ${paper.year})`,
      `Examination: ${paper.examType} | Duration: ${paper.duration} | Max Marks: ${paper.maxMarks}`,
      "",
      ...paper.sections.flatMap((sec) => [
        `--- ${sec.title} (${sec.marks} marks) ---`,
        ...sec.questions,
        "",
      ]),
    ].join("\n");
    downloadTextFile(
      `${paper.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${paper.year}.txt`,
      content,
    );
    onNotify(`Downloaded "${paper.title}" (${paper.year}).`);
  };

  const handleAddPaper = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const val = (k: string) => String(form.get(k) ?? "").trim();
    const subject = val("subject");
    const examType = val("examType") as ExamPaper["examType"];
    const newPaper: ExamPaper = {
      id: createClientId("qp"),
      title: val("title") || `${subject} — ${examType}`,
      subject,
      className: val("className"),
      board: val("board") as ExamPaper["board"],
      year: val("year"),
      examType,
      pages: Number(val("pages")) || 12,
      duration: val("duration") || "3 hours",
      maxMarks: Number(val("maxMarks")) || 80,
      sections: [
        {
          title: "Section A · Core Questions",
          marks: Number(val("maxMarks")) || 80,
          questions: [
            val("sampleQuestion") ||
              "1. Answer all compulsory questions from this section with clear workings.",
          ],
        },
      ],
    };
    updateState((prev) => ({ ...prev, papers: [newPaper, ...prev.papers] }));
    logActivity("Exam Archive", `uploaded ${newPaper.title} (${newPaper.year})`, "Exam Papers");
    onNotify(`Added "${newPaper.title}" to the question paper archive.`);
    setAddOpen(false);
  };

  return (
    <div className="view-enter space-y-4">
      <Panel>
        <div className="panel-heading">
          <div>
            <p className="eyebrow">PRACTICE ARCHIVE</p>
            <h2>Previous year question papers</h2>
          </div>
          <div className="toolbar-actions">
            <div className="segmented-tabs">
              <button
                type="button"
                className={groupBy === "all" ? "is-active" : ""}
                onClick={() => setGroupBy("all")}
              >
                All
              </button>
              <button
                type="button"
                className={groupBy === "year" ? "is-active" : ""}
                onClick={() => setGroupBy("year")}
              >
                By Year
              </button>
              <button
                type="button"
                className={groupBy === "examType" ? "is-active" : ""}
                onClick={() => setGroupBy("examType")}
              >
                By Exam
              </button>
            </div>
            <button
              type="button"
              className="button button-primary"
              onClick={() => setAddOpen(true)}
            >
              <Plus size={15} /> Upload paper
            </button>
          </div>
        </div>

        <div className="table-toolbar">
          <label className="search-control">
            <Search size={16} />
            <input
              aria-label="Search papers"
              placeholder="Search title, board, or year…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <select
            aria-label="Filter paper class"
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
          >
            <option>All classes</option>
            {["Grade 8", "Grade 9", "Grade 10", "Grade 12"].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <select
            aria-label="Filter paper subject"
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
          >
            <option>All subjects</option>
            {SUBJECTS.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <select
            aria-label="Filter paper board"
            value={boardFilter}
            onChange={(e) => setBoardFilter(e.target.value)}
          >
            <option>All boards</option>
            {BOARDS.map((b) => (
              <option key={b}>{b}</option>
            ))}
          </select>
          <select
            aria-label="Filter paper year"
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
          >
            <option>All years</option>
            {years.map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
        </div>

        {filtered.length > 0 ? (
          <div className="space-y-6">
            {grouped.map(([groupLabel, items]) => (
              <div key={groupLabel}>
                {groupBy !== "all" ? (
                  <div className="mb-2 flex items-center justify-between border-b border-border pb-2">
                    <h3 className="text-sm font-bold">{groupLabel}</h3>
                    <span className="small-count">{items.length} papers</span>
                  </div>
                ) : null}
                <div className="resource-grid">
                  {items.map((paper) => (
                    <article className="resource-card" key={paper.id}>
                      <div className="resource-cover">
                        <span>
                          <FileText size={21} />
                        </span>
                        <small>
                          {paper.board} · {paper.year}
                        </small>
                        <div className="cover-lines">
                          <i />
                          <i />
                          <i />
                        </div>
                      </div>
                      <div className="resource-card-body">
                        <div className="flex items-center justify-between gap-2">
                          <span className="resource-type">{paper.examType}</span>
                          <span className="text-[11px] font-semibold text-muted-foreground">
                            {paper.maxMarks} marks
                          </span>
                        </div>
                        <h3>{paper.title}</h3>
                        <p>
                          {paper.className} · {paper.duration} · {paper.pages} pages
                        </p>
                        <div className="resource-card-actions">
                          <button
                            type="button"
                            className="button button-secondary button-small"
                            onClick={() => setPreviewPaper(paper)}
                          >
                            <Eye size={13} /> Preview
                          </button>
                          <button
                            type="button"
                            className="button button-primary button-small"
                            onClick={() => exportPaper(paper)}
                          >
                            <ArrowDownToLine size={13} /> Download
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            title="No question papers found"
            description="Try clearing a board, subject, or year filter."
          />
        )}
      </Panel>

      {previewPaper ? (
        <ModalShell
          eyebrow={`${previewPaper.board} · ${previewPaper.year} · ${previewPaper.examType.toUpperCase()}`}
          title={previewPaper.title}
          wide
          onClose={() => setPreviewPaper(null)}
        >
          <div className="paper-preview space-y-4">
            <div className="paper-preview-head">
              <span className="file-tile">
                <FileText size={20} />
              </span>
              <div className="flex-1">
                <b>
                  {previewPaper.className} · {previewPaper.subject}
                </b>
                <span>
                  Duration: {previewPaper.duration} · Max Marks: {previewPaper.maxMarks} ·{" "}
                  {previewPaper.pages} pages
                </span>
              </div>
              <StatusPill status={previewPaper.board} />
            </div>
            {previewPaper.sections.map((section) => (
              <div key={section.title} className="rounded-xl border border-border bg-card p-3.5">
                <div className="mb-2 flex items-center justify-between">
                  <b className="text-xs text-primary">{section.title}</b>
                  <span className="text-[11px] font-semibold text-muted-foreground">
                    {section.marks} Marks
                  </span>
                </div>
                <ul className="space-y-2 text-xs leading-relaxed text-foreground">
                  {section.questions.map((q) => (
                    <li key={q}>{q}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="modal-footer">
            <span className="small-count">Formatted practice paper preview</span>
            <div>
              <button
                type="button"
                className="button button-secondary"
                onClick={() => setPreviewPaper(null)}
              >
                Close
              </button>
              <button
                type="button"
                className="button button-primary"
                onClick={() => exportPaper(previewPaper)}
              >
                <ArrowDownToLine size={14} /> Download paper
              </button>
            </div>
          </div>
        </ModalShell>
      ) : null}

      {addOpen ? (
        <ModalShell title="Upload previous year paper" onClose={() => setAddOpen(false)}>
          <form onSubmit={handleAddPaper}>
            <div className="modal-fields">
              <label className="span-full">
                Paper title
                <input
                  name="title"
                  placeholder="e.g. Mathematics — Pre-Board Set A"
                  required
                />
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
                <select name="className" defaultValue="Grade 10">
                  {["Grade 8", "Grade 9", "Grade 10", "Grade 12"].map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label>
                Board
                <select name="board" defaultValue="CBSE">
                  {BOARDS.map((b) => (
                    <option key={b}>{b}</option>
                  ))}
                </select>
              </label>
              <label>
                Academic year
                <input name="year" defaultValue="2025" required />
              </label>
              <label>
                Exam type
                <select name="examType" defaultValue="Term II">
                  <option>Term I</option>
                  <option>Term II</option>
                  <option>Annual</option>
                  <option>Mid-year</option>
                  <option>Board Practice</option>
                </select>
              </label>
              <label>
                Max marks
                <input name="maxMarks" type="number" defaultValue={80} min={10} max={200} />
              </label>
              <label className="span-full">
                Sample Section A question
                <textarea
                  name="sampleQuestion"
                  rows={2}
                  placeholder="1. Enter a key sample question for quick preview…"
                />
              </label>
            </div>
            <div className="modal-footer">
              <span />
              <div>
                <button
                  type="button"
                  className="button button-secondary"
                  onClick={() => setAddOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="button button-primary">
                  Save to archive
                </button>
              </div>
            </div>
          </form>
        </ModalShell>
      ) : null}
    </div>
  );
}
