import { useMemo, useState, type FormEvent } from "react";
import { Building2, Pencil, Plus, Trash2, Users } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { createDepartment, deleteDepartment, getDepartments, getEmployees, updateDepartment } from "../api/employees";
import type { Department, Employee } from "../types";

type DepartmentForm = Pick<Department, "name" | "code" | "description" | "headEmployeeId">;
const emptyForm: DepartmentForm = { name: "", code: "", description: "", headEmployeeId: null };
const inputClass = "w-full rounded-md border border-line bg-surface px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent";

export function DepartmentsPage() {
  const queryClient = useQueryClient();
  const departmentsQuery = useQuery({ queryKey: ["departments"], queryFn: getDepartments });
  const employeesQuery = useQuery({ queryKey: ["employees"], queryFn: getEmployees });
  const [editing, setEditing] = useState<Department | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<DepartmentForm>(emptyForm);
  const [deleteTarget, setDeleteTarget] = useState<Department | null>(null);
  const [error, setError] = useState("");
  const saveMutation = useMutation({
    mutationFn: (input: DepartmentForm) => editing ? updateDepartment(editing.id, input) : createDepartment(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["departments"] });
      setFormOpen(false);
      setEditing(null);
      setForm(emptyForm);
    },
  });
  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteDepartment(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["departments"] });
      setDeleteTarget(null);
    },
  });
  const employeesById = useMemo(() => new Map((employeesQuery.data ?? []).map((employee) => [employee.id, employee])), [employeesQuery.data]);

  function openCreate() { setEditing(null); setForm(emptyForm); setError(""); setFormOpen(true); }
  function openEdit(department: Department) {
    setEditing(department);
    setForm({ name: department.name, code: department.code, description: department.description, headEmployeeId: department.headEmployeeId });
    setError("");
    setFormOpen(true);
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    try { await saveMutation.mutateAsync({ ...form, name: form.name.trim(), code: form.code.trim(), description: form.description.trim() }); }
    catch (saveError) { setError(saveError instanceof Error ? saveError.message : "Unable to save department."); }
  }

  const departments = departmentsQuery.data ?? [];
  return (
    <div>
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div><p className="eyebrow">Organization structure</p><h1 className="mt-2 font-display text-3xl font-medium tracking-tight text-ink sm:text-4xl">Departments</h1><p className="mt-2 text-sm text-muted">Organize teams, ownership, and department details.</p></div>
        <button type="button" onClick={openCreate} className="flex items-center gap-2 rounded-md bg-accent px-4 py-2.5 text-sm font-medium text-on-accent hover:opacity-90"><Plus size={16} /> Add department</button>
      </div>
      {departmentsQuery.isError ? <p role="alert" className="rounded-md border border-negative bg-negative-soft px-4 py-3 text-sm text-negative">Departments could not be loaded. {departmentsQuery.error instanceof Error ? departmentsQuery.error.message : "Try again."}</p> : (
        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {departments.map((department) => {
            const head = department.headEmployeeId ? employeesById.get(department.headEmployeeId) : null;
            return <article key={department.id} className="rounded-md border border-line bg-surface p-5">
              <div className="flex items-start justify-between gap-3"><div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-md bg-accent-soft text-accent"><Building2 size={18} /></span><div><p className="font-semibold text-ink">{department.name}</p><p className="mt-0.5 font-mono text-[10px] text-muted">{department.code}</p></div></div><span className="rounded-md border border-line px-2 py-1 text-[10px] font-medium text-muted">{department.employeeCount} people</span></div>
              <p className="mt-4 min-h-10 text-sm leading-5 text-muted">{department.description || "No description provided."}</p>
              <div className="mt-5 flex items-center justify-between border-t border-line pt-4"><p className="flex items-center gap-2 text-xs text-muted"><Users size={14} /> {head ? `${head.firstName} ${head.lastName}` : "No department head"}</p><div className="flex gap-1"><button type="button" aria-label={`Edit ${department.name}`} onClick={() => openEdit(department)} className="rounded-md p-2 text-muted hover:bg-paper hover:text-ink"><Pencil size={15} /></button><button type="button" aria-label={`Delete ${department.name}`} onClick={() => setDeleteTarget(department)} className="rounded-md p-2 text-muted hover:bg-negative-soft hover:text-negative"><Trash2 size={15} /></button></div></div>
            </article>;
          })}
        </section>
      )}
      {formOpen && <div className="fixed inset-0 z-50 flex items-center justify-center bg-overlay px-5 py-8"><form onSubmit={submit} className="w-full max-w-lg rounded-md border border-line bg-surface p-6"><div className="flex items-start justify-between"><div><p className="eyebrow">Department</p><h2 className="mt-2 font-display text-2xl text-ink">{editing ? "Edit department" : "Add department"}</h2></div><button type="button" onClick={() => setFormOpen(false)} className="text-sm text-muted">Close</button></div><div className="mt-6 grid gap-4 sm:grid-cols-2"><label className="text-xs font-medium text-ink">Name<input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className={`${inputClass} mt-1.5`} /></label><label className="text-xs font-medium text-ink">Code<input required minLength={2} value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value })} className={`${inputClass} mt-1.5`} /></label><label className="text-xs font-medium text-ink sm:col-span-2">Description<textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} className={`${inputClass} mt-1.5 min-h-24`} /></label><label className="text-xs font-medium text-ink sm:col-span-2">Department head<select value={form.headEmployeeId ?? ""} onChange={(event) => setForm({ ...form, headEmployeeId: event.target.value || null })} className={`${inputClass} mt-1.5`}><option value="">No department head</option>{(employeesQuery.data ?? []).map((employee: Employee) => <option key={employee.id} value={employee.id}>{employee.firstName} {employee.lastName}</option>)}</select></label></div>{error && <p role="alert" className="mt-4 rounded-md border border-negative bg-negative-soft px-3 py-2 text-xs text-negative">{error}</p>}<div className="mt-6 flex justify-end gap-2"><button type="button" onClick={() => setFormOpen(false)} className="rounded-md border border-line px-4 py-2 text-sm text-ink">Cancel</button><button disabled={saveMutation.isPending} className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-on-accent disabled:opacity-60">{saveMutation.isPending ? "Saving…" : "Save department"}</button></div></form></div>}
      {deleteTarget && <ConfirmDialog title="Delete department?" description={`This will remove ${deleteTarget.name}. Departments with employees cannot be deleted until those employees are moved.`} confirmLabel="Delete department" isPending={deleteMutation.isPending} onCancel={() => setDeleteTarget(null)} onConfirm={() => void deleteMutation.mutateAsync(deleteTarget.id).catch((deleteError) => { setError(deleteError instanceof Error ? deleteError.message : "Unable to delete department."); setDeleteTarget(null); })} />}
    </div>
  );
}
