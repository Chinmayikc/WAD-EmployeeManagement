import { useEffect, useMemo, useState } from "react";
import { format, parseISO } from "date-fns";
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Eye, Pencil, Plus, Search, Trash2, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { EmployeeAvatar } from "../components/EmployeeAvatar";
import { EmployeeFormModal } from "../components/EmployeeFormModal";
import { EmployeeStatusBadge } from "../components/EmployeeStatusBadge";
import { useCreateEmployee, useDeleteEmployee, useDepartments, useEmployees, useUpdateEmployee } from "../hooks/useEmployees";
import type { Employee, EmployeeStatus, EmploymentType } from "../types";
import { EMPLOYEE_STATUSES, EMPLOYMENT_TYPES, ROUTES } from "../utils/constants";
import type { EmployeeInput } from "../api/mock/employees";

type SortField = "name" | "employeeCode" | "department" | "designation" | "dateOfJoining" | "status";
type SortDirection = "asc" | "desc";
interface ToastMessage {
  tone: "success" | "error";
  text: string;
}

const PAGE_SIZE = 8;
const filterSelectClass = "rounded-md border border-line bg-surface px-3 py-2.5 text-xs text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent";

interface SortButtonProps {
  field: SortField;
  activeField: SortField;
  direction: SortDirection;
  onSort: (field: SortField) => void;
  children: string;
}

function SortButton({ field, activeField, direction, onSort, children }: SortButtonProps) {
  const active = activeField === field;
  const SortIcon = active ? (direction === "asc" ? ArrowUp : ArrowDown) : ArrowUpDown;
  return (
    <button
      type="button"
      onClick={() => onSort(field)}
      aria-label={`Sort by ${children}`}
      aria-pressed={active}
      className="inline-flex items-center gap-1.5 whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.12em] text-muted hover:text-ink"
    >
      {children} <SortIcon size={12} />
    </button>
  );
}

function getEmployeeSortValue(employee: Employee, field: SortField, departmentName: string) {
  if (field === "name") return `${employee.lastName} ${employee.firstName}`;
  if (field === "department") return departmentName;
  return employee[field];
}

export function EmployeesPage() {
  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<EmployeeStatus | "">("");
  const [typeFilter, setTypeFilter] = useState<EmploymentType | "">("");
  const [sortField, setSortField] = useState<SortField>("name");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Employee | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const { data: employees = [], isLoading, isError, error, refetch } = useEmployees();
  const { data: departments = [], isLoading: departmentsLoading, isError: departmentsError } = useDepartments();
  const createMutation = useCreateEmployee();
  const updateMutation = useUpdateEmployee();
  const deleteMutation = useDeleteEmployee();

  const departmentMap = useMemo(
    () => new Map(departments.map((department) => [department.id, department.name])),
    [departments],
  );
  const filteredEmployees = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    return employees
      .filter((employee) => {
        const departmentName = departmentMap.get(employee.departmentId) ?? "";
        const matchesSearch = !normalizedSearch || [
          employee.firstName,
          employee.lastName,
          `${employee.firstName} ${employee.lastName}`,
          employee.employeeCode,
          employee.email,
          employee.designation,
          departmentName,
        ].some((value) => value.toLowerCase().includes(normalizedSearch));
        return matchesSearch
          && (!departmentFilter || employee.departmentId === departmentFilter)
          && (!statusFilter || employee.status === statusFilter)
          && (!typeFilter || employee.employmentType === typeFilter);
      })
      .sort((left, right) => {
        const leftValue = getEmployeeSortValue(left, sortField, departmentMap.get(left.departmentId) ?? "");
        const rightValue = getEmployeeSortValue(right, sortField, departmentMap.get(right.departmentId) ?? "");
        const comparison = String(leftValue).localeCompare(String(rightValue), undefined, { numeric: true, sensitivity: "base" });
        return sortDirection === "asc" ? comparison : -comparison;
      });
  }, [employees, departmentMap, search, departmentFilter, statusFilter, typeFilter, sortField, sortDirection]);

  const pageCount = Math.max(1, Math.ceil(filteredEmployees.length / PAGE_SIZE));
  const visibleEmployees = filteredEmployees.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const hasFilters = Boolean(search || departmentFilter || statusFilter || typeFilter);

  useEffect(() => {
    setPage(1);
  }, [search, departmentFilter, statusFilter, typeFilter]);

  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  function changeSort(field: SortField) {
    if (field === sortField) {
      setSortDirection((direction) => direction === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  }

  function resetFilters() {
    setSearch("");
    setDepartmentFilter("");
    setStatusFilter("");
    setTypeFilter("");
  }

  function startCreate() {
    setEditingEmployee(null);
    setFormOpen(true);
  }

  function startEdit(employee: Employee) {
    setEditingEmployee(employee);
    setFormOpen(true);
  }

  async function saveEmployee(input: EmployeeInput) {
    if (editingEmployee) {
      await updateMutation.mutateAsync({ id: editingEmployee.id, input });
      setToast({ tone: "success", text: `${input.firstName} ${input.lastName}'s profile was updated.` });
    } else {
      await createMutation.mutateAsync(input);
      setToast({ tone: "success", text: `${input.firstName} ${input.lastName} was added to the team.` });
    }
    setFormOpen(false);
    setEditingEmployee(null);
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      setToast({ tone: "success", text: `${deleteTarget.firstName} ${deleteTarget.lastName} was removed.` });
    } catch (deleteError) {
      setToast({
        tone: "error",
        text: deleteError instanceof Error ? deleteError.message : "Unable to delete this employee.",
      });
    }
    setDeleteTarget(null);
  }

  return (
    <div>
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">People directory</p>
          <h1 className="mt-2 font-display text-3xl font-medium tracking-tight text-ink sm:text-4xl">Employees</h1>
          <p className="mt-2 text-sm text-muted">Search and manage your organization&apos;s people.</p>
        </div>
        <button
          type="button"
          onClick={startCreate}
          disabled={departmentsLoading || departmentsError}
          className="flex items-center gap-2 rounded-md bg-accent px-4 py-2.5 text-sm font-medium text-on-accent hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Plus size={16} /> Add employee
        </button>
      </div>

      <section aria-label="Employee directory filters" className="mb-5 rounded-md border border-line bg-surface p-4">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
          <label className="relative min-w-56 flex-1">
            <span className="sr-only">Search employees</span>
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name, ID, email, title…"
              className="w-full rounded-md border border-line bg-surface py-2.5 pl-9 pr-3 text-xs text-ink placeholder:text-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent"
            />
          </label>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <label>
              <span className="sr-only">Filter by department</span>
              <select aria-label="Filter by department" value={departmentFilter} onChange={(event) => setDepartmentFilter(event.target.value)} className={filterSelectClass}>
                <option value="">All departments</option>
                {departments.map((department) => <option key={department.id} value={department.id}>{department.name}</option>)}
              </select>
            </label>
            <label>
              <span className="sr-only">Filter by status</span>
              <select aria-label="Filter by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as EmployeeStatus | "")} className={filterSelectClass}>
                <option value="">All statuses</option>
                {EMPLOYEE_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
              </select>
            </label>
            <label>
              <span className="sr-only">Filter by employment type</span>
              <select aria-label="Filter by employment type" value={typeFilter} onChange={(event) => setTypeFilter(event.target.value as EmploymentType | "")} className={filterSelectClass}>
                <option value="">All employment types</option>
                {EMPLOYMENT_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
              </select>
            </label>
          </div>
        </div>
        {departmentsError && <p role="alert" className="mt-3 text-xs text-negative">Departments could not be loaded. Try refreshing the page.</p>}
      </section>

      <section className="overflow-hidden rounded-md border border-line bg-surface">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold text-ink">All employees</h2>
            <p className="mt-1 text-xs text-muted">
              {filteredEmployees.length} {filteredEmployees.length === 1 ? "person" : "people"}
              {hasFilters ? " matching your filters" : " in your organization"}
            </p>
          </div>
          {hasFilters && (
            <button type="button" onClick={resetFilters} className="flex items-center gap-1.5 rounded-md px-2.5 py-2 text-xs font-medium text-muted hover:bg-paper hover:text-ink">
              <span className="text-accent">×</span> Clear filters
            </button>
          )}
        </div>

        {isLoading ? (
          <div className="space-y-3 p-5" aria-label="Loading employees">
            {Array.from({ length: 5 }, (_, index) => <div key={index} className="h-12 animate-pulse rounded-md bg-paper" />)}
          </div>
        ) : isError ? (
          <div role="alert" className="flex flex-col items-center px-6 py-14 text-center">
            <p className="font-display text-xl text-ink">The directory could not be loaded</p>
            <p className="mt-2 max-w-md text-sm text-muted">{error instanceof Error ? error.message : "Please try again."}</p>
            <button type="button" onClick={() => void refetch()} className="mt-4 rounded-md border border-line px-4 py-2 text-sm font-medium text-ink hover:bg-paper">Try again</button>
          </div>
        ) : filteredEmployees.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-14 text-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-md border border-line bg-paper text-muted"><Users size={20} /></span>
            <p className="mt-4 font-display text-xl text-ink">{employees.length === 0 ? "No employees yet" : "No matching employees"}</p>
            <p className="mt-2 max-w-sm text-sm text-muted">
              {employees.length === 0 ? "Add your first employee to start building the directory." : "Try changing your search or filters."}
            </p>
            {employees.length === 0
              ? <button type="button" onClick={startCreate} className="mt-4 rounded-md bg-accent px-4 py-2 text-sm font-medium text-on-accent">Add employee</button>
              : <button type="button" onClick={resetFilters} className="mt-4 rounded-md border border-line px-4 py-2 text-sm font-medium text-ink">Clear filters</button>}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] border-collapse text-left">
                <thead className="border-b border-line bg-paper/60">
                  <tr>
                    <th scope="col" aria-sort={sortField === "name" ? (sortDirection === "asc" ? "ascending" : "descending") : "none"} className="px-5 py-3"><SortButton field="name" activeField={sortField} direction={sortDirection} onSort={changeSort}>Employee</SortButton></th>
                    <th scope="col" aria-sort={sortField === "employeeCode" ? (sortDirection === "asc" ? "ascending" : "descending") : "none"} className="px-4 py-3"><SortButton field="employeeCode" activeField={sortField} direction={sortDirection} onSort={changeSort}>Employee ID</SortButton></th>
                    <th scope="col" aria-sort={sortField === "department" ? (sortDirection === "asc" ? "ascending" : "descending") : "none"} className="px-4 py-3"><SortButton field="department" activeField={sortField} direction={sortDirection} onSort={changeSort}>Department</SortButton></th>
                    <th scope="col" aria-sort={sortField === "designation" ? (sortDirection === "asc" ? "ascending" : "descending") : "none"} className="px-4 py-3"><SortButton field="designation" activeField={sortField} direction={sortDirection} onSort={changeSort}>Job title</SortButton></th>
                    <th scope="col" className="px-4 py-3"><span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">Type</span></th>
                    <th scope="col" aria-sort={sortField === "dateOfJoining" ? (sortDirection === "asc" ? "ascending" : "descending") : "none"} className="px-4 py-3"><SortButton field="dateOfJoining" activeField={sortField} direction={sortDirection} onSort={changeSort}>Joined</SortButton></th>
                    <th scope="col" aria-sort={sortField === "status" ? (sortDirection === "asc" ? "ascending" : "descending") : "none"} className="px-4 py-3"><SortButton field="status" activeField={sortField} direction={sortDirection} onSort={changeSort}>Status</SortButton></th>
                    <th scope="col" className="px-4 py-3"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {visibleEmployees.map((employee) => (
                    <tr key={employee.id} className="group hover:bg-paper/50">
                      <td className="px-5 py-3.5">
                        <Link to={ROUTES.employeeProfile(employee.id)} className="flex min-w-44 items-center gap-3 rounded-sm">
                          <EmployeeAvatar employee={employee} size="sm" />
                          <span>
                            <span className="block text-xs font-semibold text-ink group-hover:text-accent">{employee.firstName} {employee.lastName}</span>
                            <span className="mt-0.5 block text-[11px] text-muted">{employee.email}</span>
                          </span>
                        </Link>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[11px] text-muted">{employee.employeeCode}</td>
                      <td className="px-4 py-3.5 text-xs text-ink">{departmentMap.get(employee.departmentId) ?? "—"}</td>
                      <td className="px-4 py-3.5 text-xs text-muted">{employee.designation}</td>
                      <td className="px-4 py-3.5 text-xs text-muted">{employee.employmentType}</td>
                      <td className="px-4 py-3.5 whitespace-nowrap font-mono text-[10px] text-muted">{format(parseISO(employee.dateOfJoining), "MMM d, yyyy")}</td>
                      <td className="px-4 py-3.5"><EmployeeStatusBadge status={employee.status} /></td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          <Link to={ROUTES.employeeProfile(employee.id)} aria-label={`View ${employee.firstName} ${employee.lastName}`} className="rounded-md p-2 text-muted hover:bg-paper hover:text-ink"><Eye size={15} /></Link>
                          <button type="button" aria-label={`Edit ${employee.firstName} ${employee.lastName}`} onClick={() => startEdit(employee)} className="rounded-md p-2 text-muted hover:bg-paper hover:text-ink"><Pencil size={15} /></button>
                          <button type="button" aria-label={`Delete ${employee.firstName} ${employee.lastName}`} onClick={() => setDeleteTarget(employee)} className="rounded-md p-2 text-muted hover:bg-negative-soft hover:text-negative"><Trash2 size={15} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3.5">
              <p className="font-mono text-[10px] text-muted">
                Showing {Math.min((page - 1) * PAGE_SIZE + 1, filteredEmployees.length)}–{Math.min(page * PAGE_SIZE, filteredEmployees.length)} of {filteredEmployees.length}
              </p>
              <div className="flex items-center gap-1">
                <button type="button" aria-label="Previous page" disabled={page === 1} onClick={() => setPage((current) => Math.max(1, current - 1))} className="rounded-md border border-line p-2 text-muted hover:bg-paper disabled:cursor-not-allowed disabled:opacity-40"><ChevronLeft size={15} /></button>
                {Array.from({ length: pageCount }, (_, index) => index + 1).map((pageNumber) => (
                  <button
                    key={pageNumber}
                    type="button"
                    aria-label={`Page ${pageNumber}`}
                    aria-current={pageNumber === page ? "page" : undefined}
                    onClick={() => setPage(pageNumber)}
                    className={`h-8 min-w-8 rounded-md px-2 font-mono text-xs ${pageNumber === page ? "bg-accent text-on-accent" : "text-muted hover:bg-paper hover:text-ink"}`}
                  >
                    {pageNumber}
                  </button>
                ))}
                <button type="button" aria-label="Next page" disabled={page === pageCount} onClick={() => setPage((current) => Math.min(pageCount, current + 1))} className="rounded-md border border-line p-2 text-muted hover:bg-paper disabled:cursor-not-allowed disabled:opacity-40"><ChevronRight size={15} /></button>
              </div>
            </div>
          </>
        )}
      </section>

      {toast && (
        <div role={toast.tone === "error" ? "alert" : "status"} className={`fixed bottom-5 right-5 z-50 max-w-sm rounded-md border px-4 py-3 text-sm ${toast.tone === "error" ? "border-negative bg-negative-soft text-negative" : "border-positive bg-positive-soft text-positive"}`}>
          {toast.text}
        </div>
      )}
      {formOpen && (
        <EmployeeFormModal
          key={editingEmployee?.id ?? "new-employee"}
          employee={editingEmployee}
          employees={employees}
          departments={departments}
          onClose={() => {
            setFormOpen(false);
            setEditingEmployee(null);
          }}
          onSave={saveEmployee}
        />
      )}
      {deleteTarget && (
        <ConfirmDialog
          title="Delete employee?"
          description={`This will remove ${deleteTarget.firstName} ${deleteTarget.lastName} and their related mock attendance and employment history from this demo.`}
          confirmLabel="Delete employee"
          isPending={deleteMutation.isPending}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => void confirmDelete()}
        />
      )}
    </div>
  );
}
