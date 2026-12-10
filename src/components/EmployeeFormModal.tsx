import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { format } from "date-fns";
import { z } from "zod";
import type { Department, Employee } from "../types";
import { EMPLOYEE_STATUSES, EMPLOYMENT_TYPES, GENDER_OPTIONS } from "../utils/constants";
import type { EmployeeInput } from "../api/mock/employees";

const employeeSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required."),
  lastName: z.string().trim().min(1, "Last name is required."),
  dateOfBirth: z.string().min(1, "Date of birth is required."),
  gender: z.enum(GENDER_OPTIONS),
  employeeCode: z.string().trim().min(2, "Employee ID must be at least 2 characters."),
  departmentId: z.string().min(1, "Choose a department."),
  designation: z.string().trim().min(1, "Job title is required."),
  dateOfJoining: z.string().min(1, "Joining date is required."),
  employmentType: z.enum(EMPLOYMENT_TYPES),
  status: z.enum(EMPLOYEE_STATUSES),
  salary: z.number().positive("Salary must be greater than zero."),
  managerId: z.string(),
  email: z.string().trim().email("Enter a valid email address."),
  phone: z.string().trim().min(7, "Enter a valid phone number."),
  address: z.string().trim().min(3, "Address is required."),
});

type EmployeeFormValues = z.infer<typeof employeeSchema>;
type FormField = keyof EmployeeFormValues;

interface EmployeeFormModalProps {
  employee: Employee | null;
  employees: Employee[];
  departments: Department[];
  onClose: () => void;
  onSave: (input: EmployeeInput) => Promise<void>;
}

const steps = [
  { title: "Personal", fields: ["firstName", "lastName", "dateOfBirth", "gender"] as FormField[] },
  { title: "Job", fields: ["employeeCode", "departmentId", "designation", "dateOfJoining", "employmentType", "status", "salary", "managerId"] as FormField[] },
  { title: "Contact", fields: ["email", "phone", "address"] as FormField[] },
];

const fieldClass = "mt-1.5 w-full rounded-md border border-line bg-surface px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent";
const labelClass = "block text-xs font-medium text-ink";

export function EmployeeFormModal({ employee, employees, departments, onClose, onSave }: EmployeeFormModalProps) {
  const [step, setStep] = useState(0);
  const [saveError, setSaveError] = useState("");
  const {
    register,
    handleSubmit,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm<EmployeeFormValues>({
    resolver: zodResolver(employeeSchema),
    defaultValues: {
      firstName: employee?.firstName ?? "",
      lastName: employee?.lastName ?? "",
      dateOfBirth: employee?.dateOfBirth ?? "",
      gender: GENDER_OPTIONS.find((gender) => gender === employee?.gender) ?? GENDER_OPTIONS[0],
      employeeCode: employee?.employeeCode ?? "",
      departmentId: employee?.departmentId ?? departments[0]?.id ?? "",
      designation: employee?.designation ?? "",
      dateOfJoining: employee?.dateOfJoining ?? format(new Date(), "yyyy-MM-dd"),
      employmentType: employee?.employmentType ?? EMPLOYMENT_TYPES[0],
      status: employee?.status ?? EMPLOYEE_STATUSES[0],
      salary: employee?.salary ?? 60_000,
      managerId: employee?.managerId ?? "",
      email: employee?.email ?? "",
      phone: employee?.phone ?? "",
      address: employee?.address ?? "",
    },
  });

  useEffect(() => {
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape" && !isSubmitting) onClose();
    }
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [isSubmitting, onClose]);

  async function goToNextStep() {
    const valid = await trigger(steps[step].fields);
    if (valid) setStep((current) => Math.min(current + 1, steps.length - 1));
  }

  async function submit(values: EmployeeFormValues) {
    setSaveError("");
    const input: EmployeeInput = {
      ...values,
      managerId: values.managerId || null,
      avatarUrl: employee?.avatarUrl ?? "",
    };
    try {
      await onSave(input);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Unable to save this employee.");
    }
  }

  function errorFor(field: FormField) {
    return errors[field]?.message;
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-overlay p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="employee-form-title"
        className="max-h-[min(90vh,760px)] w-full max-w-2xl overflow-y-auto rounded-md border border-line bg-surface"
      >
        <div className="flex items-start justify-between border-b border-line px-6 py-5">
          <div>
            <p className="eyebrow">{employee ? "Update employee" : "New team member"}</p>
            <h2 id="employee-form-title" className="mt-2 font-display text-2xl text-ink">
              {employee ? "Edit employee" : "Add employee"}
            </h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close employee form" className="rounded-md p-2 text-muted hover:bg-paper">
            <X size={18} />
          </button>
        </div>

        <div className="grid grid-cols-3 border-b border-line px-6 py-4">
          {steps.map(({ title }, index) => (
            <div key={title} aria-current={step === index ? "step" : undefined} className={`flex items-center gap-2 text-xs ${step === index ? "font-semibold text-accent" : "text-muted"}`}>
              <span className={`flex h-6 w-6 items-center justify-center rounded-md border text-[10px] ${step >= index ? "border-accent bg-accent text-on-accent" : "border-line"}`}>
                {index + 1}
              </span>
              {title}
            </div>
          ))}
        </div>

        <form onSubmit={handleSubmit(submit)} noValidate className="px-6 py-5">
          {step === 0 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass} htmlFor="firstName">First name</label>
                <input id="firstName" autoComplete="given-name" className={fieldClass} {...register("firstName")} />
                {errorFor("firstName") && <p className="mt-1 text-xs text-negative">{errorFor("firstName")}</p>}
              </div>
              <div>
                <label className={labelClass} htmlFor="lastName">Last name</label>
                <input id="lastName" autoComplete="family-name" className={fieldClass} {...register("lastName")} />
                {errorFor("lastName") && <p className="mt-1 text-xs text-negative">{errorFor("lastName")}</p>}
              </div>
              <div>
                <label className={labelClass} htmlFor="dateOfBirth">Date of birth</label>
                <input id="dateOfBirth" type="date" className={fieldClass} {...register("dateOfBirth")} />
                {errorFor("dateOfBirth") && <p className="mt-1 text-xs text-negative">{errorFor("dateOfBirth")}</p>}
              </div>
              <div>
                <label className={labelClass} htmlFor="gender">Gender</label>
                <select id="gender" className={fieldClass} {...register("gender")}>
                  {GENDER_OPTIONS.map((gender) => <option key={gender} value={gender}>{gender}</option>)}
                </select>
                {errorFor("gender") && <p className="mt-1 text-xs text-negative">{errorFor("gender")}</p>}
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass} htmlFor="employeeCode">Employee ID</label>
                <input id="employeeCode" className={fieldClass} placeholder="EMP-1041" {...register("employeeCode")} />
                {errorFor("employeeCode") && <p className="mt-1 text-xs text-negative">{errorFor("employeeCode")}</p>}
              </div>
              <div>
                <label className={labelClass} htmlFor="departmentId">Department</label>
                <select id="departmentId" className={fieldClass} {...register("departmentId")}>
                  <option value="">Select department</option>
                  {departments.map((department) => <option key={department.id} value={department.id}>{department.name}</option>)}
                </select>
                {errorFor("departmentId") && <p className="mt-1 text-xs text-negative">{errorFor("departmentId")}</p>}
              </div>
              <div>
                <label className={labelClass} htmlFor="designation">Job title</label>
                <input id="designation" className={fieldClass} {...register("designation")} />
                {errorFor("designation") && <p className="mt-1 text-xs text-negative">{errorFor("designation")}</p>}
              </div>
              <div>
                <label className={labelClass} htmlFor="dateOfJoining">Date of joining</label>
                <input id="dateOfJoining" type="date" className={fieldClass} {...register("dateOfJoining")} />
                {errorFor("dateOfJoining") && <p className="mt-1 text-xs text-negative">{errorFor("dateOfJoining")}</p>}
              </div>
              <div>
                <label className={labelClass} htmlFor="employmentType">Employment type</label>
                <select id="employmentType" className={fieldClass} {...register("employmentType")}>
                  {EMPLOYMENT_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
                </select>
              </div>
              <div>
                <label className={labelClass} htmlFor="status">Status</label>
                <select id="status" className={fieldClass} {...register("status")}>
                  {EMPLOYEE_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
                </select>
              </div>
              <div>
                <label className={labelClass} htmlFor="salary">Annual salary (USD)</label>
                <input id="salary" type="number" min="1" step="1000" className={fieldClass} {...register("salary", { valueAsNumber: true })} />
                {errorFor("salary") && <p className="mt-1 text-xs text-negative">{errorFor("salary")}</p>}
              </div>
              <div>
                <label className={labelClass} htmlFor="managerId">Manager</label>
                <select id="managerId" className={fieldClass} {...register("managerId")}>
                  <option value="">No manager</option>
                  {employees.filter((item) => item.id !== employee?.id).map((manager) => (
                    <option key={manager.id} value={manager.id}>{manager.firstName} {manager.lastName}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className={labelClass} htmlFor="email">Work email</label>
                <input id="email" type="email" autoComplete="email" className={fieldClass} {...register("email")} />
                {errorFor("email") && <p className="mt-1 text-xs text-negative">{errorFor("email")}</p>}
              </div>
              <div>
                <label className={labelClass} htmlFor="phone">Phone</label>
                <input id="phone" type="tel" autoComplete="tel" className={fieldClass} {...register("phone")} />
                {errorFor("phone") && <p className="mt-1 text-xs text-negative">{errorFor("phone")}</p>}
              </div>
              <div>
                <label className={labelClass} htmlFor="address">Address</label>
                <textarea id="address" rows={3} autoComplete="street-address" className={fieldClass} {...register("address")} />
                {errorFor("address") && <p className="mt-1 text-xs text-negative">{errorFor("address")}</p>}
              </div>
            </div>
          )}

          {saveError && <p role="alert" className="mt-4 rounded-md border border-negative bg-negative-soft px-3 py-2 text-sm text-negative">{saveError}</p>}
          <div className="mt-7 flex items-center justify-between border-t border-line pt-4">
            <button type="button" disabled={step === 0 || isSubmitting} onClick={() => setStep((current) => current - 1)} className="flex items-center gap-1 rounded-md px-3 py-2 text-sm font-medium text-muted hover:bg-paper disabled:invisible">
              <ArrowLeft size={15} /> Back
            </button>
            {step < steps.length - 1 ? (
              <button type="button" onClick={goToNextStep} className="flex items-center gap-2 rounded-md bg-accent px-4 py-2.5 text-sm font-medium text-on-accent hover:opacity-90">
                Continue <ArrowRight size={15} />
              </button>
            ) : (
              <button type="submit" disabled={isSubmitting} className="rounded-md bg-accent px-4 py-2.5 text-sm font-medium text-on-accent hover:opacity-90 disabled:opacity-60">
                {isSubmitting ? "Saving…" : employee ? "Save changes" : "Add employee"}
              </button>
            )}
          </div>
        </form>
      </section>
    </div>
  );
}
