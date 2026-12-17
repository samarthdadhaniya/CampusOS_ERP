import {
  ArrowDownToLine,
  CalendarDays,
  Check,
  Clock3,
  Search,
  Send,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Avatar, EmptyState, MetricCard, Panel, StatusPill } from "@/components/school-ui";
import { CLASS_NAMES } from "@/data/seed-school-data";
import { useSchoolStore } from "@/hooks/use-school-store";
import { downloadTextFile } from "@/lib/school-demo-rules";
import type { AttendanceStatus } from "@/types/school";

const DEC_DAYS = Array.from({ length: 31 }, (_, i) => {
  const day = i + 1;
  const iso = `2026-12-${String(day).padStart(2, "0")}`;
  return { day, iso };
});

export function AttendanceView({ onNotify }: { onNotify: (msg: string) => void }) {
  const { state, isClient, updateState, logActivity, pushNotification } = useSchoolStore();
  const [tab, setTab] = useState<"register" | "calendar" | "analytics">("register");
  const [date, setDate] = useState("2026-12-13");
  const [query, setQuery] = useState("");
  const [classFilter, setClassFilter] = useState("All classes");

  const dayRecord = state.attendanceByDate[date] ?? {};

  const rows = useMemo(
    () =>
      state.students
        .map((student) => ({
          ...student,
          status: (dayRecord[student.id] ?? "Present") as AttendanceStatus,
        }))
        .filter(
          (row) =>
            (classFilter === "All classes" || row.className === classFilter) &&
            `${row.name} ${row.roll}`.toLowerCase().includes(query.toLowerCase()),
        ),
    [state.students, dayRecord, classFilter, query],
  );

  const presentCount = state.students.filter(
    (s) => (dayRecord[s.id] ?? "Present") === "Present",
  ).length;
  const lateCount = state.students.filter(
    (s) => (dayRecord[s.id] ?? "Present") === "Late",
  ).length;
  const absentCount = state.students.filter(
    (s) => (dayRecord[s.id] ?? "Present") === "Absent",
  ).length;

  const setStudentStatus = (studentId: string, studentName: string, status: AttendanceStatus) => {
    updateState((prev) => ({
      ...prev,
      attendanceByDate: {
        ...prev.attendanceByDate,
        [date]: {
          ...(prev.attendanceByDate[date] ?? {}),
          [studentId]: status,
        },
      },
    }));
    logActivity("Alex Morgan", `marked ${studentName} as ${status} (${date})`, "Attendance", "mint");
  };

  const markVisiblePresent = () => {
    updateState((prev) => {
      const nextDay = { ...(prev.attendanceByDate[date] ?? {}) };
      for (const student of rows) {
        nextDay[student.id] = "Present";
      }
      return {
        ...prev,
        attendanceByDate: { ...prev.attendanceByDate, [date]: nextDay },
      };
    });
    logActivity("Alex Morgan", `marked ${rows.length} students present for ${date}`, "Attendance", "mint");
    onNotify(`Marked ${rows.length} students present for ${date}.`);
  };

  const notifyAbsentFamilies = () => {
    const flagged = rows.filter((r) => r.status === "Absent" || r.status === "Late");
    if (flagged.length === 0) {
      onNotify("All visible students are marked Present today.");
      return;
    }
    pushNotification(
      `Attendance alerts sent (${flagged.length})`,
      `Families notified for ${flagged.map((f) => f.name).join(", ")}`,
      "Attendance",
      "amber",
    );
    logActivity(
      "Attendance Desk",
      `sent ${flagged.length} parent attendance notifications`,
      "Attendance",
      "amber",
    );
    onNotify(`Prepared & logged family notifications for ${flagged.length} student(s).`);
  };

  const classAnalytics = useMemo(() => {
    return CLASS_NAMES.map((cls) => {
      const cohort = state.students.filter((s) => s.className === cls);
      if (cohort.length === 0) {
        return { className: cls.replace("Grade ", "Gr "), present: 92, late: 5, absent: 3 };
      }
      const present = cohort.filter((s) => (dayRecord[s.id] ?? "Present") === "Present").length;
      const late = cohort.filter((s) => (dayRecord[s.id] ?? "Present") === "Late").length;
      const absent = cohort.filter((s) => (dayRecord[s.id] ?? "Present") === "Absent").length;
      return {
        className: cls.replace("Grade ", "Gr "),
        present: Math.round((present / cohort.length) * 100),
        late: Math.round((late / cohort.length) * 100),
        absent: Math.round((absent / cohort.length) * 100),
      };
    });
  }, [state.students, dayRecord]);

  const recordedDates = Object.keys(state.attendanceByDate).sort().reverse();

  const studentStats = useMemo(() => {
    return state.students.map((student) => {
      let presentDays = 0;
      let lateDays = 0;
      let absentDays = 0;
      for (const d of recordedDates) {
        const st = state.attendanceByDate[d]?.[student.id] ?? "Present";
        if (st === "Present") presentDays += 1;
        else if (st === "Late") lateDays += 1;
        else absentDays += 1;
      }
      const total = Math.max(1, recordedDates.length);
      const pct = Math.round(((presentDays + lateDays) / total) * 100);
      return { student, presentDays, lateDays, absentDays, pct };
    });
  }, [state.students, state.attendanceByDate, recordedDates]);

  return (
    <div className="view-enter space-y-4">
      <div className="metric-grid metric-grid-three">
        <MetricCard
          icon={<Check size={18} />}
          label="Present"
          value={String(presentCount)}
          delta={`On register for ${date}`}
          tone="mint"
        />
        <MetricCard
          icon={<Clock3 size={18} />}
          label="Running late"
          value={String(lateCount)}
          delta="Late arrivals recorded"
          tone="amber"
        />
        <MetricCard
          icon={<X size={18} />}
          label="Absent"
          value={String(absentCount)}
          delta="Follow-up recommended"
          tone="rose"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="segmented-tabs">
          <button
            type="button"
            className={tab === "register" ? "is-active" : ""}
            onClick={() => setTab("register")}
          >
            Daily Register
          </button>
          <button
            type="button"
            className={tab === "calendar" ? "is-active" : ""}
            onClick={() => setTab("calendar")}
          >
            Attendance Calendar
          </button>
          <button
            type="button"
            className={tab === "analytics" ? "is-active" : ""}
            onClick={() => setTab("analytics")}
          >
            Analytics & History
          </button>
        </div>

        <div className="toolbar-actions">
          <label className="date-control">
            <CalendarDays size={15} />
            <input
              aria-label="Attendance date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
          <button
            type="button"
            className="button button-secondary"
            onClick={() => {
              const csv = [
                "Roll,Student,Class,Date,Status",
                ...rows.map((r) => `${r.roll},"${r.name}",${r.className},${date},${r.status}`),
              ].join("\n");
              downloadTextFile(`aster-attendance-${date}.csv`, csv);
              onNotify(`Downloaded attendance CSV for ${date}.`);
            }}
          >
            <ArrowDownToLine size={15} /> Export CSV
          </button>
        </div>
      </div>

      {tab === "register" ? (
        <Panel>
          <div className="panel-heading">
            <div>
              <p className="eyebrow">CLASS REGISTER · {date}</p>
              <h2>Daily attendance</h2>
            </div>
            <button
              type="button"
              className="button button-primary button-small"
              onClick={markVisiblePresent}
            >
              <Check size={14} /> Mark visible present
            </button>
          </div>

          <div className="table-toolbar">
            <label className="search-control">
              <Search size={16} />
              <input
                aria-label="Search students"
                placeholder="Search by student name or roll…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <select
              aria-label="Filter by class"
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
            >
              <option>All classes</option>
              {CLASS_NAMES.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
            <span className="table-count">{rows.length} students</span>
          </div>

          {rows.length > 0 ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>STUDENT</th>
                    <th>CLASS</th>
                    <th>ROLL NO.</th>
                    <th>STATUS</th>
                    <th className="align-right">UPDATE ATTENDANCE</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((entry) => (
                    <tr key={entry.id}>
                      <td>
                        <div className="person-cell">
                          <Avatar initials={entry.initials} />
                          <div>
                            <b>{entry.name}</b>
                            <small>{entry.parent}</small>
                          </div>
                        </div>
                      </td>
                      <td>{entry.className}</td>
                      <td className="muted-cell">{entry.roll}</td>
                      <td>
                        <StatusPill status={entry.status} />
                      </td>
                      <td>
                        <div className="attendance-actions">
                          {(["Present", "Late", "Absent"] as AttendanceStatus[]).map(
                            (status) => (
                              <button
                                key={status}
                                type="button"
                                aria-label={`${status} for ${entry.name}`}
                                className={`attendance-toggle ${
                                  entry.status === status ? "is-selected" : ""
                                }`}
                                onClick={() =>
                                  setStudentStatus(entry.id, entry.name, status)
                                }
                              >
                                {status}
                              </button>
                            ),
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              title="No students match your filter"
              description="Adjust the class filter or search query to view registers."
            />
          )}

          <div className="table-footer">
            <span>
              Register saved automatically for{" "}
              {new Date(`${date}T12:00:00`).toLocaleDateString("en-US", {
                month: "long",
                day: "numeric",
                year: "numeric",
              })}
            </span>
            <button type="button" className="text-button" onClick={notifyAbsentFamilies}>
              <Send size={13} /> Notify absent/late families
            </button>
          </div>
        </Panel>
      ) : null}

      {tab === "calendar" ? (
        <Panel>
          <div className="panel-heading">
            <div>
              <p className="eyebrow">DECEMBER 2026</p>
              <h2>Monthly attendance calendar</h2>
            </div>
            <span className="small-count">Click any date to open its register</span>
          </div>
          <div className="month-grid">
            {["Tue", "Wed", "Thu", "Fri", "Sat", "Sun", "Mon"].map((w) => (
              <div key={w} className="month-weekday">
                {w}
              </div>
            ))}
            {DEC_DAYS.map(({ day, iso }) => {
              const record = state.attendanceByDate[iso];
              const isRecorded = Boolean(record);
              let pct = 0;
              if (record && state.students.length > 0) {
                const ok = state.students.filter(
                  (s) => (record[s.id] ?? "Present") !== "Absent",
                ).length;
                pct = Math.round((ok / state.students.length) * 100);
              }
              return (
                <button
                  key={iso}
                  type="button"
                  className={`month-day ${date === iso ? "is-selected" : ""}`}
                  onClick={() => {
                    setDate(iso);
                    setTab("register");
                  }}
                >
                  <span className="month-day-num">{day}</span>
                  {isRecorded ? (
                    <span
                      className={`month-event-dot ${pct >= 90 ? "is-holiday" : "is-exam"}`}
                    >
                      {pct}% present
                    </span>
                  ) : (
                    <span className="text-[10px] text-muted-foreground">No log</span>
                  )}
                </button>
              );
            })}
          </div>
        </Panel>
      ) : null}

      {tab === "analytics" ? (
        <div className="two-column-panels">
          <Panel>
            <div className="panel-heading">
              <div>
                <p className="eyebrow">CLASS BREAKDOWN · {date}</p>
                <h2>Class-wise attendance (%)</h2>
              </div>
            </div>
            <div className="chart-box-tall">
              {isClient ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={classAnalytics} barSize={22}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e7e6ef" />
                    <XAxis dataKey="className" axisLine={false} tickLine={false} fontSize={11} />
                    <YAxis axisLine={false} tickLine={false} fontSize={11} unit="%" />
                    <Tooltip
                      contentStyle={{
                        borderRadius: 10,
                        border: "1px solid #e7e6ef",
                        fontSize: 12,
                      }}
                    />
                    <Bar dataKey="present" name="Present %" stackId="a" fill="#6851d8" />
                    <Bar dataKey="late" name="Late %" stackId="a" fill="#2ca58d" />
                    <Bar dataKey="absent" name="Absent %" stackId="a" fill="#f19a8f" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="chart-skeleton" />
              )}
            </div>
          </Panel>

          <Panel>
            <div className="panel-heading">
              <div>
                <p className="eyebrow">HISTORY ({recordedDates.length} RECORDED DAYS)</p>
                <h2>Student-wise attendance</h2>
              </div>
            </div>
            <div className="table-wrap mt-3">
              <table>
                <thead>
                  <tr>
                    <th>STUDENT</th>
                    <th>CLASS</th>
                    <th>P / L / A</th>
                    <th className="align-right">RATE</th>
                  </tr>
                </thead>
                <tbody>
                  {studentStats.map(({ student, presentDays, lateDays, absentDays, pct }) => (
                    <tr key={student.id}>
                      <td>
                        <b>{student.name}</b>
                      </td>
                      <td>{student.className}</td>
                      <td className="muted-cell">
                        {presentDays} / {lateDays} / {absentDays}
                      </td>
                      <td className="align-right">
                        <StatusPill status={`${pct}%`} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      ) : null}
    </div>
  );
}
