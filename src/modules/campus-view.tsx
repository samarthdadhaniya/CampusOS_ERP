import {
  BookOpen,
  Bus,
  CheckCircle2,
  LibraryBig,
  MapPin,
  Phone,
  Plus,
  Search,
  UserPlus,
} from "lucide-react";
import { useMemo, useState } from "react";

import { EmptyState, ModalShell, Panel, StatusPill } from "@/components/school-ui";
import { createClientId, useSchoolStore } from "@/hooks/use-school-store";
import type { LibraryBook, LibraryLoan, TransportRoute } from "@/types/school";

export function LibraryView({ onNotify }: { onNotify: (msg: string) => void }) {
  const { state, updateState, logActivity } = useSchoolStore();
  const [tab, setTab] = useState<"books" | "loans">("books");
  const [query, setQuery] = useState("");
  const [addBookOpen, setAddBookOpen] = useState(false);
  const [issueBook, setIssueBook] = useState<LibraryBook | null>(null);

  const filteredBooks = useMemo(
    () =>
      state.books.filter((b) =>
        `${b.title} ${b.author} ${b.category} ${b.isbn}`
          .toLowerCase()
          .includes(query.toLowerCase()),
      ),
    [state.books, query],
  );

  const handleIssue = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!issueBook) return;
    const form = new FormData(event.currentTarget);
    const studentId = String(form.get("studentId") ?? "");
    const dueDate = String(form.get("dueDate") ?? "2026-12-27");
    const student = state.students.find((s) => s.id === studentId);
    if (!student) return;

    const loan: LibraryLoan = {
      id: createClientId("loan"),
      bookId: issueBook.id,
      bookTitle: issueBook.title,
      studentName: student.name,
      className: student.className,
      issuedDate: "2026-12-13",
      dueDate,
      status: "Issued",
    };

    updateState((prev) => ({
      ...prev,
      books: prev.books.map((b) =>
        b.id === issueBook.id
          ? { ...b, availableCopies: Math.max(0, b.availableCopies - 1) }
          : b,
      ),
      loans: [loan, ...prev.loans],
    }));
    logActivity("Library Desk", `issued "${issueBook.title}" to ${student.name}`, "School Library");
    onNotify(`Issued "${issueBook.title}" to ${student.name}.`);
    setIssueBook(null);
  };

  const handleReturn = (loan: LibraryLoan) => {
    updateState((prev) => ({
      ...prev,
      loans: prev.loans.map((l) =>
        l.id === loan.id
          ? { ...l, status: "Returned", returnedDate: "2026-12-13" }
          : l,
      ),
      books: prev.books.map((b) =>
        b.id === loan.bookId
          ? { ...b, availableCopies: Math.min(b.totalCopies, b.availableCopies + 1) }
          : b,
      ),
    }));
    logActivity("Library Desk", `returned "${loan.bookTitle}" from ${loan.studentName}`, "School Library", "mint");
    onNotify(`Marked "${loan.bookTitle}" as returned.`);
  };

  const handleAddBook = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const val = (k: string) => String(form.get(k) ?? "").trim();
    const copies = Number(val("totalCopies")) || 4;
    const book: LibraryBook = {
      id: createClientId("bk"),
      title: val("title"),
      author: val("author"),
      isbn: val("isbn") || "978-0-14-312774-1",
      category: val("category"),
      shelf: val("shelf") || "Shelf A2",
      totalCopies: copies,
      availableCopies: copies,
      gradeRange: val("gradeRange") || "Grade 8–12",
    };
    updateState((prev) => ({ ...prev, books: [book, ...prev.books] }));
    onNotify(`Added "${book.title}" to library inventory.`);
    setAddBookOpen(false);
  };

  return (
    <div className="view-enter space-y-4">
      <Panel>
        <div className="panel-heading">
          <div>
            <p className="eyebrow">CAMPUS LIBRARY</p>
            <h2>Book inventory & circulation</h2>
          </div>
          <div className="toolbar-actions">
            <div className="segmented-tabs">
              <button
                type="button"
                className={tab === "books" ? "is-active" : ""}
                onClick={() => setTab("books")}
              >
                Book Inventory ({state.books.length})
              </button>
              <button
                type="button"
                className={tab === "loans" ? "is-active" : ""}
                onClick={() => setTab("loans")}
              >
                Issue & Return ({state.loans.filter((l) => l.status !== "Returned").length} active)
              </button>
            </div>
            <button
              type="button"
              className="button button-primary"
              onClick={() => setAddBookOpen(true)}
            >
              <Plus size={15} /> Add book
            </button>
          </div>
        </div>

        {tab === "books" ? (
          <>
            <div className="table-toolbar">
              <label className="search-control">
                <Search size={16} />
                <input
                  aria-label="Search library books"
                  placeholder="Search title, author, ISBN, or shelf…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </label>
              <span className="table-count">{filteredBooks.length} titles</span>
            </div>

            {filteredBooks.length > 0 ? (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>BOOK</th>
                      <th>CATEGORY</th>
                      <th>SHELF</th>
                      <th>COPIES</th>
                      <th>STATUS</th>
                      <th className="align-right">ACTION</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredBooks.map((book) => (
                      <tr key={book.id}>
                        <td>
                          <div className="person-cell">
                            <span className="file-tile">
                              <LibraryBig size={16} />
                            </span>
                            <div>
                              <b>{book.title}</b>
                              <small>
                                {book.author} · {book.isbn}
                              </small>
                            </div>
                          </div>
                        </td>
                        <td>{book.category}</td>
                        <td>{book.shelf}</td>
                        <td>
                          <b>{book.availableCopies}</b> / {book.totalCopies}
                        </td>
                        <td>
                          <StatusPill
                            status={book.availableCopies > 0 ? "Available" : "Issued"}
                          />
                        </td>
                        <td className="align-right">
                          <button
                            type="button"
                            className="button button-primary button-small"
                            disabled={book.availableCopies === 0}
                            onClick={() => setIssueBook(book)}
                          >
                            Issue book
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState
                title="No books found"
                description="Try another title, author, or ISBN."
              />
            )}
          </>
        ) : (
          <div className="table-wrap mt-4">
            <table>
              <thead>
                <tr>
                  <th>BOOK</th>
                  <th>STUDENT</th>
                  <th>ISSUED</th>
                  <th>DUE DATE</th>
                  <th>STATUS</th>
                  <th className="align-right">ACTION</th>
                </tr>
              </thead>
              <tbody>
                {state.loans.map((loan) => (
                  <tr key={loan.id}>
                    <td>
                      <b>{loan.bookTitle}</b>
                    </td>
                    <td>
                      {loan.studentName} · <span className="muted-cell">{loan.className}</span>
                    </td>
                    <td className="muted-cell">{loan.issuedDate}</td>
                    <td className="muted-cell">{loan.dueDate}</td>
                    <td>
                      <StatusPill status={loan.status} />
                    </td>
                    <td className="align-right">
                      {loan.status !== "Returned" ? (
                        <button
                          type="button"
                          className="button button-secondary button-small"
                          onClick={() => handleReturn(loan)}
                        >
                          <CheckCircle2 size={13} /> Return book
                        </button>
                      ) : (
                        <span className="muted-cell">Returned {loan.returnedDate}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {issueBook ? (
        <ModalShell title={`Issue · ${issueBook.title}`} onClose={() => setIssueBook(null)}>
          <form onSubmit={handleIssue}>
            <div className="modal-fields">
              <div className="booking-summary">
                <BookOpen size={17} />
                <span>
                  {issueBook.title} by {issueBook.author}
                  <small>
                    {issueBook.availableCopies} copies available on {issueBook.shelf}
                  </small>
                </span>
              </div>
              <label>
                Select student
                <select name="studentId" defaultValue={state.students[0]?.id ?? "s01"}>
                  {state.students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.className})
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Return due date
                <input name="dueDate" type="date" defaultValue="2026-12-27" required />
              </label>
            </div>
            <div className="modal-footer">
              <span />
              <div>
                <button
                  type="button"
                  className="button button-secondary"
                  onClick={() => setIssueBook(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="button button-primary">
                  Confirm issue
                </button>
              </div>
            </div>
          </form>
        </ModalShell>
      ) : null}

      {addBookOpen ? (
        <ModalShell title="Add book to catalog" onClose={() => setAddBookOpen(false)}>
          <form onSubmit={handleAddBook}>
            <div className="modal-fields">
              <label className="span-full">
                Book title
                <input name="title" placeholder="e.g. Concepts of Physics" required />
              </label>
              <label>
                Author
                <input name="author" placeholder="Author name" required />
              </label>
              <label>
                Category
                <input name="category" defaultValue="Science" required />
              </label>
              <label>
                Shelf location
                <input name="shelf" defaultValue="Shelf A3" required />
              </label>
              <label>
                Total copies
                <input name="totalCopies" type="number" defaultValue={5} min={1} max={100} />
              </label>
            </div>
            <div className="modal-footer">
              <span />
              <div>
                <button
                  type="button"
                  className="button button-secondary"
                  onClick={() => setAddBookOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="button button-primary">
                  Add book
                </button>
              </div>
            </div>
          </form>
        </ModalShell>
      ) : null}
    </div>
  );
}

export function TransportView({ onNotify }: { onNotify: (msg: string) => void }) {
  const { state, updateState, logActivity } = useSchoolStore();
  const [addRouteOpen, setAddRouteOpen] = useState(false);
  const [assignRoute, setAssignRoute] = useState<TransportRoute | null>(null);

  const cycleRouteStatus = (route: TransportRoute) => {
    const order: TransportRoute["status"][] = ["On route", "At school", "Maintenance"];
    const next = order[(order.indexOf(route.status) + 1) % order.length] ?? "On route";
    updateState((prev) => ({
      ...prev,
      routes: prev.routes.map((r) => (r.id === route.id ? { ...r, status: next } : r)),
    }));
    onNotify(`${route.routeName} marked as ${next}.`);
  };

  const handleAddRoute = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const val = (k: string) => String(form.get(k) ?? "").trim();
    const newRoute: TransportRoute = {
      id: createClientId("tr"),
      routeName: val("routeName"),
      busNumber: val("busNumber"),
      vehiclePlate: val("vehiclePlate") || "MH-01-AS-9090",
      driverName: val("driverName"),
      driverPhone: val("driverPhone") || "+91 98220 11299",
      capacity: Number(val("capacity")) || 36,
      stops: val("stops")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      departureTime: val("departureTime") || "07:30 AM",
      status: "At school",
      students: [],
    };
    updateState((prev) => ({ ...prev, routes: [...prev.routes, newRoute] }));
    logActivity("Transport Desk", `added ${newRoute.routeName}`, "Transport");
    onNotify(`Added "${newRoute.routeName}".`);
    setAddRouteOpen(false);
  };

  const handleAssignStudent = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!assignRoute) return;
    const form = new FormData(event.currentTarget);
    const studentId = String(form.get("studentId") ?? "");
    const stop = String(form.get("stop") ?? "");
    const student = state.students.find((s) => s.id === studentId);
    if (!student) return;

    updateState((prev) => ({
      ...prev,
      routes: prev.routes.map((r) =>
        r.id === assignRoute.id
          ? {
              ...r,
              students: [
                ...r.students.filter((st) => st.studentName !== student.name),
                { studentName: student.name, className: student.className, stop },
              ],
            }
          : r,
      ),
      students: prev.students.map((s) =>
        s.id === student.id ? { ...s, transportRoute: assignRoute.routeName } : s,
      ),
    }));
    onNotify(`Assigned ${student.name} to ${assignRoute.routeName}.`);
    setAssignRoute(null);
  };

  return (
    <div className="view-enter space-y-4">
      <Panel>
        <div className="panel-heading">
          <div>
            <p className="eyebrow">CAMPUS FLEET & ROUTES</p>
            <h2>Transport routes & student allocation</h2>
          </div>
          <button
            type="button"
            className="button button-primary"
            onClick={() => setAddRouteOpen(true)}
          >
            <Plus size={15} /> Add route
          </button>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {state.routes.map((route) => {
            const pct = Math.min(
              100,
              Math.round((route.students.length / Math.max(1, route.capacity)) * 100),
            );
            return (
              <article
                key={route.id}
                className="rounded-2xl border border-border p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span className="file-tile">
                      <Bus size={18} />
                    </span>
                    <div>
                      <b className="text-sm">{route.routeName}</b>
                      <span className="block text-xs text-muted-foreground">
                        {route.busNumber} · {route.vehiclePlate} · Departs {route.departureTime}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => cycleRouteStatus(route)}
                    title="Click to cycle route status"
                  >
                    <StatusPill status={route.status} />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                  <span>
                    Driver: <b className="text-foreground">{route.driverName}</b>
                  </span>
                  <span className="flex items-center gap-1">
                    <Phone size={12} /> {route.driverPhone}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {route.stops.map((stop) => (
                    <span
                      key={stop}
                      className="inline-flex items-center gap-1 rounded-md border border-border bg-muted/50 px-2 py-0.5 text-[11px]"
                    >
                      <MapPin size={10} className="text-primary" /> {stop}
                    </span>
                  ))}
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-muted-foreground">
                    <span>Allocated riders</span>
                    <b>
                      {route.students.length} / {route.capacity} seats
                    </b>
                  </div>
                  <div className="progress-track">
                    <i style={{ width: `${pct}%` }} />
                  </div>
                </div>

                <div className="border-t border-border pt-2.5 flex items-center justify-between gap-2">
                  <span className="truncate text-[11px] text-muted-foreground">
                    {route.students.map((s) => s.studentName).join(", ") || "No riders assigned"}
                  </span>
                  <button
                    type="button"
                    className="button button-secondary button-small"
                    onClick={() => setAssignRoute(route)}
                  >
                    <UserPlus size={13} /> Assign student
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </Panel>

      {assignRoute ? (
        <ModalShell
          title={`Assign student · ${assignRoute.routeName}`}
          onClose={() => setAssignRoute(null)}
        >
          <form onSubmit={handleAssignStudent}>
            <div className="modal-fields">
              <label>
                Student
                <select name="studentId" defaultValue={state.students[0]?.id ?? "s01"}>
                  {state.students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.className})
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Boarding stop
                <select name="stop" defaultValue={assignRoute.stops[0] ?? "Main Gate"}>
                  {assignRoute.stops.map((st) => (
                    <option key={st}>{st}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="modal-footer">
              <span />
              <div>
                <button
                  type="button"
                  className="button button-secondary"
                  onClick={() => setAssignRoute(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="button button-primary">
                  Assign rider
                </button>
              </div>
            </div>
          </form>
        </ModalShell>
      ) : null}

      {addRouteOpen ? (
        <ModalShell title="Add transport route" onClose={() => setAddRouteOpen(false)}>
          <form onSubmit={handleAddRoute}>
            <div className="modal-fields">
              <label>
                Route name
                <input name="routeName" placeholder="e.g. Route D · East Hills" required />
              </label>
              <label>
                Bus number
                <input name="busNumber" defaultValue="Bus 09" required />
              </label>
              <label>
                Vehicle plate
                <input name="vehiclePlate" defaultValue="MH-01-AS-9090" required />
              </label>
              <label>
                Driver name
                <input name="driverName" placeholder="Driver name" required />
              </label>
              <label>
                Seat capacity
                <input name="capacity" type="number" defaultValue={36} min={10} max={70} />
              </label>
              <label>
                Departure time
                <input name="departureTime" defaultValue="07:30 AM" required />
              </label>
              <label className="span-full">
                Stops (comma separated)
                <input
                  name="stops"
                  defaultValue="East Hills Gate, Garden Square, Aster Campus"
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
                  onClick={() => setAddRouteOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="button button-primary">
                  Save route
                </button>
              </div>
            </div>
          </form>
        </ModalShell>
      ) : null}
    </div>
  );
}
