import {
  Activity,
  ArrowDownToLine,
  Bell,
  CheckCircle2,
  Clock3,
  CreditCard,
  Plus,
  Receipt,
  Search,
  WalletCards,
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

import { EmptyState, MetricCard, ModalShell, Panel, StatusPill } from "@/components/school-ui";
import { createClientId, useSchoolStore } from "@/hooks/use-school-store";
import { downloadTextFile, formatMoney } from "@/lib/school-demo-rules";
import type { FeeRecord, PaymentTransaction } from "@/types/school";

export function FeesView({ onNotify }: { onNotify: (msg: string) => void }) {
  const { state, isClient, updateState, logActivity, pushNotification } = useSchoolStore();
  const [tab, setTab] = useState<"records" | "structure" | "history" | "analytics">("records");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [payingFee, setPayingFee] = useState<FeeRecord | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentTransaction["method"]>("UPI");
  const [completedTx, setCompletedTx] = useState<PaymentTransaction | null>(null);
  const [receiptFee, setReceiptFee] = useState<FeeRecord | null>(null);
  const [addCatOpen, setAddCatOpen] = useState(false);

  const feePaid = state.fees
    .filter((f) => f.status === "Paid")
    .reduce((sum, f) => sum + f.amount, 0);
  const feePending = state.fees
    .filter((f) => f.status !== "Paid")
    .reduce((sum, f) => sum + f.amount, 0);
  const overdueCount = state.fees.filter((f) => f.status === "Overdue").length;
  const pct = Math.round((feePaid / Math.max(1, feePaid + feePending)) * 100);

  const filteredFees = useMemo(
    () =>
      state.fees.filter(
        (f) =>
          (statusFilter === "All" || f.status === statusFilter) &&
          `${f.name} ${f.className}`.toLowerCase().includes(query.toLowerCase()),
      ),
    [state.fees, statusFilter, query],
  );

  const handleConfirmPayment = () => {
    if (!payingFee) return;
    const tx: PaymentTransaction = {
      id: createClientId("tx"),
      receiptNo: `AST-2026-${Math.floor(1050 + Math.random() * 8900)}`,
      feeId: payingFee.id,
      studentName: payingFee.name,
      className: payingFee.className,
      amount: payingFee.amount,
      method: paymentMethod,
      reference: `${paymentMethod.slice(0, 3).toUpperCase()}-${Math.floor(10000000 + Math.random() * 89999999)}`,
      paidAt: "Dec 13, 2026 · Just now",
      period: payingFee.period,
    };

    updateState((prev) => ({
      ...prev,
      fees: prev.fees.map((f) =>
        f.id === payingFee.id ? { ...f, status: "Paid", paidAmount: f.amount } : f,
      ),
      students: prev.students.map((s) =>
        s.id === payingFee.studentId ? { ...s, feeStatus: "Up to date" } : s,
      ),
      transactions: [tx, ...prev.transactions],
    }));

    logActivity(
      payingFee.name,
      `completed ${formatMoney(payingFee.amount)} fee payment (${paymentMethod})`,
      "Fee Management",
      "mint",
    );
    pushNotification(
      `Fee receipt ${tx.receiptNo} generated`,
      `${payingFee.name} · ${formatMoney(payingFee.amount)} via ${paymentMethod}`,
      "Fee Management",
      "mint",
    );
    setCompletedTx(tx);
    onNotify(`Payment confirmed for ${payingFee.name} (${tx.receiptNo}).`);
  };

  const sendReminder = (fee: FeeRecord) => {
    updateState((prev) => ({
      ...prev,
      fees: prev.fees.map((f) =>
        f.id === fee.id ? { ...f, lastReminderSent: "Dec 13, 2026" } : f,
      ),
    }));
    pushNotification(
      `Fee reminder sent to ${fee.name}'s family`,
      `${formatMoney(fee.amount)} due (${fee.status})`,
      "Fee Management",
      "amber",
    );
    onNotify(`Fee reminder dispatched to ${fee.name}’s guardian.`);
  };

  const sendBulkReminders = () => {
    const unpaid = state.fees.filter((f) => f.status !== "Paid");
    if (unpaid.length === 0) {
      onNotify("No outstanding fee records require reminders.");
      return;
    }
    updateState((prev) => ({
      ...prev,
      fees: prev.fees.map((f) =>
        f.status !== "Paid" ? { ...f, lastReminderSent: "Dec 13, 2026" } : f,
      ),
    }));
    pushNotification(
      `Bulk reminders sent (${unpaid.length})`,
      `Notified guardians for ${formatMoney(feePending)} total pending fees`,
      "Fee Management",
      "amber",
    );
    onNotify(`Sent outstanding fee reminders to ${unpaid.length} families.`);
  };

  const handleAddCategory = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const val = (k: string) => String(form.get(k) ?? "").trim();
    updateState((prev) => ({
      ...prev,
      feeCategories: [
        ...prev.feeCategories,
        {
          id: createClientId("fc"),
          name: val("name"),
          description: val("description"),
          amount: Number(val("amount")) || 1500,
          frequency: val("frequency") as "Per Term" | "Annual" | "Monthly",
        },
      ],
    }));
    onNotify("Fee category added to fee structure.");
    setAddCatOpen(false);
  };

  const monthlyAnalytics = [
    { month: "Jul", collected: 280000, pending: 40000 },
    { month: "Aug", collected: 340000, pending: 35000 },
    { month: "Sep", collected: 495000, pending: 52000 },
    { month: "Oct", collected: 410000, pending: 48000 },
    { month: "Nov", collected: 595000, pending: 30000 },
    { month: "Dec", collected: 450000 + feePaid, pending: feePending },
  ];

  const downloadReceipt = (fee: FeeRecord, tx?: PaymentTransaction) => {
    const text = [
      `ASTER ACADEMY · OFFICIAL FEE RECEIPT`,
      `Receipt No: ${tx?.receiptNo ?? `AST-2026-${fee.id.toUpperCase()}`}`,
      `Student: ${fee.name} (${fee.className})`,
      `Academic Period: ${fee.period}`,
      `Payment Method: ${tx?.method ?? "Recorded"} | Ref: ${tx?.reference ?? "Verified"}`,
      "",
      "Fee Breakdown:",
      ...fee.breakdown.map((b) => `- ${b.category}: ${formatMoney(b.amount)}`),
      "",
      `Total Paid: ${formatMoney(fee.amount)}`,
      `Status: ${fee.status}`,
    ].join("\n");
    downloadTextFile(`receipt-${fee.name.toLowerCase().replace(/\s+/g, "-")}.txt`, text);
    onNotify(`Downloaded receipt for ${fee.name}.`);
  };

  return (
    <div className="view-enter space-y-4">
      <div className="metric-grid metric-grid-three">
        <MetricCard
          icon={<WalletCards size={18} />}
          label="Collected this term"
          value={formatMoney(feePaid)}
          delta={`${state.transactions.length} verified transactions`}
          tone="mint"
        />
        <MetricCard
          icon={<Clock3 size={18} />}
          label="Outstanding"
          value={formatMoney(feePending)}
          delta={`${overdueCount} overdue · follow-up ready`}
          tone="amber"
        />
        <MetricCard
          icon={<Activity size={18} />}
          label="Collection progress"
          value={`${pct}%`}
          delta="Term 2 · 2026 cohort ledger"
          tone="violet"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="segmented-tabs">
          <button
            type="button"
            className={tab === "records" ? "is-active" : ""}
            onClick={() => setTab("records")}
          >
            Student Records
          </button>
          <button
            type="button"
            className={tab === "structure" ? "is-active" : ""}
            onClick={() => setTab("structure")}
          >
            Fee Structure
          </button>
          <button
            type="button"
            className={tab === "history" ? "is-active" : ""}
            onClick={() => setTab("history")}
          >
            Payment History ({state.transactions.length})
          </button>
          <button
            type="button"
            className={tab === "analytics" ? "is-active" : ""}
            onClick={() => setTab("analytics")}
          >
            Collection Analytics
          </button>
        </div>

        <div className="toolbar-actions">
          <button type="button" className="button button-secondary" onClick={sendBulkReminders}>
            <Bell size={14} /> Send unpaid reminders
          </button>
          <button
            type="button"
            className="button button-secondary"
            onClick={() => {
              downloadTextFile(
                "aster-fee-ledger.csv",
                [
                  "Student,Class,Period,Amount,Status",
                  ...state.fees.map(
                    (f) => `"${f.name}",${f.className},"${f.period}",${f.amount},${f.status}`,
                  ),
                ].join("\n"),
              );
              onNotify("Exported student fee ledger CSV.");
            }}
          >
            <ArrowDownToLine size={14} /> Export CSV
          </button>
        </div>
      </div>

      {tab === "records" ? (
        <Panel>
          <div className="panel-heading">
            <div>
              <p className="eyebrow">TERM 2 · 2026</p>
              <h2>Student fee records</h2>
            </div>
            <span className="small-count">{filteredFees.length} accounts</span>
          </div>

          <div className="table-toolbar">
            <label className="search-control">
              <Search size={16} />
              <input
                aria-label="Search fee records"
                placeholder="Search student or class…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <select
              aria-label="Filter fee status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All statuses</option>
              <option value="Paid">Paid</option>
              <option value="Pending">Pending</option>
              <option value="Overdue">Overdue</option>
            </select>
          </div>

          {filteredFees.length > 0 ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>STUDENT</th>
                    <th>CLASS</th>
                    <th>DUE DATE</th>
                    <th>AMOUNT</th>
                    <th>STATUS</th>
                    <th className="align-right">ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredFees.map((fee) => (
                    <tr key={fee.id}>
                      <td>
                        <div>
                          <b>{fee.name}</b>
                          {fee.lastReminderSent ? (
                            <span className="block text-[11px] text-muted-foreground">
                              Reminder sent: {fee.lastReminderSent}
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td>{fee.className}</td>
                      <td className="muted-cell">{fee.dueDate}</td>
                      <td>
                        <b>{formatMoney(fee.amount)}</b>
                      </td>
                      <td>
                        <StatusPill status={fee.status} />
                      </td>
                      <td className="align-right">
                        <div className="flex justify-end gap-2">
                          {fee.status === "Paid" ? (
                            <button
                              type="button"
                              className="button button-secondary button-small"
                              onClick={() => setReceiptFee(fee)}
                            >
                              <Receipt size={13} /> View receipt
                            </button>
                          ) : (
                            <>
                              <button
                                type="button"
                                className="button button-secondary button-small"
                                onClick={() => sendReminder(fee)}
                              >
                                <Bell size={13} /> Remind
                              </button>
                              <button
                                type="button"
                                className="button button-primary button-small"
                                onClick={() => {
                                  setCompletedTx(null);
                                  setPayingFee(fee);
                                }}
                              >
                                <CreditCard size={13} /> Pay now
                              </button>
                            </>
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
              title="No matching fee records"
              description="Adjust your search or status filter."
            />
          )}
        </Panel>
      ) : null}

      {tab === "structure" ? (
        <Panel>
          <div className="panel-heading">
            <div>
              <p className="eyebrow">FEE CATEGORIES</p>
              <h2>Term fee structure</h2>
            </div>
            <button
              type="button"
              className="button button-primary button-small"
              onClick={() => setAddCatOpen(true)}
            >
              <Plus size={14} /> Add category
            </button>
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {state.feeCategories.map((cat) => (
              <div
                key={cat.id}
                className="flex items-center justify-between gap-4 rounded-xl border border-border p-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <b className="text-sm">{cat.name}</b>
                    <StatusPill status={cat.frequency} />
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{cat.description}</p>
                </div>
                <b className="text-base font-extrabold text-primary">{formatMoney(cat.amount)}</b>
              </div>
            ))}
          </div>
        </Panel>
      ) : null}

      {tab === "history" ? (
        <Panel>
          <div className="panel-heading">
            <div>
              <p className="eyebrow">TRANSACTION LOG</p>
              <h2>Completed payments</h2>
            </div>
            <span className="small-count">{state.transactions.length} receipts</span>
          </div>
          <div className="table-wrap mt-3">
            <table>
              <thead>
                <tr>
                  <th>RECEIPT NO.</th>
                  <th>STUDENT</th>
                  <th>METHOD</th>
                  <th>DATE</th>
                  <th>AMOUNT</th>
                  <th className="align-right">RECEIPT</th>
                </tr>
              </thead>
              <tbody>
                {state.transactions.map((tx) => {
                  const linkedFee = state.fees.find((f) => f.id === tx.feeId);
                  return (
                    <tr key={tx.id}>
                      <td>
                        <b>{tx.receiptNo}</b>
                      </td>
                      <td>
                        {tx.studentName} · <span className="muted-cell">{tx.className}</span>
                      </td>
                      <td>
                        <StatusPill status={tx.method} />
                      </td>
                      <td className="muted-cell">{tx.paidAt}</td>
                      <td>
                        <b>{formatMoney(tx.amount)}</b>
                      </td>
                      <td className="align-right">
                        {linkedFee ? (
                          <button
                            type="button"
                            className="text-button"
                            onClick={() => setReceiptFee(linkedFee)}
                          >
                            Preview receipt
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Panel>
      ) : null}

      {tab === "analytics" ? (
        <Panel>
          <div className="panel-heading">
            <div>
              <p className="eyebrow">MONTHLY & ANNUAL ANALYTICS</p>
              <h2>Collection vs. pending trend</h2>
            </div>
          </div>
          <div className="chart-box-tall">
            {isClient ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyAnalytics} barSize={22}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e7e6ef" />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} fontSize={11} />
                  <YAxis axisLine={false} tickLine={false} fontSize={11} />
                  <Tooltip
                    formatter={(value) => formatMoney(Number(value ?? 0))}
                    contentStyle={{ borderRadius: 10, border: "1px solid #e7e6ef", fontSize: 12 }}
                  />
                  <Bar dataKey="collected" name="Collected" fill="#6851d8" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="pending" name="Outstanding" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="chart-skeleton" />
            )}
          </div>
        </Panel>
      ) : null}

      {payingFee ? (
        <ModalShell
          eyebrow={completedTx ? "PAYMENT CONFIRMED" : "DEMO PAYMENT CHECKOUT"}
          title={completedTx ? "Payment successful" : `Pay fee · ${payingFee.name}`}
          onClose={() => {
            setPayingFee(null);
            setCompletedTx(null);
          }}
        >
          {completedTx ? (
            <div className="space-y-4 text-center py-2">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-50 text-emerald-600">
                <CheckCircle2 size={32} />
              </div>
              <div>
                <b className="block text-lg font-extrabold">{formatMoney(completedTx.amount)} Paid</b>
                <p className="mt-1 text-xs text-muted-foreground">
                  Receipt {completedTx.receiptNo} · Reference {completedTx.reference} via{" "}
                  {completedTx.method}
                </p>
              </div>
              <div className="modal-footer">
                <span />
                <div>
                  <button
                    type="button"
                    className="button button-secondary"
                    onClick={() => {
                      const feeRef = state.fees.find((f) => f.id === payingFee.id) ?? payingFee;
                      setPayingFee(null);
                      setCompletedTx(null);
                      setReceiptFee({ ...feeRef, status: "Paid" });
                    }}
                  >
                    <Receipt size={14} /> Preview receipt
                  </button>
                  <button
                    type="button"
                    className="button button-primary"
                    onClick={() => {
                      setPayingFee(null);
                      setCompletedTx(null);
                    }}
                  >
                    Done
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-xl border border-border bg-muted/40 p-3.5 space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Student</span>
                  <b>
                    {payingFee.name} ({payingFee.className})
                  </b>
                </div>
                {payingFee.breakdown.map((b) => (
                  <div key={b.category} className="flex justify-between text-xs">
                    <span className="text-muted-foreground">{b.category}</span>
                    <span>{formatMoney(b.amount)}</span>
                  </div>
                ))}
                <div className="flex justify-between border-t border-border pt-2 text-sm font-bold">
                  <span>Total Payable</span>
                  <span className="text-primary">{formatMoney(payingFee.amount)}</span>
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold text-muted-foreground">
                  Select demo payment method
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {(["UPI", "Card", "Net Banking", "Bank Transfer"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      className={`quiz-option ${paymentMethod === m ? "quiz-option-selected" : ""}`}
                      onClick={() => setPaymentMethod(m)}
                    >
                      <CreditCard size={14} /> {m}
                    </button>
                  ))}
                </div>
              </div>

              <div className="modal-footer">
                <span className="small-count">Simulated checkout · no real charge</span>
                <div>
                  <button
                    type="button"
                    className="button button-secondary"
                    onClick={() => setPayingFee(null)}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="button button-primary"
                    onClick={handleConfirmPayment}
                  >
                    Confirm {formatMoney(payingFee.amount)}
                  </button>
                </div>
              </div>
            </div>
          )}
        </ModalShell>
      ) : null}

      {receiptFee ? (
        <ModalShell
          eyebrow="OFFICIAL SCHOOL FEE RECEIPT"
          title={`Receipt · ${receiptFee.name}`}
          onClose={() => setReceiptFee(null)}
        >
          {(() => {
            const tx = state.transactions.find((t) => t.feeId === receiptFee.id);
            return (
              <div className="space-y-4">
                <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between border-b border-border pb-2.5">
                    <div>
                      <b className="text-sm">Aster International Academy</b>
                      <span className="block text-[11px] text-muted-foreground">
                        Receipt No: {tx?.receiptNo ?? `AST-2026-${receiptFee.id.toUpperCase()}`}
                      </span>
                    </div>
                    <StatusPill status="Paid" />
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div>
                      <span className="text-muted-foreground">Student</span>
                      <b className="block">{receiptFee.name}</b>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Class & Period</span>
                      <b className="block">
                        {receiptFee.className} · {receiptFee.period}
                      </b>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Payment Mode</span>
                      <b className="block">{tx?.method ?? "Verified"}</b>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Paid Date</span>
                      <b className="block">{tx?.paidAt ?? "Dec 2026"}</b>
                    </div>
                  </div>
                  <div className="border-t border-border pt-2 space-y-1.5">
                    {receiptFee.breakdown.map((b) => (
                      <div key={b.category} className="flex justify-between">
                        <span className="text-muted-foreground">{b.category}</span>
                        <span>{formatMoney(b.amount)}</span>
                      </div>
                    ))}
                    <div className="flex justify-between border-t border-border pt-2 text-sm font-extrabold">
                      <span>Total Paid</span>
                      <span className="text-primary">{formatMoney(receiptFee.amount)}</span>
                    </div>
                  </div>
                </div>
                <div className="modal-footer">
                  <span className="small-count">Ref: {tx?.reference ?? "AST-VERIFIED"}</span>
                  <div>
                    <button
                      type="button"
                      className="button button-secondary"
                      onClick={() => setReceiptFee(null)}
                    >
                      Close
                    </button>
                    <button
                      type="button"
                      className="button button-primary"
                      onClick={() => downloadReceipt(receiptFee, tx)}
                    >
                      <ArrowDownToLine size={14} /> Download receipt
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}
        </ModalShell>
      ) : null}

      {addCatOpen ? (
        <ModalShell title="Add fee category" onClose={() => setAddCatOpen(false)}>
          <form onSubmit={handleAddCategory}>
            <div className="modal-fields">
              <label className="span-full">
                Category name
                <input name="name" placeholder="e.g. Robotics & STEM Club" required />
              </label>
              <label>
                Amount (INR)
                <input name="amount" type="number" defaultValue={1500} required />
              </label>
              <label>
                Frequency
                <select name="frequency" defaultValue="Per Term">
                  <option>Per Term</option>
                  <option>Annual</option>
                  <option>Monthly</option>
                </select>
              </label>
              <label className="span-full">
                Description
                <textarea name="description" rows={2} placeholder="What this fee covers…" />
              </label>
            </div>
            <div className="modal-footer">
              <span />
              <div>
                <button
                  type="button"
                  className="button button-secondary"
                  onClick={() => setAddCatOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="button button-primary">
                  Save category
                </button>
              </div>
            </div>
          </form>
        </ModalShell>
      ) : null}
    </div>
  );
}
