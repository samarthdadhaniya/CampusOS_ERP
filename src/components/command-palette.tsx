import { ArrowRight, BookOpen, FileText, Search, ShieldCheck, UserRound, UsersRound } from "lucide-react";
import { useMemo, useState } from "react";

import { ModalShell } from "@/components/school-ui";
import { useSchoolStore } from "@/hooks/use-school-store";
import { VIEWS, type UserRole, type View } from "@/types/school";

export function CommandPalette({
  open,
  onClose,
  onNavigate,
  onResetDemo,
}: {
  open: boolean;
  onClose: () => void;
  onNavigate: (view: View) => void;
  onResetDemo: () => void;
}) {
  const { state, updateState } = useSchoolStore();
  const [query, setQuery] = useState("");

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const viewHits = VIEWS.filter((v) => v.toLowerCase().includes(q)).slice(0, 6);
    const studentHits = q
      ? state.students
          .filter((s) => `${s.name} ${s.className}`.toLowerCase().includes(q))
          .slice(0, 4)
      : [];
    const teacherHits = q
      ? state.teachers
          .filter((t) => `${t.name} ${t.subjects}`.toLowerCase().includes(q))
          .slice(0, 3)
      : [];
    const paperHits = q
      ? state.papers
          .filter((p) => `${p.title} ${p.board}`.toLowerCase().includes(q))
          .slice(0, 3)
      : [];
    const materialHits = q
      ? state.materials
          .filter((m) => `${m.title} ${m.subject}`.toLowerCase().includes(q))
          .slice(0, 3)
      : [];
    return { viewHits, studentHits, teacherHits, paperHits, materialHits };
  }, [query, state.students, state.teachers, state.papers, state.materials]);

  if (!open) return null;

  const jump = (view: View) => {
    setQuery("");
    onNavigate(view);
    onClose();
  };

  return (
    <ModalShell eyebrow="COMMAND PALETTE · ⌘K" title="Quick jump & search" onClose={onClose}>
      <div className="space-y-4">
        <label className="search-control w-full" style={{ width: "100%" }}>
          <Search size={16} />
          <input
            autoFocus
            aria-label="Command palette search"
            placeholder="Jump to a module, student, teacher, paper, or role…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>

        <div className="max-h-80 space-y-3 overflow-y-auto pr-1">
          <div>
            <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Modules
            </p>
            <div className="grid gap-1 sm:grid-cols-2">
              {results.viewHits.map((view) => (
                <button
                  key={view}
                  type="button"
                  className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-left text-xs font-medium hover:border-primary/40 hover:bg-brand-tint/40"
                  onClick={() => jump(view)}
                >
                  <span>{view}</span>
                  <ArrowRight size={13} className="text-muted-foreground" />
                </button>
              ))}
            </div>
          </div>

          {results.studentHits.length > 0 ? (
            <div>
              <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Students
              </p>
              <div className="space-y-1">
                {results.studentHits.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs hover:bg-muted"
                    onClick={() => jump("Students")}
                  >
                    <UsersRound size={14} className="text-primary" />
                    <b>{s.name}</b>
                    <span className="text-muted-foreground">· {s.className}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {results.teacherHits.length > 0 ? (
            <div>
              <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Teachers
              </p>
              <div className="space-y-1">
                {results.teacherHits.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs hover:bg-muted"
                    onClick={() => jump("Teachers")}
                  >
                    <UserRound size={14} className="text-primary" />
                    <b>{t.name}</b>
                    <span className="text-muted-foreground">· {t.subjects}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {results.paperHits.length > 0 ? (
            <div>
              <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Question Papers
              </p>
              <div className="space-y-1">
                {results.paperHits.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs hover:bg-muted"
                    onClick={() => jump("Exam Papers")}
                  >
                    <FileText size={14} className="text-primary" />
                    <b>{p.title}</b>
                    <span className="text-muted-foreground">· {p.board} {p.year}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {results.materialHits.length > 0 ? (
            <div>
              <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Study Materials
              </p>
              <div className="space-y-1">
                {results.materialHits.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs hover:bg-muted"
                    onClick={() => jump("Study Materials")}
                  >
                    <BookOpen size={14} className="text-primary" />
                    <b>{m.title}</b>
                    <span className="text-muted-foreground">· {m.category}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <div className="border-t border-border pt-2.5">
            <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Switch Role Preview & Demo Utilities
            </p>
            <div className="flex flex-wrap gap-1.5">
              {(["Admin", "Teacher", "Student", "Parent"] as UserRole[]).map((role) => (
                <button
                  key={role}
                  type="button"
                  className={`button button-small ${
                    state.activeRole === role ? "button-primary" : "button-secondary"
                  }`}
                  onClick={() => {
                    updateState((prev) => ({ ...prev, activeRole: role }));
                    onClose();
                  }}
                >
                  <ShieldCheck size={12} /> {role}
                </button>
              ))}
              <button
                type="button"
                className="button button-secondary button-small ml-auto"
                onClick={() => {
                  onResetDemo();
                  onClose();
                }}
              >
                Reset demo data
              </button>
            </div>
          </div>
        </div>
      </div>
    </ModalShell>
  );
}
