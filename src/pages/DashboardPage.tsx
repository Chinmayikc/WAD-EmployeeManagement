import { useEffect, useRef, useState } from "react";
import { format } from "date-fns";
import { ArrowUpRight, Building2, CalendarCheck2, RotateCcw, Users } from "lucide-react";
import { useNotifications } from "../context/NotificationContext";
import { useAttendanceForDate, useDepartments, useEmployees } from "../hooks/useEmployees";
import type { AttendanceStatus } from "../types";
import { ATTENDANCE_STATUSES, EMPLOYEE_STATUSES } from "../utils/constants";

const presentStatuses: AttendanceStatus[] = [ATTENDANCE_STATUSES[0], ATTENDANCE_STATUSES[2], ATTENDANCE_STATUSES[3]];

export function DashboardPage() {
  const [demoPopoverOpen, setDemoPopoverOpen] = useState(false);
  const [demoResetMessage, setDemoResetMessage] = useState("");
  const demoPopoverRef = useRef<HTMLDivElement>(null);
  const { resetNotifications } = useNotifications();
  const today = format(new Date(), "yyyy-MM-dd");
  const employeesQuery = useEmployees();
  const departmentsQuery = useDepartments();
  const attendanceQuery = useAttendanceForDate(today);
  const employees = employeesQuery.data ?? [];
  const attendance = attendanceQuery.data ?? [];
  const activeEmployees = employees.filter((employee) => employee.status === EMPLOYEE_STATUSES[0]).length;
  const attendanceExpected = attendance.filter((record) => record.status !== ATTENDANCE_STATUSES[4]).length;
  const attendancePresent = attendance.filter((record) => presentStatuses.includes(record.status)).length;
  const attendanceRate = attendanceExpected ? Math.round((attendancePresent / attendanceExpected) * 100) : 0;
  const metricsLoading = employeesQuery.isLoading || departmentsQuery.isLoading || attendanceQuery.isLoading;
  const metricsError = employeesQuery.error ?? departmentsQuery.error ?? attendanceQuery.error;
  const starterMetrics = [
    { label: "Total employees", value: employees.length.toLocaleString(), detail: "Your people at a glance", icon: Users },
    { label: "Active employees", value: activeEmployees.toLocaleString(), detail: "Currently on the team", icon: ArrowUpRight },
    { label: "Departments", value: (departmentsQuery.data?.length ?? 0).toLocaleString(), detail: "Across your organization", icon: Building2 },
    { label: "Today's attendance", value: `${attendanceRate}%`, detail: "Present, late, or half-day", icon: CalendarCheck2 },
  ].map((metric) => ({
    ...metric,
    value: metricsLoading ? "…" : metricsError ? "—" : metric.value,
  }));

  useEffect(() => {
    if (!demoPopoverOpen) return;

    function dismissOnOutsideClick(event: PointerEvent) {
      if (event.target instanceof Node && !demoPopoverRef.current?.contains(event.target)) {
        setDemoPopoverOpen(false);
      }
    }

    function dismissOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setDemoPopoverOpen(false);
    }

    document.addEventListener("pointerdown", dismissOnOutsideClick);
    document.addEventListener("keydown", dismissOnEscape);
    return () => {
      document.removeEventListener("pointerdown", dismissOnOutsideClick);
      document.removeEventListener("keydown", dismissOnEscape);
    };
  }, [demoPopoverOpen]);

  function resetDemoData() {
    resetNotifications();
    setDemoResetMessage("Sample notifications restored.");
  }

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Overview</p>
          <h1 className="mt-2 font-display text-3xl font-medium tracking-tight text-ink sm:text-4xl">Dashboard</h1>
          <p className="mt-2 text-sm text-muted">Your organization at a glance.</p>
        </div>
        <div ref={demoPopoverRef} className="relative">
          <button
            type="button"
            aria-expanded={demoPopoverOpen}
            aria-controls="demo-workspace-popover"
            onClick={() => {
              setDemoPopoverOpen(!demoPopoverOpen);
              setDemoResetMessage("");
            }}
            className="rounded-md border border-line bg-surface px-3.5 py-2 text-xs font-medium text-muted hover:border-accent hover:text-ink"
          >
            Demo workspace
          </button>
          {demoPopoverOpen && (
            <section
              id="demo-workspace-popover"
              role="dialog"
              aria-label="Demo workspace information"
              className="absolute right-0 top-full z-30 mt-2 w-72 rounded-md border border-line bg-surface p-4"
            >
              <p className="text-sm font-semibold text-ink">Sample workspace</p>
              <p className="mt-1.5 text-xs leading-5 text-muted">
                This workspace uses the connected employee-management API and starts with seeded records you can edit.
              </p>
              <button
                type="button"
                onClick={resetDemoData}
                className="mt-4 flex w-full items-center gap-2 rounded-md border border-line px-3 py-2 text-left text-xs font-medium text-ink hover:bg-paper"
              >
                <RotateCcw size={14} /> Reset demo data
              </button>
              {demoResetMessage && <p role="status" className="mt-2 text-xs text-positive">{demoResetMessage}</p>}
            </section>
          )}
        </div>
      </div>

      {metricsError && (
        <p role="alert" className="mb-4 rounded-md border border-negative bg-negative-soft px-4 py-3 text-sm text-negative">
          Dashboard metrics could not be loaded: {metricsError instanceof Error ? metricsError.message : "Please try again."}
        </p>
      )}

      <section aria-label="Key metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {starterMetrics.map(({ label, value, detail, icon: Icon }) => (
          <article key={label} className="rounded-md border border-line bg-surface p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">{label}</p>
                <p className="mt-3 font-display text-4xl font-medium tracking-tight text-ink">{value}</p>
              </div>
              <Icon className="mt-0.5 text-muted" size={18} strokeWidth={1.5} />
            </div>
            <p className="mt-4 text-xs text-muted">{detail}</p>
          </article>
        ))}
      </section>

      <section className="mt-6 grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <div className="flex min-h-64 flex-col justify-center rounded-md border border-line bg-surface p-6">
          <p className="text-base font-semibold text-ink">Welcome to your workspace</p>
          <p className="mt-2 max-w-lg text-sm leading-6 text-muted">
            Your people and attendance data are ready to explore. Use the directory to find a colleague or keep employee records up to date.
          </p>
        </div>
        <div className="min-h-64 rounded-md border border-line bg-surface p-6">
          <h2 className="text-base font-semibold text-ink">Getting started</h2>
          <p className="mt-2 text-sm leading-6 text-muted">Explore a seeded directory of 40 team members across six departments, with attendance and employment history.</p>
          <div className="mt-6 h-px bg-line" />
          <p className="eyebrow mt-5">Build progress</p>
          <p className="mt-2 text-sm font-semibold text-ink">Employee directory is ready</p>
        </div>
      </section>
    </div>
  );
}
