import { apiClient } from "./client";
import type { AttendanceRecord, Department, Employee, EmploymentRecord } from "../types";

export type EmployeeInput = Omit<Employee, "id">;

export async function getEmployees() { return (await apiClient.get<Employee[]>("/employees")).data; }
export async function getEmployee(id: string) { return (await apiClient.get<Employee>(`/employees/${id}`)).data; }
export async function getDepartments() { return (await apiClient.get<Department[]>("/departments")).data; }
export async function getEmployeeAttendance(id: string) { return (await apiClient.get<AttendanceRecord[]>(`/employees/${id}/attendance`)).data; }
export async function getAttendanceForDate(date: string) { return (await apiClient.get<AttendanceRecord[]>("/attendance", { params: { date } })).data; }
export type AttendanceInput = Pick<AttendanceRecord, "date" | "checkIn" | "checkOut" | "status" | "workHours">;
export async function saveEmployeeAttendance(id: string, input: AttendanceInput) { return (await apiClient.post<AttendanceRecord>(`/employees/${id}/attendance`, input)).data; }
export async function getEmployeeEmploymentHistory(id: string) { return (await apiClient.get<EmploymentRecord[]>(`/employees/${id}/employment-history`)).data; }
export async function getEmploymentRecords() { return (await apiClient.get<EmploymentRecord[]>("/employment-records")).data; }
export async function createDepartment(input: Pick<Department, "name" | "code" | "description" | "headEmployeeId">) { return (await apiClient.post<Department>("/departments", input)).data; }
export async function updateDepartment(id: string, input: Pick<Department, "name" | "code" | "description" | "headEmployeeId">) { return (await apiClient.put<Department>(`/departments/${id}`, input)).data; }
export async function deleteDepartment(id: string) { await apiClient.delete(`/departments/${id}`); }
export async function createEmployee(input: EmployeeInput) { return (await apiClient.post<Employee>("/employees", input)).data; }
export async function updateEmployee(id: string, input: EmployeeInput) { return (await apiClient.put<Employee>(`/employees/${id}`, input)).data; }
export async function deleteEmployee(id: string) { await apiClient.delete(`/employees/${id}`); }
