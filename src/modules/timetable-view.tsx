import { CalendarDays, Edit3, Plus, Sparkles, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";

import { ConfirmDialog, EmptyState, ModalShell, Panel, StatusPill } from "@/components/school-ui";
import { CLASS_NAMES, SUBJECTS, WEEKDAYS } from "@/data/seed-school-data";
import { createClientId, useSchoolStore } from "@/hooks/use-school-store";
import type { TimetableSlot } from "@/types/school";

const PERIOD_TIMES = ["08:30", "09:30", "10:20", "11:00", "12:00", "13:00"];

export function TimetableView({
  onNotify,
  externalAddTrigger,
  onClearExternalAdd,
}: {
  onNotify: (msg: string) => void;
  externalAddTrigger?: boolean;
  onClearExternalAdd?: () => void;
}) {
  const { state, updateState, logActivity } = useSchoolStore();
  const [viewMode, setViewMode] = useState<"daily" | "weekly">("daily");
  const [filterBy, setFilterBy] = useState<"class" | "teacher">("class");
  const [classFilter, setClassFilter] = useState("Grade 10A");
  const [teacherFilter, setTeacherFilter] = useState("All teachers");
  const [selectedDay, setSelectedDay] = useState<TimetableSlot["day"]>("Mon");
  const [includeExams, setIncludeExams] = useState(true);
  const [editingSlot, setEditingSlot] = useState<{
    mode: "add" | "edit";
    slot?: TimetableSlot;
    prefillDay?: TimetableSlot["day"];
    prefillTime?: string;
  } | null>(externalAddTrigger ? { mode: "add" } : null);
  const [confirmDelete, setConfirmDelete] = useState<TimetableSlot | null>(null);

  const filteredSlots = useMemo(() => {
    return state.timetable.filter((slot) => {
      if (!includeExams && slot.kind === "Exam") return false;
      if (filterBy === "class") {
        return classFilter === "All classes" || slot.className === classFilter || slot.kind === "Break";
      }
      return teacherFilter === "All teachers" || slot.teacher === teacherFilter || slot.kind === "Break";
    });
  }, [state.timetable, includeExams, filterBy, classFilter, teacherFilter]);

  const closeModal = () => {
    setEditingSlot(null);
    onClearExternalAdd?.();
  };

  const handleSave = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const getVal = (k: string) => String(form.get(k) ?? "").trim();

    const slotData: TimetableSlot = {
      id: editingSlot?.slot?.id ?? createClientId("slot"),
      day: getVal("day") as TimetableSlot["day"],
      time: getVal("time"),
      endTime: getVal("endTime") || "10:20",
      subject: getVal("subject"),
      className: getVal("className"),
      teacher: getVal("teacher"),
      room: getVal("room"),
      kind: getVal("kind") as TimetableSlot["kind"],
    };

    updateState((prev) => ({
      ...prev,
      timetable: editingSlot?.slot
        ? prev.timetable.map((item) => (item.id === slotData.id ? slotData : item))
        : [...prev.timetable, slotData],
    }));

    logActivity(
      "Academic Office",
      `${editingSlot?.slot ? "updated" : "added"} ${slotData.subject} (${slotData.day} ${slotData.time})`,
      "Timetable",
    );
    onNotify(editingSlot?.slot ? "Timetable entry updated." : "Timetable entry added.");
    closeModal();
  };

  const handleDelete = (slot: TimetableSlot) => {
    updateState((prev) => ({
      ...prev,
      timetable: prev.timetable.filter((item) => item.id !== slot.id),
    }));
    logActivity("Academic Office", `removed ${slot.subject} from ${slot.day}`, "Timetable");
    onNotify("Timetable entry removed.");
    setConfirmDelete(null);
  };

  const dailySlots = filteredSlots
    .filter((s) => s.day === selectedDay)
    .sort((a, b) => a.time.localeCompare(b.time));

  const roomsUsedToday = new Set(dailySlots.map((s) => s.room)).size;

  return (
    <div className="view-enter space-y-4">
      <Panel>
        <div className="panel-heading">
          <div>
            <p className="eyebrow">ACADEMIC PLANNING</p>
            <h2>Class & faculty timetable</h2>
          </div>
          <div className="toolbar-actions">
            <div className="segmented-tabs">
              <button
                type="button"
                className={viewMode === "daily" ? "is-active" : ""}
                onClick={() => setViewMode("daily")}
              >
                Daily view
              </button>
              <button
                type="button"
                className={viewMode === "weekly" ? "is-active" : ""}
                onClick={() => setViewMode("weekly")}
              >
                Weekly matrix
              </button>
            </div>
            <button
              type="button"
              className="button button-primary"
              onClick={() => setEditingSlot({ mode: "add", prefillDay: selectedDay })}
            >
              <Plus size={15} /> Add entry
            </button>
          </div>
        </div>

        <div className="table-toolbar">
          <div className="segmented-tabs">
            <button
              type="button"
              className={filterBy === "class" ? "is-active" : ""}
              onClick={() => setFilterBy("class")}
            >
              By Class
            </button>
            <button
              type="button"
              className={filterBy === "teacher" ? "is-active" : ""}
              onClick={() => setFilterBy("teacher")}
            >
              By Teacher
            </button>
          </div>

          {filterBy === "class" ? (
            <select
              aria-label="Filter timetable by class"
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
            >
              <option>All classes</option>
              {CLASS_NAMES.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          ) : (
            <select
              aria-label="Filter timetable by teacher"
              value={teacherFilter}
              onChange={(e) => setTeacherFilter(e.target.value)}
            >
              <option>All teachers</option>
              {state.teachers.map((t) => (
                <option key={t.id}>{t.name}</option>
              ))}
            </select>
          )}

          <label className="ml-auto flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
            <input
              type="checkbox"
              checked={includeExams}
              onChange={(e) => setIncludeExams(e.target.checked)}
            />
            Show examination blocks
          </label>
        </div>

        {viewMode === "daily" ? (
          <>
            <div className="day-tabs">
              {WEEKDAYS.map((day) => (
                <button
                  type="button"
                  key={day}
                  className={selectedDay === day ? "active" : ""}
                  onClick={() => setSelectedDay(day)}
                >
                  {day}
                  <span>{filteredSlots.filter((slot) => slot.day === day).length}</span>
                </button>
              ))}
            </div>

            {dailySlots.length > 0 ? (
              <div className="schedule-list">
                {PERIOD_TIMES.map((time) => {
                  const matching = dailySlots.filter((s) => s.time === time);
                  if (matching.length === 0) {
                    return (
                      <div className="schedule-row" key={time}>
                        <div className="schedule-time">
                          {time}
                          <span>OPEN</span>
                        </div>
                        <button
                          type="button"
                          className="empty-slot"
                          onClick={() =>
                            setEditingSlot({
                              mode: "add",
                              prefillDay: selectedDay,
                              prefillTime: time,
                            })
                          }
                        >
                          <Plus size={14} /> Add class, lab, break, or exam at {time}
                        </button>
                      </div>
                    );
                  }
                  return matching.map((slot) => (
                    <div className="schedule-row" key={slot.id}>
                      <div className="schedule-time">
                        {slot.time}
                        <span>{slot.endTime}</span>
                      </div>
                      <div
                        className={`schedule-card ${
                          slot.kind === "Exam"
                            ? "is-exam"
                            : slot.kind === "Break"
                              ? "is-break"
                              : ""
                        }`}
                      >
                        <span className="subject-marker" />
                        <div className="schedule-details">
                          <div className="flex items-center gap-2">
                            <b>{slot.subject}</b>
                            <StatusPill status={slot.kind} />
                          </div>
                          <span>
                            {slot.className} · {slot.teacher}
                          </span>
                        </div>
                        <span className="room-chip">{slot.room}</span>
                        <div className="schedule-actions">
                          <button
                            type="button"
                            onClick={() => setEditingSlot({ mode: "edit", slot })}
                          >
                            <Edit3 size={13} />
                          </button>
                          <button type="button" onClick={() => setConfirmDelete(slot)}>
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ));
                })}
              </div>
            ) : (
              <EmptyState
                title="No sessions scheduled"
                description={`Add a class, lab, or exam block for ${selectedDay}.`}
                action={
                  <button
                    type="button"
                    className="button button-primary button-small"
                    onClick={() => setEditingSlot({ mode: "add", prefillDay: selectedDay })}
                  >
                    <Plus size={14} /> Add slot
                  </button>
                }
              />
            )}
          </>
        ) : (
          <div className="weekly-matrix">
            <div className="weekly-head">Period</div>
            {WEEKDAYS.map((day) => (
              <div key={day} className="weekly-head">
                {day}
              </div>
            ))}
            {PERIOD_TIMES.map((time) => (
              <div key={`row-${time}`} className="contents">
                <div className="weekly-time-cell">{time}</div>
                {WEEKDAYS.map((day) => {
                  const slot = filteredSlots.find((s) => s.day === day && s.time === time);
                  if (!slot) {
                    return (
                      <button
                        key={`${day}-${time}`}
                        type="button"
                        className="weekly-cell"
                        onClick={() =>
                          setEditingSlot({
                            mode: "add",
                            prefillDay: day,
                            prefillTime: time,
                          })
                        }
                      >
                        <span className="flex items-center gap-1 text-muted-foreground">
                          <Plus size={12} /> Assign
                        </span>
                      </button>
                    );
                  }
                  return (
                    <button
                      key={slot.id}
                      type="button"
                      className={`weekly-cell is-filled ${
                        slot.kind === "Exam"
                          ? "is-exam"
                          : slot.kind === "Break"
                            ? "is-break"
                            : ""
                      }`}
                      onClick={() => setEditingSlot({ mode: "edit", slot })}
                    >
                      <b>{slot.subject}</b>
                      <span>
                        {slot.className} · {slot.room}
                      </span>
                      <span>{slot.teacher}</span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        )}

        <div className="table-footer">
          <span className="flex items-center gap-2">
            <Sparkles size={14} className="text-primary" />
            {roomsUsedToday} classrooms/labs allocated on {selectedDay}
          </span>
          <span className="flex items-center gap-1.5">
            <CalendarDays size={14} /> {filteredSlots.length} weekly entries shown
          </span>
        </div>
      </Panel>

      {editingSlot ? (
        <ModalShell
          title={editingSlot.slot ? "Edit timetable entry" : "Add timetable entry"}
          onClose={closeModal}
        >
          <form onSubmit={handleSave}>
            <div className="modal-fields">
              <label>
                Entry type
                <select name="kind" defaultValue={editingSlot.slot?.kind ?? "Class"}>
                  <option value="Class">Class</option>
                  <option value="Lab">Lab</option>
                  <option value="Break">Break</option>
                  <option value="Exam">Exam</option>
                </select>
              </label>
              <label>
                Subject / Title
                <input
                  name="subject"
                  defaultValue={editingSlot.slot?.subject ?? SUBJECTS[0]}
                  required
                />
              </label>
              <label>
                Class
                <select
                  name="className"
                  defaultValue={
                    editingSlot.slot?.className ??
                    (classFilter !== "All classes" ? classFilter : "Grade 10A")
                  }
                >
                  {CLASS_NAMES.map((name) => (
                    <option key={name}>{name}</option>
                  ))}
                </select>
              </label>
              <label>
                Teacher
                <select
                  name="teacher"
                  defaultValue={editingSlot.slot?.teacher ?? state.teachers[0]?.name ?? "Priya Menon"}
                >
                  {state.teachers.map((t) => (
                    <option key={t.id}>{t.name}</option>
                  ))}
                  <option>Campus</option>
                </select>
              </label>
              <label>
                Day
                <select
                  name="day"
                  defaultValue={editingSlot.slot?.day ?? editingSlot.prefillDay ?? selectedDay}
                >
                  {WEEKDAYS.map((day) => (
                    <option key={day}>{day}</option>
                  ))}
                </select>
              </label>
              <label>
                Room / Venue
                <input name="room" defaultValue={editingSlot.slot?.room ?? "Room 204"} required />
              </label>
              <label>
                Start time
                <input
                  name="time"
                  type="time"
                  defaultValue={editingSlot.slot?.time ?? editingSlot.prefillTime ?? "08:30"}
                  required
                />
              </label>
              <label>
                End time
                <input
                  name="endTime"
                  type="time"
                  defaultValue={editingSlot.slot?.endTime ?? "09:20"}
                  required
                />
              </label>
            </div>
            <div className="modal-footer">
              {editingSlot.slot ? (
                <button
                  type="button"
                  className="button button-danger"
                  onClick={() => {
                    const target = editingSlot.slot;
                    closeModal();
                    if (target) setConfirmDelete(target);
                  }}
                >
                  Delete
                </button>
              ) : (
                <span />
              )}
              <div>
                <button type="button" className="button button-secondary" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="button button-primary">
                  Save entry
                </button>
              </div>
            </div>
          </form>
        </ModalShell>
      ) : null}

      {confirmDelete ? (
        <ConfirmDialog
          title="Remove timetable entry?"
          message={`Remove ${confirmDelete.subject} (${confirmDelete.day} at ${confirmDelete.time}) from the schedule?`}
          onCancel={() => setConfirmDelete(null)}
          onConfirm={() => handleDelete(confirmDelete)}
        />
      ) : null}
    </div>
  );
}
