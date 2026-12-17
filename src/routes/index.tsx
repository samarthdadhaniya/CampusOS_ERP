import { createFileRoute } from "@tanstack/react-router";
import {
  Activity,
  ArrowRight,
  Bell,
  BookOpen,
  Bus,
  CalendarDays,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LibraryBig,
  LifeBuoy,
  Menu,
  MessageCircle,
  MoreHorizontal,
  RotateCcw,
  Search,
  Send,
  Settings2,
  Sparkles,
  UserRound,
  UsersRound,
  WalletCards,
  X,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useState } from "react";
import { z } from "zod";

import { CommandPalette } from "@/components/command-palette";
import { Avatar, ModalShell } from "@/components/school-ui";
import { SchoolStoreProvider, useSchoolStore } from "@/hooks/use-school-store";
import { AssignmentsView, ExamsResultsView } from "@/modules/academics-view";
import { AnalyticsView, RolesAccessView } from "@/modules/analytics-roles-view";
import { AttendanceView } from "@/modules/attendance-view";
import { LibraryView, TransportView } from "@/modules/campus-view";
import {
  AnnouncementsView,
  CalendarView,
  CommunicationView,
} from "@/modules/community-view";
import { DashboardView } from "@/modules/dashboard-view";
import { FeesView } from "@/modules/fees-view";
import { MaterialsView } from "@/modules/materials-view";
import { MockTestsView } from "@/modules/mock-tests-view";
import { PapersView } from "@/modules/papers-view";
import { StudentsView, TeachersView } from "@/modules/people-view";
import { PtmView } from "@/modules/ptm-view";
import { TimetableView } from "@/modules/timetable-view";
import { VIEWS, type UserRole, type View } from "@/types/school";

const viewSearch = z.object({ view: z.string().optional() });

export const Route = createFileRoute("/")({
  validateSearch: viewSearch,
  head: () => ({
    meta: [
      { title: "Aster Academy | School Management" },
      { name: "description", content: "A calm, connected school operations dashboard." },
      { property: "og:title", content: "Aster Academy | School Management" },
      { property: "og:description", content: "A calm, connected school operations dashboard." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SchoolDashboardRoot,
});

const PAGE_COPY: Record<View, { eyebrow: string; title: string; description: string }> = {
  Dashboard: {
    eyebrow: "SCHOOL OPERATIONS OVERVIEW",
    title: "Welcome back",
    description: "Real-time visibility across attendance, finances, assessments, and family engagement.",
  },
  Attendance: {
    eyebrow: "DAILY OPERATIONS",
    title: "Attendance management",
    description: "Mark daily registers, inspect the monthly calendar, and monitor cohort attendance trends.",
  },
  Timetable: {
    eyebrow: "ACADEMIC PLANNING",
    title: "Timetable management",
    description: "Switch between daily and weekly matrices, filter by class or faculty, and manage exam blocks.",
  },
  "Exam Papers": {
    eyebrow: "LEARNING ARCHIVE",
    title: "Previous year question papers",
    description: "Browse, filter by board and academic year, preview structured papers, and download sets.",
  },
  "Study Materials": {
    eyebrow: "DIGITAL LEARNING LIBRARY",
    title: "Study materials",
    description: "Centralized repository of PDFs, video lessons, notes, and worksheets for every grade.",
  },
  "Fee Management": {
    eyebrow: "SCHOOL FINANCE",
    title: "Fee management system",
    description: "Track term collections, run simulated checkouts, send reminders, and generate receipts.",
  },
  "Mock Tests": {
    eyebrow: "ASSESSMENT CENTRE",
    title: "Mock tests & quizzes",
    description: "Author timed MCQ quizzes, get instant automated evaluation, and view subject leaderboards.",
  },
  "Parent Meetings": {
    eyebrow: "FAMILY CONNECTION",
    title: "Online parent–teacher meetings",
    description: "Manage teacher availability slots, parent bookings, virtual meeting links, and feedback.",
  },
  Students: {
    eyebrow: "SCHOOL COMMUNITY",
    title: "Student management",
    description: "Full student profiles, admission details, guardian contacts, academic marks, and fee status.",
  },
  Teachers: {
    eyebrow: "SCHOOL COMMUNITY",
    title: "Teacher management",
    description: "Faculty directory, assigned subjects, live weekly schedules, and availability status.",
  },
  "Exams & Results": {
    eyebrow: "ACADEMIC PLANNING",
    title: "Examination management",
    description: "Schedule examinations, enter student marks with live grading, and export report cards.",
  },
  Assignments: {
    eyebrow: "CLASSROOM WORKFLOW",
    title: "Homework & assignments",
    description: "Publish assignments, track student submission statuses, and record grades and feedback.",
  },
  Announcements: {
    eyebrow: "SCHOOL COMMUNITY",
    title: "Announcements & alerts",
    description: "Share targeted updates across parents, faculty, and students with pinned dashboard alerts.",
  },
  Calendar: {
    eyebrow: "SCHOOL PLANNING",
    title: "Academic calendar",
    description: "Interactive monthly schedule for holidays, examinations, PTM days, and campus events.",
  },
  Communication: {
    eyebrow: "FAMILY & FACULTY INBOX",
    title: "Communication centre",
    description: "Direct multi-thread messaging across parents, teachers, and school administration.",
  },
  "School Library": {
    eyebrow: "CAMPUS RESOURCES",
    title: "Library management",
    description: "Manage book inventory, ISBN catalog, and active student issue/return circulation.",
  },
  Transport: {
    eyebrow: "CAMPUS FLEET",
    title: "Transport management",
    description: "Monitor bus routes, vehicle capacity, driver details, and student boarding allocations.",
  },
  "Reports & Analytics": {
    eyebrow: "SCHOOL INSIGHTS",
    title: "Reports & analytics",
    description: "Interactive analytics across attendance trajectories, subject mastery, and financial health.",
  },
  "Roles & Access": {
    eyebrow: "ADMINISTRATION",
    title: "User & role management",
    description: "Configure module permissions per role, manage accounts, and preview the workspace by role.",
  },
};

const ROLE_PERSONA: Record<UserRole, { name: string; initials: string; subtitle: string }> = {
  Admin: { name: "Alex Morgan", initials: "AM", subtitle: "School administrator" },
  Teacher: { name: "Priya Menon", initials: "PM", subtitle: "Senior STEM teacher" },
  Student: { name: "Aarav Sharma", initials: "AS", subtitle: "Grade 10A · Roll 1001" },
  Parent: { name: "Raj Sharma", initials: "RS", subtitle: "Parent · Grade 10A" },
};

const CAMPUSES = [
  "Aster Main Campus · Term 2",
  "Aster North Wing · Term 2",
  "Aster Senior Secondary · 2026",
];

function SchoolDashboardRoot() {
  return (
    <SchoolStoreProvider>
      <SchoolDashboardShell />
    </SchoolStoreProvider>
  );
}

function SchoolDashboardShell() {
  const { state, updateState, resetDemoData } = useSchoolStore();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();

  const activeView: View = (VIEWS as readonly string[]).includes(search.view ?? "")
    ? (search.view as View)
    : "Dashboard";

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [navSearch, setNavSearch] = useState("");
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [campusMenuOpen, setCampusMenuOpen] = useState(false);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [quickScheduleTrigger, setQuickScheduleTrigger] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(""), 4200);
    return () => window.clearTimeout(id);
  }, [toast]);

  const notify = (msg: string) => setToast(msg);

  const goTo = (view: View) => {
    setSidebarOpen(false);
    setNoticeOpen(false);
    setCampusMenuOpen(false);
    setRoleMenuOpen(false);
    void navigate({ search: (prev) => ({ ...prev, view }) });
  };

  const unreadNotifications = state.notifications.filter((n) => !n.read).length;
  const unreadMessages = state.conversations.reduce((s, c) => s + c.unread, 0);
  const persona = ROLE_PERSONA[state.activeRole];
  const copy = PAGE_COPY[activeView];

  const navGroups: { name: string; items: { label: View; icon: LucideIcon; badge?: number }[] }[] = [
    {
      name: "OVERVIEW",
      items: [
        { label: "Dashboard", icon: LayoutDashboard },
        { label: "Reports & Analytics", icon: Activity },
      ],
    },
    {
      name: "SCHOOL OPERATIONS",
      items: [
        { label: "Attendance", icon: ClipboardCheck },
        { label: "Timetable", icon: CalendarDays },
        { label: "Fee Management", icon: WalletCards },
        { label: "Transport", icon: Bus },
      ],
    },
    {
      name: "LEARNING",
      items: [
        { label: "Exam Papers", icon: FileText },
        { label: "Study Materials", icon: BookOpen },
        { label: "Mock Tests", icon: Sparkles },
        { label: "Exams & Results", icon: GraduationCap },
        { label: "Assignments", icon: CheckCheck },
        { label: "School Library", icon: LibraryBig },
      ],
    },
    {
      name: "COMMUNITY",
      items: [
        { label: "Students", icon: UsersRound },
        { label: "Teachers", icon: UserRound },
        { label: "Parent Meetings", icon: MessageCircle },
        { label: "Communication", icon: Send, ...(unreadMessages > 0 ? { badge: unreadMessages } : {}) },
        { label: "Announcements", icon: Bell },
        { label: "Calendar", icon: CalendarDays },
      ],
    },
  ];

  const todayLabel = "Sunday, December 13, 2026";

  const renderActiveView = () => {
    switch (activeView) {
      case "Dashboard":
        return (
          <DashboardView
            onNavigate={goTo}
            onNotify={notify}
            onQuickSchedule={() => {
              setQuickScheduleTrigger(true);
              goTo("Timetable");
            }}
          />
        );
      case "Attendance":
        return <AttendanceView onNotify={notify} />;
      case "Timetable":
        return (
          <TimetableView
            onNotify={notify}
            externalAddTrigger={quickScheduleTrigger}
            onClearExternalAdd={() => setQuickScheduleTrigger(false)}
          />
        );
      case "Exam Papers":
        return <PapersView onNotify={notify} />;
      case "Study Materials":
        return <MaterialsView onNotify={notify} />;
      case "Fee Management":
        return <FeesView onNotify={notify} />;
      case "Mock Tests":
        return <MockTestsView onNotify={notify} />;
      case "Parent Meetings":
        return <PtmView onNotify={notify} />;
      case "Students":
        return <StudentsView onNotify={notify} />;
      case "Teachers":
        return <TeachersView onNotify={notify} onNavigate={goTo} />;
      case "Exams & Results":
        return <ExamsResultsView onNotify={notify} />;
      case "Assignments":
        return <AssignmentsView onNotify={notify} />;
      case "Announcements":
        return <AnnouncementsView onNotify={notify} />;
      case "Calendar":
        return <CalendarView onNotify={notify} />;
      case "Communication":
        return <CommunicationView onNotify={notify} />;
      case "School Library":
        return <LibraryView onNotify={notify} />;
      case "Transport":
        return <TransportView onNotify={notify} />;
      case "Reports & Analytics":
        return <AnalyticsView onNotify={notify} />;
      case "Roles & Access":
        return <RolesAccessView onNotify={notify} />;
    }
  };

  return (
    <div className="app-frame">
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <button
          type="button"
          className="brand-lockup"
          onClick={() => goTo("Dashboard")}
          aria-label="Aster Academy home"
        >
          <span className="brand-mark">
            <GraduationCap size={19} />
          </span>
          <span className="brand-text">
            <b>Aster</b>
            <small>INTERNATIONAL SCHOOL</small>
          </span>
          <span className="brand-badge">EdTech</span>
        </button>

        <div className="sidebar-school">
          <button
            type="button"
            className="sidebar-school-trigger"
            onClick={() => setCampusMenuOpen((o) => !o)}
          >
            <span className="school-avatar">A</span>
            <span>
              <b>Aster Academy</b>
              <small>{state.activeCampus}</small>
            </span>
            <ChevronDown size={14} />
          </button>

          {campusMenuOpen ? (
            <div className="popover-menu">
              <div className="popover-menu-title">Switch Campus / Term</div>
              {CAMPUSES.map((campus) => (
                <button
                  key={campus}
                  type="button"
                  className={`popover-menu-item ${
                    state.activeCampus === campus ? "is-active" : ""
                  }`}
                  onClick={() => {
                    updateState((prev) => ({ ...prev, activeCampus: campus }));
                    setCampusMenuOpen(false);
                    notify(`Switched context to ${campus}.`);
                  }}
                >
                  <span className="truncate">{campus}</span>
                  {state.activeCampus === campus ? <Check size={13} /> : null}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <label className="sidebar-search">
          <Search size={15} />
          <input
            aria-label="Filter navigation"
            placeholder="Filter modules…"
            value={navSearch}
            onChange={(e) => setNavSearch(e.target.value)}
          />
          <kbd>⌘K</kbd>
        </label>

        <nav className="side-nav" aria-label="School dashboard navigation">
          {navGroups.map((group) => {
            const visibleItems = group.items.filter(
              (item) =>
                navSearch.length === 0 ||
                item.label.toLowerCase().includes(navSearch.toLowerCase()),
            );
            if (visibleItems.length === 0) return null;
            return (
              <div className="nav-group" key={group.name}>
                <p>{group.name}</p>
                {visibleItems.map(({ label, icon: Icon, badge }) => (
                  <button
                    key={label}
                    type="button"
                    aria-current={activeView === label ? "page" : undefined}
                    className={`nav-item ${activeView === label ? "nav-active" : ""}`}
                    onClick={() => goTo(label)}
                  >
                    <Icon size={16} />
                    <span>{label}</span>
                    {badge ? <b className="nav-badge">{badge}</b> : null}
                    {label === "Attendance" ? <i className="nav-dot" /> : null}
                  </button>
                ))}
              </div>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <button
            type="button"
            className={`nav-item ${activeView === "Roles & Access" ? "nav-active" : ""}`}
            onClick={() => goTo("Roles & Access")}
          >
            <Settings2 size={16} />
            <span>Roles & access</span>
          </button>

          <div className="relative">
            <button
              type="button"
              className="profile-row"
              onClick={() => setRoleMenuOpen((o) => !o)}
            >
              <Avatar initials={persona.initials} tone="user" />
              <span>
                <b>{persona.name}</b>
                <small>{persona.subtitle}</small>
              </span>
              <MoreHorizontal size={16} />
            </button>

            {roleMenuOpen ? (
              <div className="popover-menu" style={{ top: "auto", bottom: "calc(100% + 6px)" }}>
                <div className="popover-menu-title">Switch Active Role</div>
                {(["Admin", "Teacher", "Student", "Parent"] as UserRole[]).map((role) => (
                  <button
                    key={role}
                    type="button"
                    className={`popover-menu-item ${
                      state.activeRole === role ? "is-active" : ""
                    }`}
                    onClick={() => {
                      updateState((prev) => ({ ...prev, activeRole: role }));
                      setRoleMenuOpen(false);
                      notify(`Previewing dashboard as ${role}.`);
                    }}
                  >
                    <span>
                      {role} ({ROLE_PERSONA[role].name})
                    </span>
                    {state.activeRole === role ? <Check size={13} /> : null}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </aside>

      {sidebarOpen ? (
        <button
          type="button"
          className="mobile-scrim"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
        />
      ) : null}

      <main className="main-shell">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu"
              aria-label="Open navigation"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={19} />
            </button>
            <span className="breadcrumb-muted">Aster Academy</span>
            <ChevronRight size={14} />
            <b>{activeView}</b>
            <span className="role-chip hidden sm:inline-flex">{state.activeRole}</span>
          </div>

          <div className="topbar-actions">
            <button
              type="button"
              className="global-search"
              onClick={() => setCommandOpen(true)}
            >
              <Search size={15} />
              <span className="flex-1 text-left text-xs text-muted-foreground">
                Search students, modules, papers…
              </span>
              <kbd>⌘K</kbd>
            </button>

            <button
              type="button"
              className={`topbar-icon ${noticeOpen ? "topbar-icon-active" : ""}`}
              aria-label="Notifications"
              onClick={() => setNoticeOpen((o) => !o)}
            >
              <Bell size={18} />
              {unreadNotifications > 0 ? <i className="topbar-icon-dot" /> : null}
            </button>

            <button
              type="button"
              className="topbar-icon"
              aria-label="Help and shortcuts"
              onClick={() => setHelpOpen(true)}
            >
              <LifeBuoy size={18} />
            </button>

            <span className="topbar-divider" />

            <button
              type="button"
              className="top-avatar"
              aria-label="Account role menu"
              onClick={() => goTo("Roles & Access")}
              title={`${persona.name} (${state.activeRole})`}
            >
              {persona.initials}
            </button>
          </div>

          {noticeOpen ? (
            <div className="notification-popover">
              <div className="notification-popover-head">
                <b>Notifications ({unreadNotifications} new)</b>
                <div className="flex items-center gap-2">
                  {unreadNotifications > 0 ? (
                    <button
                      type="button"
                      className="text-button"
                      onClick={() =>
                        updateState((prev) => ({
                          ...prev,
                          notifications: prev.notifications.map((n) => ({ ...n, read: true })),
                        }))
                      }
                    >
                      Mark all read
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => setNoticeOpen(false)}
                    aria-label="Close notifications"
                  >
                    <X size={15} />
                  </button>
                </div>
              </div>
              <div className="max-h-72 overflow-y-auto">
                {state.notifications.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`notification-item ${item.read ? "is-read" : ""}`}
                    onClick={() => {
                      updateState((prev) => ({
                        ...prev,
                        notifications: prev.notifications.map((n) =>
                          n.id === item.id ? { ...n, read: true } : n,
                        ),
                      }));
                      goTo(item.targetView);
                    }}
                  >
                    <span
                      className={`notification-dot ${
                        item.tone === "amber"
                          ? "notification-amber"
                          : item.tone === "mint"
                            ? "notification-mint"
                            : ""
                      }`}
                    />
                    <p>
                      <b>{item.title}</b>
                      <small>
                        {item.detail} · {item.time}
                      </small>
                    </p>
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="text-button mt-2"
                onClick={() => goTo("Announcements")}
              >
                View all announcements <ArrowRight size={14} />
              </button>
            </div>
          ) : null}
        </header>

        <div className="content-shell">
          <div className="page-heading">
            <div className="min-w-0">
              <p className="eyebrow">
                {activeView === "Dashboard" ? todayLabel.toUpperCase() : copy.eyebrow}
              </p>
              <h1>
                {activeView === "Dashboard"
                  ? `Welcome back, ${persona.name.split(" ")[0]}`
                  : copy.title}
              </h1>
              <p className="page-description">{copy.description}</p>
            </div>
          </div>

          {renderActiveView()}

          <footer className="app-footer">
            <span>Aster International Academy · Persistent local demo workspace</span>
            <span>
              <i /> All 19 school modules synced
            </span>
          </footer>
        </div>
      </main>

      {toast ? (
        <div className="toast-message" role="status" aria-live="polite">
          <span className="toast-check">
            <Check size={14} />
          </span>
          <span>{toast}</span>
          <button type="button" aria-label="Dismiss message" onClick={() => setToast("")}>
            <X size={14} />
          </button>
        </div>
      ) : null}

      <CommandPalette
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        onNavigate={goTo}
        onResetDemo={() => {
          resetDemoData();
          notify("Demo workspace reset to initial seed data.");
        }}
      />

      {helpOpen ? (
        <ModalShell eyebrow="WORKSPACE GUIDE" title="Help & keyboard shortcuts" onClose={() => setHelpOpen(false)}>
          <div className="space-y-4 text-xs">
            <div className="rounded-xl border border-border bg-muted/40 p-3.5 space-y-2">
              <b className="text-sm">Local Persistence Active</b>
              <p className="text-muted-foreground leading-relaxed">
                All attendance registers, fee payments, receipts, mock test scores, PTM bookings,
                library loans, and messages are saved automatically in your browser’s{" "}
                <code>localStorage</code>.
              </p>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
                <span>Open Command Palette</span>
                <kbd className="rounded border border-border bg-muted px-2 py-0.5 font-mono text-[11px]">
                  ⌘ K / Ctrl K
                </kbd>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
                <span>Switch Role Preview (Admin / Teacher / Student / Parent)</span>
                <span className="text-muted-foreground">Bottom-left profile menu</span>
              </div>
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="button button-secondary"
                onClick={() => {
                  resetDemoData();
                  setHelpOpen(false);
                  notify("Demo data reset to defaults.");
                }}
              >
                <RotateCcw size={14} /> Reset demo data
              </button>
              <button
                type="button"
                className="button button-primary"
                onClick={() => setHelpOpen(false)}
              >
                Got it
              </button>
            </div>
          </div>
        </ModalShell>
      ) : null}
    </div>
  );
}
