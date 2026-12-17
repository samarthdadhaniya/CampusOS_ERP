import {
  CalendarDays,
  CheckCircle2,
  Copy,
  MessageCircle,
  Plus,
  Star,
  Video,
} from "lucide-react";
import { useMemo, useState } from "react";

import { EmptyState, ModalShell, Panel, StatusPill } from "@/components/school-ui";
import { CLASS_NAMES } from "@/data/seed-school-data";
import { createClientId, useSchoolStore } from "@/hooks/use-school-store";
import type { PtmMeeting } from "@/types/school";

export function PtmView({ onNotify }: { onNotify: (msg: string) => void }) {
  const { state, updateState, logActivity, pushNotification } = useSchoolStore();
  const [tab, setTab] = useState<"upcoming" | "history">("upcoming");
  const [teacherFilter, setTeacherFilter] = useState("All teachers");
  const [statusFilter, setStatusFilter] = useState("All");
  const [bookingSlot, setBookingSlot] = useState<PtmMeeting | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [activeMeet, setActiveMeet] = useState<PtmMeeting | null>(null);
  const [feedbackSlot, setFeedbackSlot] = useState<PtmMeeting | null>(null);

  const filtered = useMemo(() => {
    return state.meetings.filter((m) => {
      if (tab === "upcoming" && m.status === "Completed") return false;
      if (tab === "history" && m.status !== "Completed" && m.status !== "Cancelled") return false;
      if (teacherFilter !== "All teachers" && m.teacher !== teacherFilter) return false;
      if (statusFilter !== "All" && m.status !== statusFilter) return false;
      return true;
    });
  }, [state.meetings, tab, teacherFilter, statusFilter]);

  const handleBookSlot = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!bookingSlot) return;
    const form = new FormData(event.currentTarget);
    const val = (k: string) => String(form.get(k) ?? "").trim();

    updateState((prev) => ({
      ...prev,
      meetings: prev.meetings.map((m) =>
        m.id === bookingSlot.id
          ? {
              ...m,
              parent: val("parent"),
              student: val("student"),
              className: val("className"),
              agenda: val("agenda") || m.agenda,
              status: "Booked",
            }
          : m,
      ),
    }));

    logActivity(val("parent"), `booked PTM slot with ${bookingSlot.teacher}`, "Parent Meetings", "mint");
    pushNotification(
      "New PTM booking confirmed",
      `${val("parent")} booked ${bookingSlot.date} · ${bookingSlot.time} with ${bookingSlot.teacher}`,
      "Parent Meetings",
      "mint",
    );
    onNotify(`PTM confirmed with ${bookingSlot.teacher} on ${bookingSlot.date}.`);
    setBookingSlot(null);
  };

  const handleCreateSlot = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const val = (k: string) => String(form.get(k) ?? "").trim();
    const slug = Math.random().toString(36).slice(2, 6);

    const newSlot: PtmMeeting = {
      id: createClientId("ptm"),
      parent: "",
      student: "",
      className: val("className"),
      teacher: val("teacher"),
      date: val("date"),
      time: val("time"),
      duration: val("duration") || "20 min",
      status: "Available",
      link: `https://meet.aster.edu/ptm-${slug}`,
      agenda: val("agenda") || "Open parent–teacher consultation slot",
      feedback: "",
      rating: 0,
    };

    updateState((prev) => ({ ...prev, meetings: [newSlot, ...prev.meetings] }));
    logActivity(newSlot.teacher, `opened a PTM slot on ${newSlot.date}`, "Parent Meetings");
    onNotify(`Opened new PTM slot for ${newSlot.teacher}.`);
    setCreateOpen(false);
  };

  const handleCompleteWithFeedback = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!feedbackSlot) return;
    const form = new FormData(event.currentTarget);
    const val = (k: string) => String(form.get(k) ?? "").trim();

    updateState((prev) => ({
      ...prev,
      meetings: prev.meetings.map((m) =>
        m.id === feedbackSlot.id
          ? {
              ...m,
              status: "Completed",
              feedback: val("feedback"),
              rating: Number(val("rating")) || 5,
            }
          : m,
      ),
    }));
    onNotify("Meeting marked completed and feedback saved.");
    setFeedbackSlot(null);
  };

  return (
    <div className="view-enter space-y-4">
      <div className="meeting-banner">
        <div className="meeting-banner-icon">
          <MessageCircle size={22} />
        </div>
        <div>
          <p className="eyebrow">ONLINE PARENT–TEACHER MEETINGS</p>
          <h2>There’s always time for a conversation.</h2>
          <p>Browse teacher availability, book virtual slots, launch meetings, and log feedback.</p>
        </div>
        <button
          type="button"
          className="button button-primary"
          onClick={() => setCreateOpen(true)}
        >
          <Plus size={15} /> Open a time slot
        </button>
      </div>

      <Panel>
        <div className="panel-heading">
          <div className="segmented-tabs">
            <button
              type="button"
              className={tab === "upcoming" ? "is-active" : ""}
              onClick={() => setTab("upcoming")}
            >
              Upcoming & Available
            </button>
            <button
              type="button"
              className={tab === "history" ? "is-active" : ""}
              onClick={() => setTab("history")}
            >
              History & Feedback
            </button>
          </div>

          <div className="toolbar-actions">
            <select
              aria-label="Filter PTM by teacher"
              value={teacherFilter}
              onChange={(e) => setTeacherFilter(e.target.value)}
            >
              <option>All teachers</option>
              {state.teachers.map((t) => (
                <option key={t.id}>{t.name}</option>
              ))}
            </select>
            <select
              aria-label="Filter PTM by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All statuses</option>
              <option value="Available">Available</option>
              <option value="Booked">Booked</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
        </div>

        {filtered.length > 0 ? (
          <div className="meeting-list">
            {filtered.map((meeting) => {
              const dayNum = meeting.date.split("-")[2] ?? "16";
              return (
                <div className="meeting-row" key={meeting.id}>
                  <div className="meeting-calendar">
                    <b>{dayNum}</b>
                    <span>DEC</span>
                  </div>
                  <div className="grow">
                    <div className="flex flex-wrap items-center gap-2">
                      <b>
                        {meeting.status === "Available"
                          ? `Available Slot · ${meeting.teacher}`
                          : `${meeting.parent} (${meeting.student})`}
                      </b>
                      <StatusPill status={meeting.status} />
                    </div>
                    <p>
                      With {meeting.teacher} · {meeting.date} · {meeting.time} ({meeting.duration})
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      Agenda: {meeting.agenda}
                    </p>
                    {meeting.feedback ? (
                      <p className="mt-1 rounded-lg bg-muted/60 px-2.5 py-1.5 text-[11px] text-foreground">
                        Feedback ({meeting.rating}/5 ★): {meeting.feedback}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {meeting.status === "Available" ? (
                      <button
                        type="button"
                        className="button button-primary button-small"
                        onClick={() => setBookingSlot(meeting)}
                      >
                        Book slot
                      </button>
                    ) : null}
                    {meeting.status === "Booked" ? (
                      <>
                        <button
                          type="button"
                          className="button button-secondary button-small"
                          onClick={() => {
                            void navigator.clipboard?.writeText(meeting.link);
                            onNotify(`Copied meeting link: ${meeting.link}`);
                          }}
                        >
                          <Copy size={13} /> Copy link
                        </button>
                        <button
                          type="button"
                          className="button button-primary button-small"
                          onClick={() => setActiveMeet(meeting)}
                        >
                          <Video size={13} /> Join call
                        </button>
                        <button
                          type="button"
                          className="button button-secondary button-small"
                          onClick={() => setFeedbackSlot(meeting)}
                        >
                          <CheckCircle2 size={13} /> Complete
                        </button>
                      </>
                    ) : null}
                    {meeting.status === "Completed" && !meeting.feedback ? (
                      <button
                        type="button"
                        className="button button-secondary button-small"
                        onClick={() => setFeedbackSlot(meeting)}
                      >
                        Add feedback
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <EmptyState
            title="No PTM sessions match"
            description="Switch tabs or open a new teacher availability slot."
          />
        )}
      </Panel>

      {bookingSlot ? (
        <ModalShell title="Book parent–teacher meeting" onClose={() => setBookingSlot(null)}>
          <form onSubmit={handleBookSlot}>
            <div className="modal-fields">
              <div className="booking-summary">
                <CalendarDays size={17} />
                <span>
                  {bookingSlot.date} · {bookingSlot.time} ({bookingSlot.duration})
                  <small>
                    Teacher: {bookingSlot.teacher} · Link: {bookingSlot.link}
                  </small>
                </span>
              </div>
              <label>
                Parent / guardian name
                <input name="parent" placeholder="e.g. Meera Das" required />
              </label>
              <label>
                Student name
                <input name="student" placeholder="e.g. Rohan Das" required />
              </label>
              <label>
                Class
                <select name="className" defaultValue={bookingSlot.className || "Grade 10A"}>
                  {CLASS_NAMES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label className="span-full">
                Discussion agenda
                <textarea
                  name="agenda"
                  rows={2}
                  defaultValue={bookingSlot.agenda}
                  placeholder="Topics to cover during the meeting…"
                />
              </label>
            </div>
            <div className="modal-footer">
              <span />
              <div>
                <button
                  type="button"
                  className="button button-secondary"
                  onClick={() => setBookingSlot(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="button button-primary">
                  Confirm booking
                </button>
              </div>
            </div>
          </form>
        </ModalShell>
      ) : null}

      {createOpen ? (
        <ModalShell title="Open PTM availability slot" onClose={() => setCreateOpen(false)}>
          <form onSubmit={handleCreateSlot}>
            <div className="modal-fields">
              <label>
                Teacher
                <select name="teacher" defaultValue={state.teachers[0]?.name ?? "Priya Menon"}>
                  {state.teachers.map((t) => (
                    <option key={t.id}>{t.name}</option>
                  ))}
                </select>
              </label>
              <label>
                Class cohort
                <select name="className" defaultValue="Grade 10A">
                  {CLASS_NAMES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label>
                Date
                <input name="date" type="date" defaultValue="2026-12-17" required />
              </label>
              <label>
                Time slot
                <input name="time" defaultValue="03:30 PM" required />
              </label>
              <label>
                Duration
                <select name="duration" defaultValue="20 min">
                  <option>15 min</option>
                  <option>20 min</option>
                  <option>30 min</option>
                </select>
              </label>
              <label className="span-full">
                Slot topic / notes
                <textarea name="agenda" rows={2} placeholder="Term II progress review…" />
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
                  Publish slot
                </button>
              </div>
            </div>
          </form>
        </ModalShell>
      ) : null}

      {activeMeet ? (
        <ModalShell
          eyebrow="VIRTUAL PTM SESSION ROOM"
          title={`${activeMeet.teacher} × ${activeMeet.parent}`}
          onClose={() => setActiveMeet(null)}
        >
          <div className="space-y-4">
            <div className="rounded-2xl border border-border bg-gradient-to-br from-brand-tint to-card p-6 text-center space-y-2">
              <Video size={38} className="mx-auto text-primary" />
              <b className="block text-sm">Connected to Aster Virtual Meet</b>
              <p className="text-xs text-muted-foreground">
                Student: {activeMeet.student} ({activeMeet.className}) · {activeMeet.date} at{" "}
                {activeMeet.time}
              </p>
              <code className="inline-block rounded-lg border border-border bg-card px-3 py-1 text-[11px] text-primary">
                {activeMeet.link}
              </code>
            </div>
            <div className="modal-footer">
              <span className="small-count">End-to-end demo call preview</span>
              <div>
                <button
                  type="button"
                  className="button button-secondary"
                  onClick={() => setActiveMeet(null)}
                >
                  Leave room
                </button>
                <button
                  type="button"
                  className="button button-primary"
                  onClick={() => {
                    const target = activeMeet;
                    setActiveMeet(null);
                    setFeedbackSlot(target);
                  }}
                >
                  End & log feedback
                </button>
              </div>
            </div>
          </div>
        </ModalShell>
      ) : null}

      {feedbackSlot ? (
        <ModalShell title="Meeting summary & feedback" onClose={() => setFeedbackSlot(null)}>
          <form onSubmit={handleCompleteWithFeedback}>
            <div className="modal-fields">
              <label>
                Session rating (1–5)
                <select name="rating" defaultValue={5}>
                  <option value={5}>5 ★ — Excellent</option>
                  <option value={4}>4 ★ — Productive</option>
                  <option value={3}>3 ★ — Good</option>
                  <option value={2}>2 ★ — Needs follow-up</option>
                </select>
              </label>
              <div className="flex items-center gap-1 text-amber-500 pt-5">
                <Star size={16} className="fill-current" />
                <span className="text-xs text-muted-foreground">Recorded on student PTM log</span>
              </div>
              <label className="span-full">
                Meeting notes & next steps
                <textarea
                  name="feedback"
                  rows={3}
                  defaultValue={feedbackSlot.feedback}
                  placeholder="Key takeaways, action items for student and guardian…"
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
                  onClick={() => setFeedbackSlot(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="button button-primary">
                  Save feedback
                </button>
              </div>
            </div>
          </form>
        </ModalShell>
      ) : null}
    </div>
  );
}
