import {
  ArrowRight,
  ArrowUpRight,
  Bell,
  BookOpen,
  CalendarDays,
  CheckSquare,
  ChevronRight,
  ClipboardCheck,
  CreditCard,
  GraduationCap,
  MessageCircle,
  Sparkles,
  Square,
  UsersRound,
  Video,
  WalletCards,
} from "lucide-react";
import { useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Avatar, MetricCard, Panel, StatusPill } from "@/components/school-ui";
import { useSchoolStore } from "@/hooks/use-school-store";
import { formatMoney } from "@/lib/school-demo-rules";
import type { View } from "@/types/school";

const weeklyAttendanceSeries = [
  { day: "Mon", present: 86, late: 8, absent: 6 },
  { day: "Tue", present: 90, late: 6, absent: 4 },
  { day: "Wed", present: 83, late: 10, absent: 7 },
  { day: "Thu", present: 92, late: 5, absent: 3 },
  { day: "Fri", present: 88, late: 7, absent: 5 },
];

const gradeAttendanceSeries = [
  { day: "Gr 8", present: 93, late: 4, absent: 3 },
  { day: "Gr 9", present: 90, late: 6, absent: 4 },
  { day: "Gr 10", present: 88, late: 7, absent: 5 },
  { day: "Gr 12", present: 94, late: 4, absent: 2 },
];

const enrollmentSeries = [
  { grade: "Grade 8", students: 312 },
  { grade: "Grade 9", students: 328 },
  { grade: "Grade 10", students: 344 },
  { grade: "Grade 11", students: 152 },
  { grade: "Grade 12", students: 148 },
];

export function DashboardView({
  onNavigate,
  onQuickSchedule,
  onNotify,
}: {
  onNavigate: (view: View) => void;
  onQuickSchedule: () => void;
  onNotify: (msg: string) => void;
}) {
  const { state, isClient, updateState } = useSchoolStore();
  const [chartMode, setChartMode] = useState<"week" | "grade">("week");

  const todayMap = state.attendanceByDate["2026-12-13"] ?? {};
  const attendanceValues = state.students.map((s) => todayMap[s.id] ?? "Present");
  const presentOrLate = attendanceValues.filter((v) => v !== "Absent").length;
  const attendanceRate = state.students.length
    ? Math.round((presentOrLate / state.students.length) * 100)
    : 0;

  const feePaid = state.fees
    .filter((f) => f.status === "Paid")
    .reduce((sum, f) => sum + f.amount, 0);
  const feePending = state.fees
    .filter((f) => f.status !== "Paid")
    .reduce((sum, f) => sum + f.amount, 0);
  const totalFeeScope = Math.max(1, feePaid + feePending);
  const collectionPct = Math.round((feePaid / totalFeeScope) * 100);

  const feeMonthlySeries = [
    { month: "Aug", collected: 320000 },
    { month: "Sep", collected: 485000 },
    { month: "Oct", collected: 410000 },
    { month: "Nov", collected: 590000 },
    { month: "Dec", collected: 460000 + feePaid },
  ];

  const availableTeachers = state.teachers.filter((t) => t.status === "Available").length;
  const upcomingPtms = state.meetings
    .filter((m) => m.status === "Booked" || m.status === "Available")
    .slice(0, 3);
  const upcomingEvents = state.calendarEvents.slice(0, 3);
  const pinnedAnnouncement =
    state.announcements.find((a) => a.pinned && a.status === "Published") ??
    state.announcements.find((a) => a.status === "Published");

  const toggleTask = (taskId: string) => {
    updateState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((task) =>
        task.id === taskId ? { ...task, done: !task.done } : task,
      ),
    }));
  };

  return (
    <div className="view-enter">
      <section className="welcome-card">
        <div className="welcome-content">
          <span className="welcome-kicker">
            <Sparkles size={13} /> YOUR SCHOOL, IN SYNC · {state.activeRole.toUpperCase()} VIEW
          </span>
          <h2>A good day starts with a clear picture.</h2>
          <p>
            Track today’s registers, fee collection momentum, upcoming PTM sessions, and
            live classroom milestones across Aster Academy.
          </p>
          <div className="welcome-actions">
            <button
              type="button"
              className="button welcome-button"
              onClick={() => onNavigate("Attendance")}
            >
              View today’s attendance <ArrowRight size={15} />
            </button>
            <button
              type="button"
              className="button button-primary"
              onClick={() => onNavigate("Reports & Analytics")}
            >
              Open analytics <ArrowUpRight size={15} />
            </button>
          </div>
        </div>
        <div className="welcome-orbit orbit-one" />
        <div className="welcome-orbit orbit-two" />
        <div className="welcome-illustration" aria-hidden="true">
          <div className="illustration-sun" />
          <div className="illustration-building">
            <span />
            <span />
            <span />
            <span />
            <i />
          </div>
          <div className="illustration-book">
            <BookOpen size={24} />
          </div>
        </div>
      </section>

      <div className="metric-grid">
        <MetricCard
          icon={<UsersRound size={18} />}
          label="Enrolled students"
          value={String(1272 + state.students.length)}
          delta={`${state.students.length} active profiles in Grade 8–12`}
          tone="violet"
          onClick={() => onNavigate("Students")}
        />
        <MetricCard
          icon={<ClipboardCheck size={18} />}
          label="Present today"
          value={`${attendanceRate}%`}
          delta={`${presentOrLate} of ${state.students.length} marked present/late`}
          tone="mint"
          onClick={() => onNavigate("Attendance")}
        />
        <MetricCard
          icon={<WalletCards size={18} />}
          label="Fees collected"
          value={formatMoney(feePaid)}
          delta={`${formatMoney(feePending)} outstanding this term`}
          tone="amber"
          onClick={() => onNavigate("Fee Management")}
        />
        <MetricCard
          icon={<GraduationCap size={18} />}
          label="Teaching team"
          value={String(43 + state.teachers.length)}
          delta={`${availableTeachers} faculty available right now`}
          tone="blue"
          onClick={() => onNavigate("Teachers")}
        />
      </div>

      <div className="dashboard-grid">
        <Panel>
          <div className="panel-heading">
            <div>
              <p className="eyebrow">ATTENDANCE TRENDS</p>
              <h2>Attendance overview</h2>
            </div>
            <div className="segmented-tabs">
              <button
                type="button"
                className={chartMode === "week" ? "is-active" : ""}
                onClick={() => setChartMode("week")}
              >
                This week
              </button>
              <button
                type="button"
                className={chartMode === "grade" ? "is-active" : ""}
                onClick={() => setChartMode("grade")}
              >
                By grade
              </button>
            </div>
          </div>
          <div className="chart-box">
            {isClient ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartMode === "week" ? weeklyAttendanceSeries : gradeAttendanceSeries}
                  barSize={24}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e7e6ef" />
                  <XAxis dataKey="day" axisLine={false} tickLine={false} fontSize={11} />
                  <YAxis axisLine={false} tickLine={false} fontSize={11} unit="%" />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 10,
                      border: "1px solid #e7e6ef",
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="present" name="Present %" stackId="a" fill="#6851d8" radius={[0, 0, 4, 4]} />
                  <Bar dataKey="late" name="Late %" stackId="a" fill="#2ca58d" />
                  <Bar dataKey="absent" name="Absent %" stackId="a" fill="#e5e7eb" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="chart-skeleton" />
            )}
          </div>
          <div className="table-footer">
            <span>
              <b>{attendanceRate}%</b> live register rate today
            </span>
            <button type="button" className="text-button" onClick={() => onNavigate("Attendance")}>
              Open daily register <ArrowRight size={14} />
            </button>
          </div>
        </Panel>

        <Panel>
          <div className="panel-heading">
            <div>
              <p className="eyebrow">FEE COLLECTION</p>
              <h2>Term 2 revenue momentum</h2>
            </div>
            <button
              type="button"
              className="icon-button"
              aria-label="Open fee management"
              onClick={() => onNavigate("Fee Management")}
            >
              <ArrowUpRight size={16} />
            </button>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <b className="text-2xl font-extrabold tracking-tight">{formatMoney(feePaid)}</b>
            <span className="text-xs text-muted-foreground">collected ({collectionPct}% of current ledger)</span>
          </div>
          <div className="chart-box" style={{ height: 175 }}>
            {isClient ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={feeMonthlySeries}>
                  <defs>
                    <linearGradient id="feeGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6851d8" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#6851d8" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e7e6ef" />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} fontSize={11} />
                  <YAxis hide />
                  <Tooltip
                    formatter={(value) => formatMoney(Number(value ?? 0))}
                    contentStyle={{
                      borderRadius: 10,
                      border: "1px solid #e7e6ef",
                      fontSize: 12,
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="collected"
                    name="Collected"
                    stroke="#6851d8"
                    strokeWidth={2.5}
                    fill="url(#feeGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="chart-skeleton" />
            )}
          </div>
          <div className="progress-row mt-2">
            <span>Progress</span>
            <div className="progress-track">
              <i style={{ width: `${collectionPct}%` }} />
            </div>
            <b>{collectionPct}%</b>
          </div>
        </Panel>
      </div>

      <div className="dashboard-grid-three">
        <Panel>
          <div className="panel-heading">
            <div>
              <p className="eyebrow">ENROLLMENT BY GRADE</p>
              <h2>Student distribution</h2>
            </div>
            <button
              type="button"
              className="text-button"
              onClick={() => onNavigate("Students")}
            >
              Directory <ArrowRight size={14} />
            </button>
          </div>
          <div className="chart-box" style={{ height: 190 }}>
            {isClient ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={enrollmentSeries} barSize={22}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e7e6ef" />
                  <XAxis dataKey="grade" axisLine={false} tickLine={false} fontSize={10} />
                  <YAxis hide />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 10,
                      border: "1px solid #e7e6ef",
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="students" name="Enrolled" fill="#2ca58d" radius={[6, 6, 0, 0]} />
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
              <p className="eyebrow">FAMILY CONNECTIONS</p>
              <h2>Upcoming PTM sessions</h2>
            </div>
            <button
              type="button"
              className="text-button"
              onClick={() => onNavigate("Parent Meetings")}
            >
              Manage <ArrowRight size={14} />
            </button>
          </div>
          <div className="mt-3 space-y-2">
            {upcomingPtms.map((meeting) => (
              <div
                key={meeting.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-border p-2.5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <b className="truncate text-xs">
                      {meeting.status === "Available" ? "Open Slot" : meeting.parent}
                    </b>
                    <StatusPill status={meeting.status} />
                  </div>
                  <p className="mt-1 truncate text-[11px] text-muted-foreground">
                    {meeting.teacher} · {meeting.date} · {meeting.time}
                  </p>
                </div>
                <button
                  type="button"
                  className="icon-button"
                  aria-label="Open PTM meeting"
                  onClick={() => {
                    onNavigate("Parent Meetings");
                    onNotify(`Opened PTM schedule for ${meeting.teacher}.`);
                  }}
                >
                  <Video size={15} />
                </button>
              </div>
            ))}
          </div>
        </Panel>

        <Panel>
          <div className="panel-heading">
            <div>
              <p className="eyebrow">ACTION QUEUE</p>
              <h2>Pending tasks</h2>
            </div>
            <span className="small-count">
              {state.tasks.filter((t) => !t.done).length} open
            </span>
          </div>
          <div className="mt-3 space-y-2">
            {state.tasks.map((task) => (
              <div
                key={task.id}
                className="flex items-start gap-2.5 rounded-xl border border-border p-2.5"
              >
                <button
                  type="button"
                  aria-label={`Toggle ${task.title}`}
                  className="mt-0.5 text-primary"
                  onClick={() => toggleTask(task.id)}
                >
                  {task.done ? <CheckSquare size={16} /> : <Square size={16} />}
                </button>
                <button
                  type="button"
                  className="min-w-0 flex-1 text-left"
                  onClick={() => onNavigate(task.targetView)}
                >
                  <b className={`block truncate text-xs ${task.done ? "line-through opacity-55" : ""}`}>
                    {task.title}
                  </b>
                  <span className="block truncate text-[11px] text-muted-foreground">
                    {task.detail} · Due {task.due}
                  </span>
                </button>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <div className="two-column-panels mt-3.5">
        <Panel>
          <div className="panel-heading">
            <div>
              <p className="eyebrow">COMING UP</p>
              <h2>Examinations & school events</h2>
            </div>
            <button
              type="button"
              className="icon-button"
              aria-label="Open academic calendar"
              onClick={() => onNavigate("Calendar")}
            >
              <ArrowUpRight size={16} />
            </button>
          </div>
          <div className="event-list">
            {upcomingEvents.map((ev) => {
              const dayNum = ev.date.split("-")[2] ?? "16";
              return (
                <button
                  type="button"
                  className="event-row"
                  key={ev.id}
                  onClick={() => onNavigate("Calendar")}
                >
                  <div className="event-date">
                    <b>{dayNum}</b>
                    <span>DEC</span>
                  </div>
                  <div>
                    <h3>{ev.title}</h3>
                    <p>
                      {ev.category} · {ev.location}
                    </p>
                  </div>
                  <ChevronRight size={16} />
                </button>
              );
            })}
          </div>
        </Panel>

        <Panel>
          <div className="panel-heading">
            <div>
              <p className="eyebrow">LIVE AUDIT STREAM</p>
              <h2>Recent activity</h2>
            </div>
            <button
              type="button"
              className="text-button"
              onClick={() => onNavigate("Communication")}
            >
              Inbox <ArrowRight size={14} />
            </button>
          </div>
          <div className="activity-list">
            {state.activities.slice(0, 3).map((item) => (
              <button
                type="button"
                className="activity-row"
                key={item.id}
                onClick={() => onNavigate(item.targetView)}
              >
                <Avatar initials={item.initials} tone={item.tone} />
                <p>
                  <b>{item.person}</b> {item.action}
                  <span>{item.time}</span>
                </p>
                <ChevronRight size={15} />
              </button>
            ))}
          </div>
          {pinnedAnnouncement ? (
            <button
              type="button"
              className="announcement-strip"
              onClick={() => onNavigate("Announcements")}
            >
              <span className="announcement-icon">
                <Bell size={16} />
              </span>
              <span>
                <b>{pinnedAnnouncement.title}</b>
                <small>
                  {pinnedAnnouncement.audience} · {pinnedAnnouncement.date}
                </small>
              </span>
              <ArrowRight size={15} />
            </button>
          ) : null}
        </Panel>
      </div>

      <div className="quick-links">
        <div>
          <p className="eyebrow">QUICK WORKFLOWS</p>
          <h2>Jump straight into daily school tasks</h2>
        </div>
        <div className="quick-link-buttons">
          <button type="button" onClick={() => onNavigate("Attendance")}>
            <ClipboardCheck size={15} /> Mark attendance
          </button>
          <button type="button" onClick={onQuickSchedule}>
            <CalendarDays size={15} /> Add timetable slot
          </button>
          <button type="button" onClick={() => onNavigate("Fee Management")}>
            <CreditCard size={15} /> Record fee payment
          </button>
          <button type="button" onClick={() => onNavigate("Parent Meetings")}>
            <MessageCircle size={15} /> Schedule PTM
          </button>
        </div>
      </div>
    </div>
  );
}
