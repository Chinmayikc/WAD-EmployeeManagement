import type { EmployeeStatus } from "../types";
import { EMPLOYEE_STATUSES } from "../utils/constants";

const statusStyles: Record<EmployeeStatus, string> = {
  [EMPLOYEE_STATUSES[0]]: "bg-positive-soft text-positive",
  [EMPLOYEE_STATUSES[1]]: "bg-accent-soft text-accent",
  [EMPLOYEE_STATUSES[2]]: "bg-paper text-muted",
  [EMPLOYEE_STATUSES[3]]: "bg-negative-soft text-negative",
};

export function EmployeeStatusBadge({ status }: { status: EmployeeStatus }) {
  return (
    <span className={`inline-flex rounded-md px-2 py-1 text-[10px] font-semibold uppercase tracking-wide ${statusStyles[status]}`}>
      {status}
    </span>
  );
}
