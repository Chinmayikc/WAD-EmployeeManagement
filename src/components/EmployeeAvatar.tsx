import type { Employee } from "../types";

export function EmployeeAvatar({ employee, size = "md" }: { employee: Pick<Employee, "firstName" | "lastName">; size?: "sm" | "md" }) {
  const initials = `${employee.firstName[0] ?? ""}${employee.lastName[0] ?? ""}`;
  const dimensions = size === "sm" ? "h-8 w-8 text-[10px]" : "h-12 w-12 text-sm";

  return (
    <span className={`flex shrink-0 items-center justify-center rounded-md border border-line bg-accent-soft font-semibold text-accent ${dimensions}`} aria-hidden="true">
      {initials}
    </span>
  );
}
