import {
  Bell,
  CalendarDays,
  MapPin,
  Pin,
  Plus,
  Search,
  Send,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";

import {
  Avatar,
  ConfirmDialog,
  EmptyState,
  ModalShell,
  Panel,
  StatusPill,
} from "@/components/school-ui";
import { createClientId, useSchoolStore } from "@/hooks/use-school-store";
import { getInitials } from "@/lib/school-demo-rules";
import type { Announcement, CalendarEvent, ConversationThread } from "@/types/school";

const DEC_DAYS = Array.from({ length: 31 }, (_, i) => {
  const day = i + 1;
  return { day, iso: `2026-12-${String(day).padStart(2, "0")}` };
});

export function AnnouncementsView({ onNotify }: { onNotify: (msg: string) => void }) {
  const { state, updateState, logActivity, pushNotification } = useSchoolStore();
  const [audienceFilter, setAudienceFilter] = useState("All");
  const [query, setQuery] = useState("");
  const [reading, setReading] = useState<Announcement | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Announcement | null>(null);

  const filtered = useMemo(
    () =>
      state.announcements.filter(
        (a) =>
          (audienceFilter === "All" || a.audience === audienceFilter) &&
          `${a.title} ${a.body} ${a.category}`.toLowerCase().includes(query.toLowerCase()),
      ),
    [state.announcements, audienceFilter, query],
  );

  const togglePublish = (item: Announcement) => {
    const nextStatus = item.status === "Published" ? "Draft" : "Published";
    updateState((prev) => ({
      ...prev,
      announcements: prev.announcements.map((a) =>
        a.id === item.id ? { ...a, status: nextStatus } : a,
      ),
    }));
    onNotify(`"${item.title}" moved to ${nextStatus}.`);
  };

  const togglePin = (item: Announcement) => {
    updateState((prev) => ({
      ...prev,
      announcements: prev.announcements.map((a) =>
        a.id === item.id ? { ...a, pinned: !a.pinned } : a,
      ),
    }));
    onNotify(item.pinned ? "Announcement unpinned." : "Announcement pinned to Dashboard.");
  };

  const handleCreate = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const val = (k: string) => String(form.get(k) ?? "").trim();
    const item: Announcement = {
      id: createClientId("ann"),
      title: val("title"),
      body: val("body"),
      audience: val("audience") as Announcement["audience"],
      category: val("category") as Announcement["category"],
      author: "Alex Morgan",
      date: "Just now",
      status: val("status") as Announcement["status"],
      pinned: form.get("pinned") === "on",
    };
    updateState((prev) => ({ ...prev, announcements: [item, ...prev.announcements] }));
    if (item.status === "Published") {
      pushNotification(item.title, `Shared with ${item.audience}`, "Announcements", "violet");
      logActivity("Alex Morgan", `published "${item.title}"`, "Announcements");
    }
    onNotify(`Saved announcement "${item.title}".`);
    setCreateOpen(false);
  };

  return (
    <div className="view-enter space-y-4">
      <Panel>
        <div className="panel-heading">
          <div>
            <p className="eyebrow">SCHOOL-WIDE UPDATES</p>
            <h2>Announcements & alerts</h2>
          </div>
          <button
            type="button"
            className="button button-primary"
            onClick={() => setCreateOpen(true)}
          >
            <Plus size={15} /> Write announcement
          </button>
        </div>

        <div className="table-toolbar">
          <label className="search-control">
            <Search size={16} />
            <input
              aria-label="Search announcements"
              placeholder="Search announcements…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <select
            aria-label="Filter by audience"
            value={audienceFilter}
            onChange={(e) => setAudienceFilter(e.target.value)}
          >
            <option value="All">All audiences</option>
            <option value="All School">All School</option>
            <option value="Parents">Parents</option>
            <option value="Teachers">Teachers</option>
            <option value="Grades 8–12">Grades 8–12</option>
          </select>
        </div>

        {filtered.length > 0 ? (
          <div className="space-y-3">
            {filtered.map((item) => (
              <article
                key={item.id}
                className="rounded-2xl border border-border p-4 transition hover:border-primary/30"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-start gap-3">
                    <span className="file-tile">
                      <Bell size={17} />
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <b className="text-sm">{item.title}</b>
                        <StatusPill status={item.status} />
                        <StatusPill status={item.category} />
                        {item.pinned ? <StatusPill status="Pinned" /> : null}
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {item.audience} · By {item.author} · {item.date}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      className="icon-button"
                      aria-label="Pin announcement"
                      onClick={() => togglePin(item)}
                    >
                      <Pin size={14} className={item.pinned ? "text-primary" : ""} />
                    </button>
                    <button
                      type="button"
                      className="button button-secondary button-small"
                      onClick={() => setReading(item)}
                    >
                      Read
                    </button>
                    <button
                      type="button"
                      className="button button-secondary button-small"
                      onClick={() => togglePublish(item)}
                    >
                      {item.status === "Published" ? "Unpublish" : "Publish"}
                    </button>
                    <button
                      type="button"
                      className="icon-button"
                      aria-label={`Delete ${item.title}`}
                      onClick={() => setDeleteTarget(item)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground">
                  {item.body}
                </p>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState
            title="No announcements match"
            description="Write a new school-wide announcement or change filters."
          />
        )}
      </Panel>

      {reading ? (
        <ModalShell
          eyebrow={`${reading.audience} · ${reading.category}`}
          title={reading.title}
          onClose={() => setReading(null)}
        >
          <p className="text-sm leading-relaxed text-foreground">{reading.body}</p>
          <div className="modal-footer">
            <span className="small-count">
              Shared by {reading.author} · {reading.date}
            </span>
            <button
              type="button"
              className="button button-primary"
              onClick={() => setReading(null)}
            >
              Close
            </button>
          </div>
        </ModalShell>
      ) : null}

      {createOpen ? (
        <ModalShell title="New announcement" onClose={() => setCreateOpen(false)}>
          <form onSubmit={handleCreate}>
            <div className="modal-fields">
              <label className="span-full">
                Headline
                <input name="title" placeholder="e.g. Science Fair Registrations Open" required />
              </label>
              <label>
                Target audience
                <select name="audience" defaultValue="All School">
                  <option>All School</option>
                  <option>Parents</option>
                  <option>Teachers</option>
                  <option>Grades 8–12</option>
                </select>
              </label>
              <label>
                Category
                <select name="category" defaultValue="Event">
                  <option>Event</option>
                  <option>Academic</option>
                  <option>Urgent</option>
                  <option>General</option>
                </select>
              </label>
              <label>
                Status
                <select name="status" defaultValue="Published">
                  <option>Published</option>
                  <option>Draft</option>
                </select>
              </label>
              <label className="flex flex-row items-center gap-2 pt-5">
                <input name="pinned" type="checkbox" className="w-4 h-4" />
                Pin to dashboard
              </label>
              <label className="span-full">
                Message body
                <textarea name="body" rows={4} placeholder="Write the full announcement…" required />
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
                  Save announcement
                </button>
              </div>
            </div>
          </form>
        </ModalShell>
      ) : null}

      {deleteTarget ? (
        <ConfirmDialog
          title="Delete announcement?"
          message={`Remove "${deleteTarget.title}" permanently?`}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => {
            updateState((prev) => ({
              ...prev,
              announcements: prev.announcements.filter((a) => a.id !== deleteTarget.id),
            }));
            onNotify("Announcement deleted.");
            setDeleteTarget(null);
          }}
        />
      ) : null}
    </div>
  );
}

export function CalendarView({ onNotify }: { onNotify: (msg: string) => void }) {
  const { state, updateState, logActivity } = useSchoolStore();
  const [selectedDate, setSelectedDate] = useState("2026-12-16");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [addOpen, setAddOpen] = useState(false);

  const visibleEvents = useMemo(
    () =>
      state.calendarEvents.filter(
        (ev) => categoryFilter === "All" || ev.category === categoryFilter,
      ),
    [state.calendarEvents, categoryFilter],
  );

  const selectedDayEvents = visibleEvents.filter((ev) => ev.date === selectedDate);

  const handleAddEvent = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const val = (k: string) => String(form.get(k) ?? "").trim();
    const newEv: CalendarEvent = {
      id: createClientId("cal"),
      title: val("title"),
      date: val("date"),
      category: val("category") as CalendarEvent["category"],
      description: val("description"),
      location: val("location") || "Main Campus",
      audience: val("audience") || "All School",
    };
    updateState((prev) => ({
      ...prev,
      calendarEvents: [...prev.calendarEvents, newEv].sort((a, b) =>
        a.date.localeCompare(b.date),
      ),
    }));
    logActivity("Academic Calendar", `added "${newEv.title}" on ${newEv.date}`, "Calendar");
    onNotify(`Added "${newEv.title}" to calendar.`);
    setSelectedDate(newEv.date);
    setAddOpen(false);
  };

  return (
    <div className="view-enter space-y-4">
      <div className="two-column-panels" style={{ gridTemplateColumns: "minmax(0, 1.45fr) minmax(260px, 0.85fr)" }}>
        <Panel>
          <div className="panel-heading">
            <div>
              <p className="eyebrow">DECEMBER 2026</p>
              <h2>Academic calendar</h2>
            </div>
            <div className="toolbar-actions">
              <select
                aria-label="Filter event category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <option value="All">All categories</option>
                <option value="Holiday">Holidays</option>
                <option value="Examination">Examinations</option>
                <option value="PTM">PTM</option>
                <option value="Event">Events</option>
                <option value="Activity">Activities</option>
              </select>
              <button
                type="button"
                className="button button-primary button-small"
                onClick={() => setAddOpen(true)}
              >
                <Plus size={14} /> Add event
              </button>
            </div>
          </div>

          <div className="month-grid">
            {["Tue", "Wed", "Thu", "Fri", "Sat", "Sun", "Mon"].map((w) => (
              <div key={w} className="month-weekday">
                {w}
              </div>
            ))}
            {DEC_DAYS.map(({ day, iso }) => {
              const events = visibleEvents.filter((e) => e.date === iso);
              return (
                <button
                  key={iso}
                  type="button"
                  className={`month-day ${selectedDate === iso ? "is-selected" : ""}`}
                  onClick={() => setSelectedDate(iso)}
                >
                  <span className="month-day-num">{day}</span>
                  {events.slice(0, 2).map((ev) => (
                    <span
                      key={ev.id}
                      className={`month-event-dot ${
                        ev.category === "Examination"
                          ? "is-exam"
                          : ev.category === "Holiday"
                            ? "is-holiday"
                            : ""
                      }`}
                    >
                      {ev.title}
                    </span>
                  ))}
                </button>
              );
            })}
          </div>
        </Panel>

        <Panel>
          <div className="panel-heading">
            <div>
              <p className="eyebrow">AGENDA · {selectedDate}</p>
              <h2>Selected day & upcoming</h2>
            </div>
            <CalendarDays size={18} className="text-primary" />
          </div>

          <div className="mt-3 space-y-2.5">
            {selectedDayEvents.length > 0 ? (
              selectedDayEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="rounded-xl border border-primary/25 bg-brand-tint/40 p-3 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <b className="text-xs">{ev.title}</b>
                    <button
                      type="button"
                      className="icon-button"
                      aria-label={`Remove ${ev.title}`}
                      onClick={() => {
                        updateState((prev) => ({
                          ...prev,
                          calendarEvents: prev.calendarEvents.filter((c) => c.id !== ev.id),
                        }));
                        onNotify("Calendar event removed.");
                      }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                  <StatusPill status={ev.category} />
                  <p className="text-[11px] text-muted-foreground">{ev.description}</p>
                  <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
                    <MapPin size={11} /> {ev.location} · {ev.audience}
                  </p>
                </div>
              ))
            ) : (
              <div className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                No events scheduled on {selectedDate}.
              </div>
            )}
          </div>

          <div className="mt-5 border-t border-border pt-3">
            <b className="text-xs uppercase tracking-wider text-muted-foreground">
              All December Milestones ({visibleEvents.length})
            </b>
            <div className="mt-2 space-y-1.5 max-h-60 overflow-y-auto">
              {visibleEvents.map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-xs hover:bg-muted"
                  onClick={() => setSelectedDate(ev.date)}
                >
                  <span className="truncate font-medium">{ev.title}</span>
                  <span className="ml-2 shrink-0 text-[11px] text-muted-foreground">
                    {ev.date.slice(5)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </Panel>
      </div>

      {addOpen ? (
        <ModalShell title="Add calendar event" onClose={() => setAddOpen(false)}>
          <form onSubmit={handleAddEvent}>
            <div className="modal-fields">
              <label className="span-full">
                Event title
                <input name="title" placeholder="e.g. Annual Sports Day" required />
              </label>
              <label>
                Date
                <input name="date" type="date" defaultValue={selectedDate} required />
              </label>
              <label>
                Category
                <select name="category" defaultValue="Event">
                  <option>Event</option>
                  <option>Holiday</option>
                  <option>Examination</option>
                  <option>PTM</option>
                  <option>Activity</option>
                </select>
              </label>
              <label>
                Location
                <input name="location" defaultValue="Main Campus" required />
              </label>
              <label>
                Audience
                <input name="audience" defaultValue="All School" required />
              </label>
              <label className="span-full">
                Description
                <textarea name="description" rows={2} placeholder="Event details…" required />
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
                  Save event
                </button>
              </div>
            </div>
          </form>
        </ModalShell>
      ) : null}
    </div>
  );
}

export function CommunicationView({ onNotify }: { onNotify: (msg: string) => void }) {
  const { state, updateState, logActivity } = useSchoolStore();
  const [selectedId, setSelectedId] = useState(state.conversations[0]?.id ?? "th01");
  const [filterCat, setFilterCat] = useState("All");
  const [draft, setDraft] = useState("");
  const [composeOpen, setComposeOpen] = useState(false);

  const visibleThreads = useMemo(
    () =>
      state.conversations.filter(
        (c) => filterCat === "All" || c.category === filterCat,
      ),
    [state.conversations, filterCat],
  );

  const activeThread =
    state.conversations.find((c) => c.id === selectedId) ?? visibleThreads[0];

  const selectThread = (thread: ConversationThread) => {
    setSelectedId(thread.id);
    if (thread.unread > 0) {
      updateState((prev) => ({
        ...prev,
        conversations: prev.conversations.map((c) =>
          c.id === thread.id ? { ...c, unread: 0 } : c,
        ),
      }));
    }
  };

  const sendMessage = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft.trim() || !activeThread) return;
    const text = draft.trim();
    updateState((prev) => ({
      ...prev,
      conversations: prev.conversations.map((c) =>
        c.id === activeThread.id
          ? {
              ...c,
              lastTime: "Just now",
              messages: [
                ...c.messages,
                {
                  id: createClientId("msg"),
                  from: "You",
                  senderName: "Alex Morgan",
                  text,
                  time: "Just now",
                },
              ],
            }
          : c,
      ),
    }));
    setDraft("");
  };

  const handleCompose = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const val = (k: string) => String(form.get(k) ?? "").trim();
    const name = val("participantName");
    const newThread: ConversationThread = {
      id: createClientId("th"),
      participantName: name,
      participantRole: val("participantRole") || "Community Member",
      category: val("category") as ConversationThread["category"],
      initials: getInitials(name),
      unread: 0,
      lastTime: "Just now",
      messages: [
        {
          id: createClientId("msg"),
          from: "You",
          senderName: "Alex Morgan",
          text: val("message"),
          time: "Just now",
        },
      ],
    };
    updateState((prev) => ({
      ...prev,
      conversations: [newThread, ...prev.conversations],
    }));
    setSelectedId(newThread.id);
    logActivity("Communication", `started conversation with ${name}`, "Communication");
    onNotify(`Message sent to ${name}.`);
    setComposeOpen(false);
  };

  return (
    <div className="view-enter space-y-4">
      <div className="two-column-panels communication-layout">
        <Panel>
          <div className="panel-heading">
            <div>
              <p className="eyebrow">INBOX</p>
              <h2>Conversations</h2>
            </div>
            <button
              type="button"
              className="button button-primary button-small"
              onClick={() => setComposeOpen(true)}
            >
              <Plus size={14} /> New message
            </button>
          </div>

          <div className="table-toolbar">
            <select
              aria-label="Filter conversations"
              value={filterCat}
              onChange={(e) => setFilterCat(e.target.value)}
            >
              <option value="All">All contacts</option>
              <option value="Parent">Parents</option>
              <option value="Teacher">Teachers</option>
              <option value="Administration">Administration</option>
            </select>
            <span className="table-count">{visibleThreads.length} threads</span>
          </div>

          <div className="space-y-1">
            {visibleThreads.map((thread) => {
              const lastMsg = thread.messages[thread.messages.length - 1];
              return (
                <button
                  type="button"
                  key={thread.id}
                  className={`conversation-row ${
                    activeThread?.id === thread.id ? "is-selected" : ""
                  }`}
                  onClick={() => selectThread(thread)}
                >
                  <Avatar initials={thread.initials} tone="violet" />
                  <div>
                    <div className="flex items-center gap-1.5">
                      <b>{thread.participantName}</b>
                      {thread.unread > 0 ? (
                        <span className="rounded-full bg-primary px-1.5 py-0.2 text-[10px] font-bold text-primary-foreground">
                          {thread.unread}
                        </span>
                      ) : null}
                    </div>
                    <p>{lastMsg?.text ?? thread.participantRole}</p>
                  </div>
                  <span>{thread.lastTime}</span>
                </button>
              );
            })}
          </div>
        </Panel>

        <Panel>
          {activeThread ? (
            <>
              <div className="panel-heading border-b border-border pb-3">
                <div className="flex items-center gap-3">
                  <Avatar initials={activeThread.initials} tone="violet" />
                  <div>
                    <p className="eyebrow">{activeThread.participantRole}</p>
                    <h2>{activeThread.participantName}</h2>
                  </div>
                </div>
                <StatusPill status={activeThread.category} />
              </div>

              <div className="chat-stream">
                {activeThread.messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`chat-bubble ${msg.from === "You" ? "chat-own" : ""}`}
                  >
                    <small>
                      {msg.senderName} · {msg.time}
                    </small>
                    {msg.text}
                  </div>
                ))}
              </div>

              <form className="message-form" onSubmit={sendMessage}>
                <input
                  aria-label="Write a message"
                  placeholder={`Message ${activeThread.participantName}…`}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                />
                <button type="submit" className="button button-primary" aria-label="Send message">
                  <Send size={15} />
                </button>
              </form>
            </>
          ) : (
            <EmptyState
              title="Select a conversation"
              description="Choose a thread from the left or start a new message."
            />
          )}
        </Panel>
      </div>

      {composeOpen ? (
        <ModalShell title="Start new conversation" onClose={() => setComposeOpen(false)}>
          <form onSubmit={handleCompose}>
            <div className="modal-fields">
              <label>
                Recipient name
                <input name="participantName" placeholder="e.g. Amit Verma" required />
              </label>
              <label>
                Category
                <select name="category" defaultValue="Teacher">
                  <option>Parent</option>
                  <option>Teacher</option>
                  <option>Administration</option>
                </select>
              </label>
              <label className="span-full">
                Role / Context
                <input name="participantRole" placeholder="e.g. Faculty · English Literature" />
              </label>
              <label className="span-full">
                Message
                <textarea name="message" rows={3} placeholder="Write your message…" required />
              </label>
            </div>
            <div className="modal-footer">
              <span />
              <div>
                <button
                  type="button"
                  className="button button-secondary"
                  onClick={() => setComposeOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="button button-primary">
                  Send message
                </button>
              </div>
            </div>
          </form>
        </ModalShell>
      ) : null}
    </div>
  );
}
