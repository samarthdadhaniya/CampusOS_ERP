import {
  ArrowDownToLine,
  ClipboardCheck,
  Clock3,
  Plus,
  ShieldCheck,
  UsersRound,
  WalletCards,
} from "lucide-react";
import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { MetricCard, ModalShell, Panel, StatusPill } from "@/components/school-ui";
import { createClientId, useSchoolStore } from "@/hooks/use-school-store";
import { downloadTextFile, formatMoney } from "@/lib/school-demo-rules";
import type { RolePermissionConfig, SchoolUserAccount, UserRole } from "@/types/school";

const MONTHLY_ATTENDANCE_TREND = [
  { month: "Aug", rate: 93.1 },
  { month: "Sep", rate: 94.5 },
  { month: "Oct", rate: 92.8 },
  { month: "Nov", rate: 95.2 },
  { month: "Dec", rate: 94.6 },
];

export function AnalyticsView({ onNotify }: { onNotify: (msg: string) => void }) {
  const { state, isClient } = useSchoolStore();
  const [termFilter, setTermFilter] = useState("Term 2 · 2026");

  const feePaid = state.fees
    .filter((f) => f.status === "Paid")
    .reduce((sum, f) => sum + f.amount, 0);
  const feePending = state.fees
    .filter((f) => f.status !== "Paid")
    .reduce((sum, f) => sum + f.amount, 0);
  const feePct = Math.round((feePaid / Math.max(1, feePaid + feePending)) * 100);

  const avgAttendance = useMemo(() => {
    if (state.students.length === 0) return 95;
    return (
      state.students.reduce((sum, s) => sum + s.attendanceRate, 0) / state.students.length
    ).toFixed(1);
  }, [state.students]);

  const subjectScores = useMemo(() => {
    const map = new Map<string, { sum: number; count: number }>();
    for (const mk of state.marks) {
      const pct = (mk.marksObtained / Math.max(1, mk.maxMarks)) * 100;
      const cur = map.get(mk.subject) ?? { sum: 0, count: 0 };
      map.set(mk.subject, { sum: cur.sum + pct, count: cur.count + 1 });
    }
    if (map.size === 0) {
      return [
        { subject: "Mathematics", average: 88 },
        { subject: "Physics", average: 90 },
      ];
    }
    return Array.from(map.entries()).map(([subject, data]) => ({
      subject,
      average: Math.round(data.sum / data.count),
    }));
  }, [state.marks]);

  const lowAttendanceStudents = state.students.filter((s) => s.attendanceRate < 90);
  const openFeeCount = state.fees.filter((f) => f.status !== "Paid").length;

  return (
    <div className="view-enter space-y-4">
      <div className="metric-grid metric-grid-three">
        <MetricCard
          icon={<UsersRound size={18} />}
          label="Active enrolment"
          value={String(1272 + state.students.length)}
          delta="Across 38 class sections"
          tone="violet"
        />
        <MetricCard
          icon={<ClipboardCheck size={18} />}
          label="Average attendance"
          value={`${avgAttendance}%`}
          delta="Computed across student records"
          tone="mint"
        />
        <MetricCard
          icon={<WalletCards size={18} />}
          label="Fee collection"
          value={`${feePct}%`}
          delta={`${formatMoney(feePaid)} collected · ${formatMoney(feePending)} open`}
          tone="amber"
        />
      </div>

      <div className="two-column-panels">
        <Panel>
          <div className="panel-heading">
            <div>
              <p className="eyebrow">ATTENDANCE TRENDS</p>
              <h2>Monthly attendance trajectory</h2>
            </div>
            <select
              className="select-chip"
              value={termFilter}
              onChange={(e) => setTermFilter(e.target.value)}
            >
              <option>Term 2 · 2026</option>
              <option>Term 1 · 2026</option>
            </select>
          </div>
          <div className="chart-box">
            {isClient ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={MONTHLY_ATTENDANCE_TREND}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e7e6ef" />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} fontSize={11} />
                  <YAxis domain={[88, 100]} axisLine={false} tickLine={false} fontSize={11} unit="%" />
                  <Tooltip
                    formatter={(v) => `${Number(v ?? 0)}%`}
                    contentStyle={{ borderRadius: 10, border: "1px solid #e7e6ef", fontSize: 12 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="rate"
                    name="Attendance %"
                    stroke="#2ca58d"
                    strokeWidth={3}
                    dot={{ r: 4, fill: "#2ca58d" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="chart-skeleton" />
            )}
          </div>
        </Panel>

        <Panel>
          <div className="panel-heading">
            <div>
              <p className="eyebrow">ACADEMIC PERFORMANCE</p>
              <h2>Average score by subject (%)</h2>
            </div>
          </div>
          <div className="chart-box">
            {isClient ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={subjectScores} barSize={28}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e7e6ef" />
                  <XAxis dataKey="subject" axisLine={false} tickLine={false} fontSize={11} />
                  <YAxis domain={[0, 100]} axisLine={false} tickLine={false} fontSize={11} unit="%" />
                  <Tooltip
                    formatter={(v) => `${Number(v ?? 0)}%`}
                    contentStyle={{ borderRadius: 10, border: "1px solid #e7e6ef", fontSize: 12 }}
                  />
                  <Bar dataKey="average" name="Avg %" fill="#6851d8" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="chart-skeleton" />
            )}
          </div>
        </Panel>
      </div>

      <div className="two-column-panels">
        <Panel>
          <div className="panel-heading">
            <div>
              <p className="eyebrow">COHORT BENCHMARKS</p>
              <h2>Attendance by grade</h2>
            </div>
          </div>
          {[
            { name: "Grade 8", value: 96 },
            { name: "Grade 9", value: 94 },
            { name: "Grade 10", value: 92 },
            { name: "Grade 11", value: 95 },
            { name: "Grade 12", value: 97 },
          ].map((grade) => (
            <div className="progress-row" key={grade.name}>
              <span>{grade.name}</span>
              <div className="progress-track">
                <i style={{ width: `${grade.value}%` }} />
              </div>
              <b>{grade.value}%</b>
            </div>
          ))}
        </Panel>

        <Panel>
          <div className="panel-heading">
            <div>
              <p className="eyebrow">EXECUTIVE ACTION SUMMARY</p>
              <h2>Thoughtful follow-ups</h2>
            </div>
            <ShieldCheck size={19} />
          </div>
          <div className="insight-item">
            <span className="insight-icon">
              <Clock3 size={17} />
            </span>
            <p>
              <b>{lowAttendanceStudents.length} students below 90% attendance</b>
              <span>
                {lowAttendanceStudents.map((s) => s.name).join(", ") ||
                  "All students above 90% threshold"}
              </span>
            </p>
          </div>
          <div className="insight-item">
            <span className="insight-icon insight-amber">
              <WalletCards size={17} />
            </span>
            <p>
              <b>{openFeeCount} fee accounts still open</b>
              <span>Total outstanding balance: {formatMoney(feePending)}</span>
            </p>
          </div>
          <button
            type="button"
            className="button button-secondary full-width"
            onClick={() => {
              const summary = [
                `ASTER ACADEMY · SCHOOL ANALYTICS SNAPSHOT (${termFilter})`,
                `Enrolled Students: ${1272 + state.students.length}`,
                `Average Attendance: ${avgAttendance}%`,
                `Fee Collection: ${formatMoney(feePaid)} collected / ${formatMoney(feePending)} pending (${feePct}%)`,
                `Completed Mock Quiz Attempts: ${state.quizAttempts.length}`,
                `Upcoming PTM Slots: ${state.meetings.filter((m) => m.status !== "Completed").length}`,
              ].join("\n");
              downloadTextFile("aster-school-analytics-report.txt", summary);
              onNotify("Downloaded comprehensive school analytics report.");
            }}
          >
            <ArrowDownToLine size={15} /> Download school snapshot
          </button>
        </Panel>
      </div>
    </div>
  );
}

const PERMISSION_LABELS: { key: keyof RolePermissionConfig["permissions"]; label: string }[] = [
  { key: "attendance", label: "Attendance" },
  { key: "timetable", label: "Timetable" },
  { key: "academics", label: "Academics & Exams" },
  { key: "fees", label: "Fees & Finance" },
  { key: "communication", label: "Messaging" },
  { key: "reports", label: "Analytics" },
  { key: "admin", label: "System Admin" },
];

export function RolesAccessView({ onNotify }: { onNotify: (msg: string) => void }) {
  const { state, updateState, logActivity } = useSchoolStore();
  const [tab, setTab] = useState<"roles" | "users">("roles");
  const [inviteOpen, setInviteOpen] = useState(false);

  const togglePermission = (
    roleId: string,
    key: keyof RolePermissionConfig["permissions"],
  ) => {
    updateState((prev) => ({
      ...prev,
      roleConfigs: prev.roleConfigs.map((rc) =>
        rc.id === roleId
          ? {
              ...rc,
              permissions: { ...rc.permissions, [key]: !rc.permissions[key] },
            }
          : rc,
      ),
    }));
    onNotify("Updated role permission matrix.");
  };

  const switchPreviewRole = (role: UserRole) => {
    updateState((prev) => ({ ...prev, activeRole: role }));
    logActivity("System", `switched workspace preview to ${role} role`, "Roles & Access");
    onNotify(`Workspace switched to ${role} view.`);
  };

  const handleInviteUser = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const val = (k: string) => String(form.get(k) ?? "").trim();
    const user: SchoolUserAccount = {
      id: createClientId("usr"),
      name: val("name"),
      email: val("email"),
      role: val("role") as UserRole,
      departmentOrClass: val("departmentOrClass"),
      status: "Invited",
      lastActive: "Pending invite",
    };
    updateState((prev) => ({
      ...prev,
      userAccounts: [user, ...prev.userAccounts],
    }));
    onNotify(`Invited ${user.name} as ${user.role}.`);
    setInviteOpen(false);
  };

  return (
    <div className="view-enter space-y-4">
      <Panel>
        <div className="panel-heading">
          <div>
            <p className="eyebrow">USER & ROLE MANAGEMENT</p>
            <h2>Roles, permissions & community accounts</h2>
          </div>
          <div className="toolbar-actions">
            <div className="segmented-tabs">
              <button
                type="button"
                className={tab === "roles" ? "is-active" : ""}
                onClick={() => setTab("roles")}
              >
                Role Permissions
              </button>
              <button
                type="button"
                className={tab === "users" ? "is-active" : ""}
                onClick={() => setTab("users")}
              >
                User Accounts ({state.userAccounts.length})
              </button>
            </div>
            <button
              type="button"
              className="button button-primary"
              onClick={() => setInviteOpen(true)}
            >
              <Plus size={15} /> Invite user
            </button>
          </div>
        </div>

        {tab === "roles" ? (
          <div className="role-grid">
            {state.roleConfigs.map((rc) => (
              <article className="role-card" key={rc.id}>
                <div className="flex w-full flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="role-icon">
                      <ShieldCheck size={18} />
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <b>{rc.role}</b>
                        <StatusPill status={`${rc.memberCount} members`} />
                        {state.activeRole === rc.role ? (
                          <StatusPill status="Active view" />
                        ) : null}
                      </div>
                      <p>{rc.description}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    className={`button button-small ${
                      state.activeRole === rc.role ? "button-primary" : "button-secondary"
                    }`}
                    onClick={() => switchPreviewRole(rc.role)}
                  >
                    {state.activeRole === rc.role ? "Current role" : `Preview as ${rc.role}`}
                  </button>
                </div>

                <div className="flex w-full flex-wrap gap-2 border-t border-border pt-3">
                  {PERMISSION_LABELS.map((perm) => {
                    const enabled = rc.permissions[perm.key];
                    return (
                      <button
                        key={perm.key}
                        type="button"
                        className={`attendance-toggle ${enabled ? "is-selected" : ""}`}
                        onClick={() => togglePermission(rc.id, perm.key)}
                      >
                        {enabled ? "✓ " : ""}
                        {perm.label}
                      </button>
                    );
                  })}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="table-wrap mt-4">
            <table>
              <thead>
                <tr>
                  <th>USER</th>
                  <th>ROLE</th>
                  <th>DEPARTMENT / CLASS</th>
                  <th>LAST ACTIVE</th>
                  <th>STATUS</th>
                  <th className="align-right">ACCESS</th>
                </tr>
              </thead>
              <tbody>
                {state.userAccounts.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div>
                        <b>{u.name}</b>
                        <span className="block text-[11px] text-muted-foreground">{u.email}</span>
                      </div>
                    </td>
                    <td>
                      <select
                        className="select-chip"
                        value={u.role}
                        onChange={(e) => {
                          const nextRole = e.target.value as UserRole;
                          updateState((prev) => ({
                            ...prev,
                            userAccounts: prev.userAccounts.map((acc) =>
                              acc.id === u.id ? { ...acc, role: nextRole } : acc,
                            ),
                          }));
                          onNotify(`Changed ${u.name}’s role to ${nextRole}.`);
                        }}
                      >
                        <option value="Admin">Admin</option>
                        <option value="Teacher">Teacher</option>
                        <option value="Student">Student</option>
                        <option value="Parent">Parent</option>
                      </select>
                    </td>
                    <td>{u.departmentOrClass}</td>
                    <td className="muted-cell">{u.lastActive}</td>
                    <td>
                      <StatusPill status={u.status} />
                    </td>
                    <td className="align-right">
                      <button
                        type="button"
                        className="button button-secondary button-small"
                        onClick={() => {
                          const nextStatus = u.status === "Active" ? "Suspended" : "Active";
                          updateState((prev) => ({
                            ...prev,
                            userAccounts: prev.userAccounts.map((acc) =>
                              acc.id === u.id ? { ...acc, status: nextStatus } : acc,
                            ),
                          }));
                          onNotify(`${u.name} is now ${nextStatus}.`);
                        }}
                      >
                        {u.status === "Active" ? "Suspend" : "Activate"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {inviteOpen ? (
        <ModalShell title="Invite community user" onClose={() => setInviteOpen(false)}>
          <form onSubmit={handleInviteUser}>
            <div className="modal-fields">
              <label>
                Full name
                <input name="name" placeholder="e.g. Dr. Sanjay Verma" required />
              </label>
              <label>
                Email
                <input name="email" type="email" placeholder="name@aster.edu" required />
              </label>
              <label>
                Role
                <select name="role" defaultValue="Teacher">
                  <option value="Admin">Admin</option>
                  <option value="Teacher">Teacher</option>
                  <option value="Student">Student</option>
                  <option value="Parent">Parent</option>
                </select>
              </label>
              <label>
                Department / Class
                <input name="departmentOrClass" placeholder="e.g. Grade 10A or Science" required />
              </label>
            </div>
            <div className="modal-footer">
              <span />
              <div>
                <button
                  type="button"
                  className="button button-secondary"
                  onClick={() => setInviteOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="button button-primary">
                  Send invite
                </button>
              </div>
            </div>
          </form>
        </ModalShell>
      ) : null}
    </div>
  );
}
