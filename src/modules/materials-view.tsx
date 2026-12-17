import {
  ArrowDownToLine,
  Bookmark,
  BookOpen,
  Eye,
  FileText,
  PlayCircle,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";

import { ConfirmDialog, EmptyState, ModalShell, Panel, StatusPill } from "@/components/school-ui";
import { SUBJECTS } from "@/data/seed-school-data";
import { createClientId, useSchoolStore } from "@/hooks/use-school-store";
import { downloadTextFile } from "@/lib/school-demo-rules";
import type { StudyMaterial } from "@/types/school";

const CATEGORIES = ["All", "PDF", "Video", "Notes", "Worksheet", "Document"] as const;

export function MaterialsView({ onNotify }: { onNotify: (msg: string) => void }) {
  const { state, updateState, logActivity } = useSchoolStore();
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<(typeof CATEGORIES)[number]>("All");
  const [subjectFilter, setSubjectFilter] = useState("All subjects");
  const [classFilter, setClassFilter] = useState("All classes");
  const [sortBy, setSortBy] = useState<"recent" | "popular" | "bookmarked">("recent");
  const [previewItem, setPreviewItem] = useState<StudyMaterial | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<StudyMaterial | null>(null);

  const popularTop = useMemo(
    () => [...state.materials].sort((a, b) => b.views + b.downloads - (a.views + a.downloads)).slice(0, 3),
    [state.materials],
  );

  const filtered = useMemo(() => {
    const base = state.materials.filter((m) => {
      if (categoryFilter !== "All" && m.category !== categoryFilter) return false;
      if (subjectFilter !== "All subjects" && m.subject !== subjectFilter) return false;
      if (classFilter !== "All classes" && m.className !== classFilter) return false;
      if (sortBy === "bookmarked" && !m.bookmarked) return false;
      return `${m.title} ${m.subject} ${m.category} ${m.author}`
        .toLowerCase()
        .includes(query.toLowerCase());
    });
    if (sortBy === "popular") {
      return [...base].sort((a, b) => b.views + b.downloads - (a.views + a.downloads));
    }
    return base;
  }, [state.materials, categoryFilter, subjectFilter, classFilter, sortBy, query]);

  const openPreview = (item: StudyMaterial) => {
    updateState((prev) => ({
      ...prev,
      materials: prev.materials.map((m) =>
        m.id === item.id ? { ...m, views: m.views + 1 } : m,
      ),
    }));
    setPreviewItem({ ...item, views: item.views + 1 });
  };

  const downloadMaterial = (item: StudyMaterial) => {
    updateState((prev) => ({
      ...prev,
      materials: prev.materials.map((m) =>
        m.id === item.id ? { ...m, downloads: m.downloads + 1 } : m,
      ),
    }));
    downloadTextFile(
      `${item.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.txt`,
      `${item.title}\n${item.subject} · ${item.className} · By ${item.author}\n\nSummary:\n${item.summary}\n\nChapters:\n${item.chapters.map((c, i) => `${i + 1}. ${c}`).join("\n")}`,
    );
    onNotify(`Downloaded "${item.title}".`);
  };

  const toggleBookmark = (item: StudyMaterial) => {
    updateState((prev) => ({
      ...prev,
      materials: prev.materials.map((m) =>
        m.id === item.id ? { ...m, bookmarked: !m.bookmarked } : m,
      ),
    }));
    onNotify(item.bookmarked ? "Removed bookmark." : `Bookmarked "${item.title}".`);
  };

  const handleUpload = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const val = (k: string) => String(form.get(k) ?? "").trim();
    const file = form.get("file");
    const fileName = file instanceof File ? file.name : "";
    const title = val("title") || fileName.replace(/\.[^.]+$/, "");
    if (!title) return;

    const newItem: StudyMaterial = {
      id: createClientId("mat"),
      title,
      subject: val("subject"),
      className: val("className"),
      category: val("category") as StudyMaterial["category"],
      size: file instanceof File && file.size > 0 ? `${Math.max(1, Math.round(file.size / 1024))} KB` : "1.8 MB",
      added: "Just now",
      views: 1,
      downloads: 0,
      bookmarked: false,
      author: "Alex Morgan",
      summary: val("summary") || "Newly uploaded classroom study resource.",
      chapters: ["Core Concepts", "Worked Examples", "Revision Checklist"],
    };

    updateState((prev) => ({ ...prev, materials: [newItem, ...prev.materials] }));
    logActivity("Alex Morgan", `uploaded "${newItem.title}" to Study Materials`, "Study Materials", "mint");
    onNotify(`Added "${newItem.title}" to the digital library.`);
    setUploadOpen(false);
  };

  const confirmDelete = (item: StudyMaterial) => {
    updateState((prev) => ({
      ...prev,
      materials: prev.materials.filter((m) => m.id !== item.id),
    }));
    onNotify(`Removed "${item.title}".`);
    setDeleteTarget(null);
  };

  return (
    <div className="view-enter space-y-4">
      <div className="resource-feature">
        <div className="resource-feature-icon">
          <BookOpen size={21} />
        </div>
        <div>
          <p className="eyebrow">DIGITAL LEARNING LIBRARY</p>
          <h2>Good resources make great lessons.</h2>
          <p>Browse notes, videos, PDFs, and worksheets organised by grade and subject.</p>
        </div>
        <button
          type="button"
          className="button button-primary"
          onClick={() => setUploadOpen(true)}
        >
          <Plus size={15} /> Upload resource
        </button>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        {popularTop.map((item) => (
          <button
            key={item.id}
            type="button"
            className="flex items-start gap-3 rounded-2xl border border-border bg-card p-3.5 text-left transition hover:border-primary/40 hover:shadow-sm"
            onClick={() => openPreview(item)}
          >
            <span className="file-tile">
              {item.category === "Video" ? <PlayCircle size={17} /> : <Sparkles size={16} />}
            </span>
            <div className="min-w-0 flex-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
                Popular · {item.category}
              </span>
              <b className="mt-0.5 block truncate text-xs">{item.title}</b>
              <span className="mt-1 block text-[11px] text-muted-foreground">
                {item.views} views · {item.downloads} downloads
              </span>
            </div>
          </button>
        ))}
      </div>

      <Panel>
        <div className="panel-heading">
          <div>
            <p className="eyebrow">ALL MATERIALS</p>
            <h2>Centralized learning repository</h2>
          </div>
          <div className="segmented-tabs">
            <button
              type="button"
              className={sortBy === "recent" ? "is-active" : ""}
              onClick={() => setSortBy("recent")}
            >
              Recently added
            </button>
            <button
              type="button"
              className={sortBy === "popular" ? "is-active" : ""}
              onClick={() => setSortBy("popular")}
            >
              Popular
            </button>
            <button
              type="button"
              className={sortBy === "bookmarked" ? "is-active" : ""}
              onClick={() => setSortBy("bookmarked")}
            >
              Bookmarked
            </button>
          </div>
        </div>

        <div className="day-tabs">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={categoryFilter === cat ? "active" : ""}
              onClick={() => setCategoryFilter(cat)}
            >
              {cat}
              <span>
                {cat === "All"
                  ? state.materials.length
                  : state.materials.filter((m) => m.category === cat).length}
              </span>
            </button>
          ))}
        </div>

        <div className="table-toolbar">
          <label className="search-control">
            <Search size={16} />
            <input
              aria-label="Search learning materials"
              placeholder="Search titles, subjects, or authors…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <select
            aria-label="Filter material subject"
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
          >
            <option>All subjects</option>
            {SUBJECTS.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <select
            aria-label="Filter material class"
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
          >
            <option>All classes</option>
            {["Grade 8", "Grade 9", "Grade 10", "Grade 12"].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <span className="table-count">{filtered.length} resources</span>
        </div>

        {filtered.length > 0 ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>RESOURCE</th>
                  <th>SUBJECT</th>
                  <th>CLASS</th>
                  <th>CATEGORY</th>
                  <th>ENGAGEMENT</th>
                  <th className="align-right">ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className="person-cell">
                        <span className="file-tile">
                          {item.category === "Video" ? (
                            <PlayCircle size={17} />
                          ) : (
                            <FileText size={17} />
                          )}
                        </span>
                        <div>
                          <b>{item.title}</b>
                          <small>
                            {item.size} · {item.added} · {item.author}
                          </small>
                        </div>
                      </div>
                    </td>
                    <td>{item.subject}</td>
                    <td>{item.className}</td>
                    <td>
                      <StatusPill status={item.category} />
                    </td>
                    <td className="muted-cell">
                      {item.views} views · {item.downloads} dl
                    </td>
                    <td>
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          className="icon-button"
                          aria-label={`Preview ${item.title}`}
                          onClick={() => openPreview(item)}
                        >
                          <Eye size={15} />
                        </button>
                        <button
                          type="button"
                          className="icon-button"
                          aria-label={`Bookmark ${item.title}`}
                          onClick={() => toggleBookmark(item)}
                        >
                          <Bookmark
                            size={15}
                            className={item.bookmarked ? "fill-primary text-primary" : ""}
                          />
                        </button>
                        <button
                          type="button"
                          className="icon-button"
                          aria-label={`Download ${item.title}`}
                          onClick={() => downloadMaterial(item)}
                        >
                          <ArrowDownToLine size={15} />
                        </button>
                        <button
                          type="button"
                          className="icon-button"
                          aria-label={`Delete ${item.title}`}
                          onClick={() => setDeleteTarget(item)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="No study materials match"
            description="Try a different category or upload a new resource."
          />
        )}
      </Panel>

      {previewItem ? (
        <ModalShell
          eyebrow={`${previewItem.subject} · ${previewItem.className} · ${previewItem.category}`}
          title={previewItem.title}
          wide
          onClose={() => setPreviewItem(null)}
        >
          <div className="space-y-4">
            {previewItem.category === "Video" ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-gradient-to-br from-brand-tint to-card p-8 text-center">
                <PlayCircle size={44} className="text-primary" />
                <b className="mt-2 text-sm">Video Lesson Preview ({previewItem.size})</b>
                <span className="mt-1 text-xs text-muted-foreground">
                  Instructor: {previewItem.author} · HD Lecture Module
                </span>
              </div>
            ) : null}
            <div className="rounded-xl border border-border bg-muted/40 p-4">
              <b className="text-xs uppercase tracking-wider text-muted-foreground">Overview</b>
              <p className="mt-1.5 text-sm leading-relaxed text-foreground">
                {previewItem.summary}
              </p>
            </div>
            <div>
              <b className="text-xs uppercase tracking-wider text-muted-foreground">
                Included Topics / Chapters
              </b>
              <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                {previewItem.chapters.map((ch, idx) => (
                  <li
                    key={ch}
                    className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs"
                  >
                    <span className="grid h-5 w-5 place-items-center rounded bg-brand-tint text-[10px] font-bold text-primary">
                      {idx + 1}
                    </span>
                    {ch}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="modal-footer">
            <span className="small-count">
              {previewItem.views} views · {previewItem.downloads} downloads
            </span>
            <div>
              <button
                type="button"
                className="button button-secondary"
                onClick={() => setPreviewItem(null)}
              >
                Close
              </button>
              <button
                type="button"
                className="button button-primary"
                onClick={() => downloadMaterial(previewItem)}
              >
                <ArrowDownToLine size={14} /> Download resource
              </button>
            </div>
          </div>
        </ModalShell>
      ) : null}

      {uploadOpen ? (
        <ModalShell title="Upload study material" onClose={() => setUploadOpen(false)}>
          <form onSubmit={handleUpload}>
            <div className="modal-fields">
              <label className="span-full">
                Resource title
                <input name="title" placeholder="e.g. Calculus Derivatives Guide" required />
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
                Category
                <select name="category" defaultValue="PDF">
                  <option value="PDF">PDF</option>
                  <option value="Video">Video</option>
                  <option value="Notes">Notes</option>
                  <option value="Worksheet">Worksheet</option>
                  <option value="Document">Document</option>
                </select>
              </label>
              <label>
                Attach file
                <input name="file" type="file" accept=".pdf,.doc,.docx,.txt,.mp4" />
              </label>
              <label className="span-full">
                Summary
                <textarea
                  name="summary"
                  rows={3}
                  placeholder="Briefly describe what students will learn from this material…"
                />
              </label>
            </div>
            <div className="modal-footer">
              <span />
              <div>
                <button
                  type="button"
                  className="button button-secondary"
                  onClick={() => setUploadOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="button button-primary">
                  Publish resource
                </button>
              </div>
            </div>
          </form>
        </ModalShell>
      ) : null}

      {deleteTarget ? (
        <ConfirmDialog
          title="Remove study material?"
          message={`Delete "${deleteTarget.title}" from the centralized learning library?`}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => confirmDelete(deleteTarget)}
        />
      ) : null}
    </div>
  );
}
