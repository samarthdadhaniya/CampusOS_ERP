import {
  ArrowRight,
  Bus,
  Eye,
  Mail,
  MapPin,
  Phone,
  Plus,
  Search,
  Star,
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
import { CLASS_NAMES } from "@/data/seed-school-data";
import { createClientId, useSchoolStore } from "@/hooks/use-school-store";
import { getInitials } from "@/lib/school-demo-rules";
import type { Student, Teacher, View } from "@/types/school";

export function StudentsView({ onNotify }: { onNotify: (msg: string) => void }) {
  const { state, updateState, logActivity } = useSchoolStore();
  const [query, setQuery] = useState("");
  const [classFilter, setClassFilter] = useState("All classes");
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Student | null>(null);

  const filtered = useMemo(
    () =>
      state.students.filter(
        (s) =>
          (classFilter === "All classes" || s.className === classFilter) &&
          `${s.name} ${s.roll} ${s.parent}`.toLowerCase().includes(query.toLowerCase()),
      ),
    [state.students, classFilter, query],
  );

  const handleAddStudent = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const val = (k: string) => String(form.get(k) ?? "").trim();
    const name = val("name");
    const student: Student = {
      id: createClientId("stu"),
      name,
      initials: getInitials(name),
      roll: val("roll") || String(1010 + state.students.length),
      className: val("className"),
      email: val("email") || `${name.toLowerCase().replace(/\s+/g, ".")}@aster.edu`,
      phone: val("phone") || "+91 98200 10000",
      dob: val("dob") || "2011-06-15",
      bloodGroup: val("bloodGroup") || "O+",
      address: val("address") || "Aster Campus Neighborhood",
      admissionDate: "2026-12-13",
      parent: val("parent"),
      parentEmail: val("parentEmail"),
      parentPhone: val("parentPhone") || "+91 98200 10001",
      attendanceRate: 100,
      gpa: "9.0",
      feeStatus: "Up to date",
      transportRoute: val("transportRoute") || "Self-commute",
    };

    updateState((prev) => ({ ...prev, students: [student, ...prev.students] }));
    logActivity("Admissions", `enrolled ${student.name} in ${student.className}`, "Students", "mint");
    onNotify(`Added student profile for ${student.name}.`);
    setAddOpen(false);
  };

  const handleDelete = (student: Student) => {
    updateState((prev) => ({
      ...prev,
      students: prev.students.filter((s) => s.id !== student.id),
    }));
    onNotify(`Removed ${student.name} from student directory.`);
    setDeleteTarget(null);
    if (selectedStudent?.id === student.id) setSelectedStudent(null);
  };

  return (
    <div className="view-enter space-y-4">
      <Panel>
        <div className="panel-heading">
          <div>
            <p className="eyebrow">ASTER ACADEMY · STUDENTS</p>
            <h2>Student directory & profiles</h2>
          </div>
          <button
            type="button"
            className="button button-primary"
            onClick={() => setAddOpen(true)}
          >
            <Plus size={15} /> Add student
          </button>
        </div>

        <div className="table-toolbar">
          <label className="search-control">
            <Search size={16} />
            <input
              aria-label="Search students"
              placeholder="Search by name, roll no, or parent…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <select
            aria-label="Filter students by class"
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
          >
            <option>All classes</option>
            {CLASS_NAMES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <span className="table-count">{filtered.length} students</span>
        </div>

        {filtered.length > 0 ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>STUDENT</th>
                  <th>ROLL</th>
                  <th>CLASS</th>
                  <th>PARENT / GUARDIAN</th>
                  <th>ATTENDANCE</th>
                  <th>GPA</th>
                  <th>FEE STATUS</th>
                  <th className="align-right">PROFILE</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((stu) => (
                  <tr key={stu.id}>
                    <td>
                      <div className="person-cell">
                        <Avatar initials={stu.initials} />
                        <div>
                          <b>{stu.name}</b>
                          <small>{stu.email}</small>
                        </div>
                      </div>
                    </td>
                    <td className="muted-cell">{stu.roll}</td>
                    <td>{stu.className}</td>
                    <td>
                      <div>
                        <span className="text-foreground">{stu.parent}</span>
                        <span className="block text-[11px] text-muted-foreground">
                          {stu.parentPhone}
                        </span>
                      </div>
                    </td>
                    <td>{stu.attendanceRate}%</td>
                    <td>
                      <b>{stu.gpa}</b>
                    </td>
                    <td>
                      <StatusPill status={stu.feeStatus} />
                    </td>
                    <td className="align-right">
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          className="button button-secondary button-small"
                          onClick={() => setSelectedStudent(stu)}
                        >
                          <Eye size={13} /> Profile
                        </button>
                        <button
                          type="button"
                          className="icon-button"
                          aria-label={`Remove ${stu.name}`}
                          onClick={() => setDeleteTarget(stu)}
                        >
                          <Trash2 size={14} />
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
            title="No students match"
            description="Try a different search or class filter."
          />
        )}
      </Panel>

      {selectedStudent ? (
        <ModalShell
          eyebrow={`ROLL ${selectedStudent.roll} · ${selectedStudent.className}`}
          title={selectedStudent.name}
          wide
          onClose={() => setSelectedStudent(null)}
        >
          {(() => {
            const studentMarks = state.marks.filter((m) => m.studentId === selectedStudent.id);
            return (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-4 rounded-xl border border-border bg-muted/30 p-4">
                  <Avatar initials={selectedStudent.initials} size="large" tone="violet" />
                  <div className="flex-1 min-w-[200px]">
                    <div className="flex flex-wrap items-center gap-2">
                      <b className="text-base">{selectedStudent.name}</b>
                      <StatusPill status={selectedStudent.feeStatus} />
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Admitted: {selectedStudent.admissionDate} · DOB: {selectedStudent.dob} · Blood
                      Group: {selectedStudent.bloodGroup}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="block text-[11px] text-muted-foreground">Cumulative GPA</span>
                    <b className="text-xl font-extrabold text-primary">{selectedStudent.gpa}</b>
                  </div>
                </div>

                <div className="grid gap-3 md:grid-cols-2 text-xs">
                  <div className="rounded-xl border border-border p-3.5 space-y-2">
                    <b className="uppercase tracking-wider text-[10px] text-muted-foreground">
                      Contact & Transport
                    </b>
                    <p className="flex items-center gap-2">
                      <Mail size={13} className="text-primary" /> {selectedStudent.email}
                    </p>
                    <p className="flex items-center gap-2">
                      <Phone size={13} className="text-primary" /> {selectedStudent.phone}
                    </p>
                    <p className="flex items-center gap-2">
                      <MapPin size={13} className="text-primary" /> {selectedStudent.address}
                    </p>
                    <p className="flex items-center gap-2">
                      <Bus size={13} className="text-primary" /> {selectedStudent.transportRoute}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border p-3.5 space-y-2">
                    <b className="uppercase tracking-wider text-[10px] text-muted-foreground">
                      Parent / Guardian Information
                    </b>
                    <p>
                      Guardian: <b>{selectedStudent.parent}</b>
                    </p>
                    <p className="flex items-center gap-2">
                      <Mail size={13} className="text-primary" /> {selectedStudent.parentEmail}
                    </p>
                    <p className="flex items-center gap-2">
                      <Phone size={13} className="text-primary" /> {selectedStudent.parentPhone}
                    </p>
                    <p>
                      Attendance Rate: <b>{selectedStudent.attendanceRate}%</b>
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-border p-3.5">
                  <b className="text-xs uppercase tracking-wider text-muted-foreground">
                    Academic Assessment Records
                  </b>
                  {studentMarks.length > 0 ? (
                    <div className="mt-2 space-y-1.5">
                      {studentMarks.map((mk) => (
                        <div
                          key={mk.id}
                          className="flex items-center justify-between rounded-lg bg-muted/40 px-3 py-2 text-xs"
                        >
                          <span>
                            <b>{mk.subject}</b> · {mk.remarks}
                          </span>
                          <b>
                            {mk.marksObtained} / {mk.maxMarks}
                          </b>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-2 text-xs text-muted-foreground">
                      No term examination marks recorded yet.
                    </p>
                  )}
                </div>
              </div>
            );
          })()}
        </ModalShell>
      ) : null}

      {addOpen ? (
        <ModalShell title="Admit new student" onClose={() => setAddOpen(false)}>
          <form onSubmit={handleAddStudent}>
            <div className="modal-fields">
              <label>
                Full name
                <input name="name" placeholder="e.g. Maya Chen" required />
              </label>
              <label>
                Roll number
                <input name="roll" placeholder="e.g. 1012" required />
              </label>
              <label>
                Class
                <select name="className" defaultValue="Grade 10A">
                  {CLASS_NAMES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label>
                Blood group
                <input name="bloodGroup" defaultValue="O+" />
              </label>
              <label>
                Parent / guardian name
                <input name="parent" placeholder="Full name" required />
              </label>
              <label>
                Guardian email
                <input name="parentEmail" type="email" placeholder="family@example.com" required />
              </label>
              <label>
                Guardian phone
                <input name="parentPhone" placeholder="+91 98200 10001" required />
              </label>
              <label>
                Transport route
                <select name="transportRoute" defaultValue="Self-commute">
                  <option>Self-commute</option>
                  {state.routes.map((r) => (
                    <option key={r.id}>{r.routeName}</option>
                  ))}
                </select>
              </label>
              <label className="span-full">
                Residential address
                <input name="address" placeholder="Street, sector, city" />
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
                  Save student
                </button>
              </div>
            </div>
          </form>
        </ModalShell>
      ) : null}

      {deleteTarget ? (
        <ConfirmDialog
          title="Remove student record?"
          message={`Remove ${deleteTarget.name} (${deleteTarget.className}) from the active student directory?`}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => handleDelete(deleteTarget)}
        />
      ) : null}
    </div>
  );
}

export function TeachersView({
  onNotify,
  onNavigate,
}: {
  onNotify: (msg: string) => void;
  onNavigate: (view: View) => void;
}) {
  const { state, updateState, logActivity } = useSchoolStore();
  const [query, setQuery] = useState("");
  const [deptFilter, setDeptFilter] = useState("All departments");
  const [selectedTeacher, setSelectedTeacher] = useState<Teacher | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const departments = useMemo(
    () => Array.from(new Set(state.teachers.map((t) => t.department))),
    [state.teachers],
  );

  const filtered = useMemo(
    () =>
      state.teachers.filter(
        (t) =>
          (deptFilter === "All departments" || t.department === deptFilter) &&
          `${t.name} ${t.subjects} ${t.department}`
            .toLowerCase()
            .includes(query.toLowerCase()),
      ),
    [state.teachers, deptFilter, query],
  );

  const cycleStatus = (teacher: Teacher) => {
    const order: Teacher["status"][] = ["Available", "In class", "On leave"];
    const next = order[(order.indexOf(teacher.status) + 1) % order.length] ?? "Available";
    updateState((prev) => ({
      ...prev,
      teachers: prev.teachers.map((t) => (t.id === teacher.id ? { ...t, status: next } : t)),
    }));
    onNotify(`${teacher.name} status updated to ${next}.`);
  };

  const handleAddTeacher = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const val = (k: string) => String(form.get(k) ?? "").trim();
    const name = val("name");
    const teacher: Teacher = {
      id: createClientId("tch"),
      name,
      initials: getInitials(name),
      subjects: val("subjects"),
      classes: val("classes"),
      email: val("email"),
      phone: val("phone") || "+91 98111 20199",
      department: val("department") || "STEM",
      experienceYears: Number(val("experienceYears")) || 4,
      rating: 4.8,
      officeHours: val("officeHours") || "Mon & Thu · 2:00 PM – 3:30 PM",
      status: "Available",
    };

    updateState((prev) => ({ ...prev, teachers: [teacher, ...prev.teachers] }));
    logActivity("HR Desk", `added ${teacher.name} to Teaching Faculty`, "Teachers", "blue");
    onNotify(`Added ${teacher.name} to faculty directory.`);
    setAddOpen(false);
  };

  return (
    <div className="view-enter space-y-4">
      <Panel>
        <div className="panel-heading">
          <div>
            <p className="eyebrow">ASTER ACADEMY · FACULTY</p>
            <h2>Teaching team & performance</h2>
          </div>
          <button
            type="button"
            className="button button-primary"
            onClick={() => setAddOpen(true)}
          >
            <Plus size={15} /> Add teacher
          </button>
        </div>

        <div className="table-toolbar">
          <label className="search-control">
            <Search size={16} />
            <input
              aria-label="Search teachers"
              placeholder="Search faculty or subjects…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <select
            aria-label="Filter by department"
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
          >
            <option>All departments</option>
            {departments.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
          <span className="table-count">{filtered.length} teachers</span>
        </div>

        {filtered.length > 0 ? (
          <div className="teacher-grid">
            {filtered.map((teacher) => (
              <article className="teacher-card" key={teacher.id}>
                <Avatar initials={teacher.initials} size="large" tone="violet" />
                <button
                  type="button"
                  className="status-pill pill-brand"
                  style={{ position: "absolute", top: 14, right: 14 }}
                  onClick={() => cycleStatus(teacher)}
                  title="Click to cycle availability status"
                >
                  {teacher.status}
                </button>
                <h3>{teacher.name}</h3>
                <p>
                  {teacher.subjects} · {teacher.department}
                </p>
                <div className="mt-2 flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1 text-amber-600 font-semibold">
                    <Star size={13} className="fill-current" /> {teacher.rating}
                  </span>
                  <span>{teacher.experienceYears} yrs exp</span>
                </div>
                <div className="teacher-card-foot">
                  <span>{teacher.classes}</span>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      className="text-button"
                      onClick={() => setSelectedTeacher(teacher)}
                    >
                      Profile
                    </button>
                    <button
                      type="button"
                      className="text-button"
                      onClick={() => {
                        onNavigate("Communication");
                        onNotify(`Opened inbox to message ${teacher.name}.`);
                      }}
                    >
                      Message <ArrowRight size={13} />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState
            title="No teachers match"
            description="Adjust your department filter or search query."
          />
        )}
      </Panel>

      {selectedTeacher ? (
        <ModalShell
          eyebrow={`${selectedTeacher.department.toUpperCase()} DEPARTMENT`}
          title={selectedTeacher.name}
          wide
          onClose={() => setSelectedTeacher(null)}
        >
          {(() => {
            const teacherSlots = state.timetable.filter(
              (s) => s.teacher === selectedTeacher.name,
            );
            return (
              <div className="space-y-4 text-xs">
                <div className="flex flex-wrap items-center gap-4 rounded-xl border border-border bg-muted/30 p-4">
                  <Avatar initials={selectedTeacher.initials} size="large" tone="violet" />
                  <div className="flex-1">
                    <b className="text-base">{selectedTeacher.name}</b>
                    <p className="text-muted-foreground">
                      {selectedTeacher.subjects} · Classes: {selectedTeacher.classes}
                    </p>
                  </div>
                  <StatusPill status={selectedTeacher.status} />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-border p-3 space-y-1.5">
                    <span className="text-muted-foreground">Contact & Office Hours</span>
                    <p>{selectedTeacher.email}</p>
                    <p>{selectedTeacher.phone}</p>
                    <p>
                      <b>Office Hours:</b> {selectedTeacher.officeHours}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border p-3 space-y-1.5">
                    <span className="text-muted-foreground">Performance & Experience</span>
                    <p>
                      Student Feedback Rating: <b>{selectedTeacher.rating} / 5.0 ★</b>
                    </p>
                    <p>
                      Teaching Experience: <b>{selectedTeacher.experienceYears} years</b>
                    </p>
                    <p>
                      Assigned Weekly Sessions: <b>{teacherSlots.length} periods</b>
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-border p-3">
                  <b className="text-[11px] uppercase tracking-wider text-muted-foreground">
                    Weekly Schedule
                  </b>
                  {teacherSlots.length > 0 ? (
                    <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
                      {teacherSlots.map((slot) => (
                        <div
                          key={slot.id}
                          className="flex items-center justify-between rounded-lg bg-muted/50 px-3 py-2"
                        >
                          <span>
                            <b>
                              {slot.day} {slot.time}
                            </b>{" "}
                            · {slot.subject}
                          </span>
                          <span className="text-muted-foreground">
                            {slot.className} ({slot.room})
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-2 text-muted-foreground">
                      No timetable entries assigned yet.
                    </p>
                  )}
                </div>
              </div>
            );
          })()}
        </ModalShell>
      ) : null}

      {addOpen ? (
        <ModalShell title="Add faculty member" onClose={() => setAddOpen(false)}>
          <form onSubmit={handleAddTeacher}>
            <div className="modal-fields">
              <label>
                Full name
                <input name="name" placeholder="e.g. Dr. Kavita Rao" required />
              </label>
              <label>
                Department
                <input name="department" defaultValue="STEM" required />
              </label>
              <label>
                Subjects
                <input name="subjects" placeholder="e.g. Physics · Astronomy" required />
              </label>
              <label>
                Assigned classes
                <input name="classes" placeholder="e.g. Grade 10A, Grade 12A" required />
              </label>
              <label>
                Email
                <input name="email" type="email" placeholder="faculty@aster.edu" required />
              </label>
              <label>
                Experience (years)
                <input name="experienceYears" type="number" defaultValue={5} min={1} max={45} />
              </label>
              <label className="span-full">
                Office hours
                <input name="officeHours" defaultValue="Tue & Thu · 2:00 PM – 3:30 PM" />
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
                  Save teacher
                </button>
              </div>
            </div>
          </form>
        </ModalShell>
      ) : null}
    </div>
  );
}
