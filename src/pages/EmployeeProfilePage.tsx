import { useEffect, useMemo, useState, type FormEvent } from "react";
import { format, parseISO } from "date-fns";
import { ArrowLeft, BriefcaseBusiness, CalendarDays, Mail, MapPin, Pencil, Phone, Plus, Trash2 } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { EmployeeAvatar } from "../components/EmployeeAvatar";
import { EmployeeFormModal } from "../components/EmployeeFormModal";
import { EmployeeStatusBadge } from "../components/EmployeeStatusBadge";
import {
  useDeleteEmployee,
  useDepartments,
  useEmployee,
  useEmployeeAttendance,
  useEmployeeEmploymentHistory,
  useEmployees,
  useSaveEmployeeAttendance,
  useUpdateEmployee,
} from "../hooks/useEmployees";
import type { AttendanceRecord, AttendanceStatus, EmploymentRecordType } from "../types";
import type { AttendanceInput, EmployeeInput } from "../api/employees";
import { ATTENDANCE_STATUSES, EMPLOYMENT_RECORD_TYPES, ROUTES } from "../utils/constants";

type ProfileTab = "overview" | "attendance" | "history";
interface ProfileToast {
  tone: "success" | "error";
  text: string;
}

const attendanceStyles: Record<AttendanceStatus, string> = {
  [ATTENDANCE_STATUSES[0]]: "bg-positive-soft text-positive",
  [ATTENDANCE_STATUSES[1]]: "bg-negative-soft text-negative",
  [ATTENDANCE_STATUSES[2]]: "bg-accent-soft text-accent",
  [ATTENDANCE_STATUSES[3]]: "bg-paper text-muted",
  [ATTENDANCE_STATUSES[4]]: "bg-paper text-muted",
};

const recordLabels: Record<EmploymentRecordType, string> = {
  [EMPLOYMENT_RECORD_TYPES[0]]: "Joined the organization",
  [EMPLOYMENT_RECORD_TYPES[1]]: "Promoted",
  [EMPLOYMENT_RECORD_TYPES[2]]: "Transferred",
  [EMPLOYMENT_RECORD_TYPES[3]]: "Salary revised",
  [EMPLOYMENT_RECORD_TYPES[4]]: "Resigned",
  [EMPLOYMENT_RECORD_TYPES[5]]: "Employment ended",
};

const tabs: { id: ProfileTab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "attendance", label: "Attendance" },
  { id: "history", label: "Employment history" },
];

function formatDate(value: string) {
  return format(parseISO(value), "MMM d, yyyy");
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);
}

type AttendanceForm = Omit<AttendanceInput, "workHours"> & { workHours: string };
const blankAttendance: AttendanceForm = {
  date: format(new Date(), "yyyy-MM-dd"),
  status: "Present",
  checkIn: "09:00",
  checkOut: "17:30",
  workHours: "8",
};

function toAttendanceForm(record?: AttendanceRecord): AttendanceForm {
  return record ? {
    date: record.date,
    status: record.status,
    checkIn: record.checkIn ?? "",
    checkOut: record.checkOut ?? "",
    workHours: String(record.workHours),
  } : { ...blankAttendance, date: format(new Date(), "yyyy-MM-dd") };
}

export function EmployeeProfilePage() {
  const { employeeId = "" } = useParams();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<ProfileTab>("overview");
  const [formOpen, setFormOpen] = useState(false);
  const [attendanceFormOpen, setAttendanceFormOpen] = useState(false);
  const [editingAttendance, setEditingAttendance] = useState<AttendanceRecord | null>(null);
  const [attendanceForm, setAttendanceForm] = useState<AttendanceForm>(toAttendanceForm());
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [toast, setToast] = useState<ProfileToast | null>(null);

  const { data: employee, isLoading, isError, error } = useEmployee(employeeId);
  const { data: employees = [] } = useEmployees();
  const { data: departments = [] } = useDepartments();
  const { data: attendance = [], isLoading: attendanceLoading, isError: attendanceIsError, error: attendanceError } = useEmployeeAttendance(employeeId);
  const { data: history = [], isLoading: historyLoading, isError: historyIsError, error: historyError } = useEmployeeEmploymentHistory(employeeId);
  const updateMutation = useUpdateEmployee();
  const saveAttendanceMutation = useSaveEmployeeAttendance();
  const deleteMutation = useDeleteEmployee();

  const department = useMemo(
    () => departments.find((item) => item.id === employee?.departmentId),
    [departments, employee?.departmentId],
  );
  const manager = employees.find((item) => item.id === employee?.managerId);
  const attendanceSummary = {
    present: attendance.filter((record) => record.status === ATTENDANCE_STATUSES[0]).length,
    late: attendance.filter((record) => record.status === ATTENDANCE_STATUSES[2]).length,
    absent: attendance.filter((record) => record.status === ATTENDANCE_STATUSES[1]).length,
    leave: attendance.filter((record) => record.status === ATTENDANCE_STATUSES[4]).length,
  };

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  async function saveEmployee(input: EmployeeInput) {
    await updateMutation.mutateAsync({ id: employeeId, input });
    setFormOpen(false);
    setToast({ tone: "success", text: "Employee profile updated." });
  }

  function openAttendanceForm(record?: AttendanceRecord) {
    setEditingAttendance(record ?? null);
    setAttendanceForm(toAttendanceForm(record));
    setAttendanceFormOpen(true);
  }

  async function saveAttendance(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      await saveAttendanceMutation.mutateAsync({
        id: employeeId,
        input: {
          date: attendanceForm.date,
          status: attendanceForm.status,
          checkIn: attendanceForm.checkIn || null,
          checkOut: attendanceForm.checkOut || null,
          workHours: Number(attendanceForm.workHours || 0),
        },
      });
      setAttendanceFormOpen(false);
      setToast({ tone: "success", text: editingAttendance ? "Attendance updated." : "Attendance recorded." });
    } catch (attendanceError) {
      setToast({ tone: "error", text: attendanceError instanceof Error ? attendanceError.message : "Unable to save attendance." });
    }
  }

  async function confirmDelete() {
    try {
      await deleteMutation.mutateAsync(employeeId);
      navigate(ROUTES.employees, { replace: true });
    } catch (deleteError) {
      setToast({
        tone: "error",
        text: deleteError instanceof Error ? deleteError.message : "Unable to delete this employee.",
      });
      setDeleteOpen(false);
    }
  }

  if (isLoading) {
    return <div aria-label="Loading employee profile" className="space-y-4"><div className="h-28 animate-pulse rounded-md bg-surface" /><div className="h-72 animate-pulse rounded-md bg-surface" /></div>;
  }

  if (isError || !employee) {
    return (
      <div role="alert" className="rounded-md border border-line bg-surface px-6 py-12 text-center">
        <p className="font-display text-2xl text-ink">Employee not found</p>
        <p className="mt-2 text-sm text-muted">{error instanceof Error ? error.message : "This profile may have been removed."}</p>
        <Link to={ROUTES.employees} className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-accent hover:underline">
          <ArrowLeft size={15} /> Back to employees
        </Link>
      </div>
    );
  }

  return (
    <div>
      <Link to={ROUTES.employees} className="mb-5 inline-flex items-center gap-2 text-xs font-medium text-muted hover:text-ink">
        <ArrowLeft size={14} /> All employees
      </Link>

      <section className="rounded-md border border-line bg-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="flex items-center gap-4">
            <EmployeeAvatar employee={employee} />
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wide text-muted">{employee.employeeCode}</p>
              <h1 className="mt-1 font-display text-2xl font-medium text-ink sm:text-3xl">{employee.firstName} {employee.lastName}</h1>
              <p className="mt-1 text-sm text-muted">{employee.designation}{department ? ` · ${department.name}` : ""}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <EmployeeStatusBadge status={employee.status} />
                <span className="rounded-md border border-line px-2 py-1 text-[10px] font-medium text-muted">{employee.employmentType}</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setFormOpen(true)} className="flex items-center gap-2 rounded-md border border-line px-3 py-2 text-xs font-medium text-ink hover:bg-paper">
              <Pencil size={14} /> Edit
            </button>
            <button type="button" onClick={() => setDeleteOpen(true)} className="flex items-center gap-2 rounded-md border border-line px-3 py-2 text-xs font-medium text-negative hover:bg-negative-soft">
              <Trash2 size={14} /> Delete
            </button>
          </div>
        </div>
      </section>

      <div role="tablist" aria-label="Employee profile sections" className="mt-6 flex gap-6 border-b border-line">
        {tabs.map(({ id, label }) => (
          <button
            key={id}
            id={`employee-tab-${id}`}
            type="button"
            role="tab"
            aria-selected={activeTab === id}
            aria-controls="employee-tab-panel"
            onClick={() => setActiveTab(id)}
            className={`border-b-2 px-1 pb-3 text-xs font-medium transition ${activeTab === id ? "border-accent text-accent" : "border-transparent text-muted hover:text-ink"}`}
          >
            {label}
          </button>
        ))}
      </div>

      <section id="employee-tab-panel" role="tabpanel" aria-labelledby={`employee-tab-${activeTab}`} tabIndex={0} className="mt-5">
        {activeTab === "overview" && (
          <div className="grid gap-5 lg:grid-cols-2">
            <section className="rounded-md border border-line bg-surface p-5">
              <h2 className="font-display text-xl text-ink">Personal information</h2>
              <dl className="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2">
                <div><dt className="text-[10px] font-semibold uppercase tracking-wide text-muted">Email</dt><dd className="mt-1 flex items-center gap-2 break-all text-sm text-ink"><Mail size={14} className="shrink-0 text-muted" />{employee.email}</dd></div>
                <div><dt className="text-[10px] font-semibold uppercase tracking-wide text-muted">Phone</dt><dd className="mt-1 flex items-center gap-2 text-sm text-ink"><Phone size={14} className="shrink-0 text-muted" />{employee.phone}</dd></div>
                <div><dt className="text-[10px] font-semibold uppercase tracking-wide text-muted">Date of birth</dt><dd className="mt-1 text-sm text-ink">{formatDate(employee.dateOfBirth)}</dd></div>
                <div><dt className="text-[10px] font-semibold uppercase tracking-wide text-muted">Gender</dt><dd className="mt-1 text-sm text-ink">{employee.gender}</dd></div>
                <div className="sm:col-span-2"><dt className="text-[10px] font-semibold uppercase tracking-wide text-muted">Address</dt><dd className="mt-1 flex items-center gap-2 text-sm text-ink"><MapPin size={14} className="shrink-0 text-muted" />{employee.address}</dd></div>
              </dl>
            </section>

            <section className="rounded-md border border-line bg-surface p-5">
              <h2 className="font-display text-xl text-ink">Employment details</h2>
              <dl className="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2">
                <div><dt className="text-[10px] font-semibold uppercase tracking-wide text-muted">Department</dt><dd className="mt-1 text-sm text-ink">{department?.name ?? "—"}</dd></div>
                <div><dt className="text-[10px] font-semibold uppercase tracking-wide text-muted">Manager</dt><dd className="mt-1 text-sm text-ink">{manager ? `${manager.firstName} ${manager.lastName}` : "No manager"}</dd></div>
                <div><dt className="text-[10px] font-semibold uppercase tracking-wide text-muted">Date joined</dt><dd className="mt-1 flex items-center gap-2 font-mono text-xs text-ink"><CalendarDays size={14} className="text-muted" />{formatDate(employee.dateOfJoining)}</dd></div>
                <div><dt className="text-[10px] font-semibold uppercase tracking-wide text-muted">Annual salary</dt><dd className="mt-1 font-mono text-sm text-ink">{formatCurrency(employee.salary)}</dd></div>
                <div><dt className="text-[10px] font-semibold uppercase tracking-wide text-muted">Employment type</dt><dd className="mt-1 flex items-center gap-2 text-sm text-ink"><BriefcaseBusiness size={14} className="text-muted" />{employee.employmentType}</dd></div>
                <div><dt className="text-[10px] font-semibold uppercase tracking-wide text-muted">Employee ID</dt><dd className="mt-1 font-mono text-xs text-ink">{employee.employeeCode}</dd></div>
              </dl>
            </section>
          </div>
        )}

        {activeTab === "attendance" && (
          <section className="overflow-hidden rounded-md border border-line bg-surface">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
              <div>
                <h2 className="font-display text-xl text-ink">Attendance records</h2>
                <p className="mt-1 text-xs text-muted">Record or correct attendance for this employee.</p>
              </div>
              <button type="button" onClick={() => openAttendanceForm()} className="flex items-center gap-2 rounded-md bg-accent px-3 py-2 text-xs font-medium text-on-accent hover:opacity-90">
                <Plus size={14} /> Record attendance
              </button>
            </div>
            <div className="grid grid-cols-2 divide-x divide-line border-b border-line sm:grid-cols-4">
              {[
                { label: "Present", value: attendanceSummary.present, tone: "text-positive" },
                { label: "Late", value: attendanceSummary.late, tone: "text-accent" },
                { label: "Absent", value: attendanceSummary.absent, tone: "text-negative" },
                { label: "On leave", value: attendanceSummary.leave, tone: "text-muted" },
              ].map(({ label, value, tone }) => (
                <div key={label} className="px-4 py-4">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">{label}</p>
                  <p className={`mt-1 font-display text-2xl ${tone}`}>{value}</p>
                </div>
              ))}
            </div>
            {attendanceLoading ? (
              <div className="space-y-3 p-5"><div className="h-10 animate-pulse rounded-md bg-paper" /><div className="h-10 animate-pulse rounded-md bg-paper" /></div>
            ) : attendanceIsError ? (
              <p role="alert" className="px-5 py-10 text-center text-sm text-negative">
                Attendance could not be loaded: {attendanceError instanceof Error ? attendanceError.message : "Please try again."}
              </p>
            ) : attendance.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-muted">No attendance records are available for this employee.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-left">
                  <thead className="border-b border-line bg-paper/60">
                    <tr>
                      <th className="px-5 py-3 text-[10px] font-semibold uppercase tracking-wide text-muted">Date</th>
                      <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-wide text-muted">Check in</th>
                      <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-wide text-muted">Check out</th>
                      <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-wide text-muted">Hours</th>
                      <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-wide text-muted">Status</th>
                      <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-wide text-muted">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {attendance.slice(0, 15).map((record) => (
                      <tr key={record.id}>
                        <td className="px-5 py-3 font-mono text-[11px] text-ink">{formatDate(record.date)}</td>
                        <td className="px-4 py-3 font-mono text-[11px] text-muted">{record.checkIn ?? "—"}</td>
                        <td className="px-4 py-3 font-mono text-[11px] text-muted">{record.checkOut ?? "—"}</td>
                        <td className="px-4 py-3 font-mono text-[11px] text-muted">{record.workHours || "—"}</td>
                        <td className="px-4 py-3"><span className={`rounded-md px-2 py-1 text-[10px] font-medium ${attendanceStyles[record.status]}`}>{record.status}</span></td>
                        <td className="px-4 py-3"><button type="button" onClick={() => openAttendanceForm(record)} className="inline-flex items-center gap-1 rounded-md border border-line px-2 py-1 text-[10px] font-medium text-ink hover:bg-paper"><Pencil size={12} /> Edit</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {activeTab === "history" && (
          <section className="rounded-md border border-line bg-surface p-5 sm:p-6">
            <h2 className="font-display text-xl text-ink">Employment history</h2>
            {historyLoading ? (
              <div className="mt-5 space-y-3"><div className="h-14 animate-pulse rounded-md bg-paper" /><div className="h-14 animate-pulse rounded-md bg-paper" /></div>
            ) : historyIsError ? (
              <p role="alert" className="mt-5 text-sm text-negative">
                Employment history could not be loaded: {historyError instanceof Error ? historyError.message : "Please try again."}
              </p>
            ) : history.length === 0 ? (
              <p className="mt-5 text-sm text-muted">No employment history has been recorded.</p>
            ) : (
              <ol className="mt-6 space-y-6">
                {history.map((record, index) => (
                  <li key={record.id} className="relative flex gap-4">
                    {index < history.length - 1 && <span aria-hidden="true" className="absolute bottom-[-24px] left-[5px] top-3 w-px bg-line" />}
                    <span className="relative mt-1.5 h-3 w-3 shrink-0 rounded-sm border border-accent bg-accent-soft" />
                    <div className="min-w-0 flex-1 border-b border-line pb-5 last:border-0">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="text-sm font-semibold text-ink">{recordLabels[record.type]}</h3>
                        <time className="font-mono text-[10px] text-muted" dateTime={record.effectiveDate}>{formatDate(record.effectiveDate)}</time>
                      </div>
                      <p className="mt-1 text-xs text-muted">{record.fromValue} <span aria-hidden="true">→</span> {record.toValue}</p>
                      {record.remarks && <p className="mt-2 text-xs leading-5 text-muted">{record.remarks}</p>}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>
        )}
      </section>

      {toast && (
        <div
          role={toast.tone === "error" ? "alert" : "status"}
          className={`fixed bottom-5 right-5 z-50 rounded-md border px-4 py-3 text-sm ${toast.tone === "error" ? "border-negative bg-negative-soft text-negative" : "border-positive bg-positive-soft text-positive"}`}
        >
          {toast.text}
        </div>
      )}
      {formOpen && (
        <EmployeeFormModal
          key={employee.id}
          employee={employee}
          employees={employees}
          departments={departments}
          onClose={() => setFormOpen(false)}
          onSave={saveEmployee}
        />
      )}
      {attendanceFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-overlay px-5 py-8">
          <form onSubmit={saveAttendance} className="w-full max-w-lg rounded-md border border-line bg-surface p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="eyebrow">Attendance</p>
                <h2 className="mt-2 font-display text-2xl text-ink">{editingAttendance ? "Edit attendance" : "Record attendance"}</h2>
                <p className="mt-1 text-xs text-muted">{employee.firstName} {employee.lastName} · {employee.employeeCode}</p>
              </div>
              <button type="button" onClick={() => setAttendanceFormOpen(false)} className="text-sm text-muted hover:text-ink">Close</button>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <label className="text-xs font-medium text-ink">Date<input required type="date" value={attendanceForm.date} disabled={Boolean(editingAttendance)} onChange={(event) => setAttendanceForm((current) => ({ ...current, date: event.target.value }))} className="mt-1.5 w-full rounded-md border border-line bg-surface px-3 py-2.5 text-sm text-ink disabled:opacity-60" /></label>
              <label className="text-xs font-medium text-ink">Status<select required value={attendanceForm.status} onChange={(event) => setAttendanceForm((current) => ({ ...current, status: event.target.value as AttendanceStatus }))} className="mt-1.5 w-full rounded-md border border-line bg-surface px-3 py-2.5 text-sm text-ink">{ATTENDANCE_STATUSES.map((status) => <option key={status}>{status}</option>)}</select></label>
              <label className="text-xs font-medium text-ink">Check in<input type="time" value={attendanceForm.checkIn ?? ""} onChange={(event) => setAttendanceForm((current) => ({ ...current, checkIn: event.target.value }))} className="mt-1.5 w-full rounded-md border border-line bg-surface px-3 py-2.5 text-sm text-ink" /></label>
              <label className="text-xs font-medium text-ink">Check out<input type="time" value={attendanceForm.checkOut ?? ""} onChange={(event) => setAttendanceForm((current) => ({ ...current, checkOut: event.target.value }))} className="mt-1.5 w-full rounded-md border border-line bg-surface px-3 py-2.5 text-sm text-ink" /></label>
              <label className="text-xs font-medium text-ink sm:col-span-2">Work hours<input required min="0" max="24" step="0.5" type="number" value={attendanceForm.workHours} onChange={(event) => setAttendanceForm((current) => ({ ...current, workHours: event.target.value }))} className="mt-1.5 w-full rounded-md border border-line bg-surface px-3 py-2.5 text-sm text-ink" /></label>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => setAttendanceFormOpen(false)} className="rounded-md border border-line px-4 py-2 text-sm text-ink">Cancel</button>
              <button type="submit" disabled={saveAttendanceMutation.isPending} className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-on-accent disabled:opacity-60">{saveAttendanceMutation.isPending ? "Saving…" : editingAttendance ? "Save changes" : "Record attendance"}</button>
            </div>
          </form>
        </div>
      )}
      {deleteOpen && (
        <ConfirmDialog
          title="Delete employee?"
          description={`This will remove ${employee.firstName} ${employee.lastName} and their related attendance and employment history.`}
          confirmLabel="Delete employee"
          isPending={deleteMutation.isPending}
          onCancel={() => setDeleteOpen(false)}
          onConfirm={() => void confirmDelete()}
        />
      )}
    </div>
  );
}
