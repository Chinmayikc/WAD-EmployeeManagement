export type EmploymentType = "Full-time" | "Part-time" | "Contract" | "Intern";
export type EmployeeStatus = "Active" | "On Leave" | "Resigned" | "Terminated";
export type AttendanceStatus = "Present" | "Absent" | "Late" | "Half-day" | "On Leave";
export type EmploymentRecordType =
  | "Joining"
  | "Promotion"
  | "Transfer"
  | "Salary Revision"
  | "Resignation"
  | "Termination";
export type UserRole = "Admin" | "HR" | "Employee";

export interface Employee {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  avatarUrl: string;
  dateOfBirth: string;
  gender: string;
  address: string;
  departmentId: string;
  designation: string;
  dateOfJoining: string;
  employmentType: EmploymentType;
  status: EmployeeStatus;
  salary: number;
  managerId: string | null;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  description: string;
  headEmployeeId: string | null;
  employeeCount: number;
  createdAt: string;
}

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  date: string;
  checkIn: string | null;
  checkOut: string | null;
  status: AttendanceStatus;
  workHours: number;
}

export interface EmploymentRecord {
  id: string;
  employeeId: string;
  type: EmploymentRecordType;
  effectiveDate: string;
  fromValue: string;
  toValue: string;
  remarks: string;
  documentUrl: string | null;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}
