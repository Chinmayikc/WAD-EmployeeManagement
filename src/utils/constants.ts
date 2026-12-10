export const APP_NAME = "Orbit People";
export const ROUTES = {
  login: "/login",
  dashboard: "/dashboard",
  employees: "/employees",
  employeeProfile: (employeeId: string) => `/employees/${employeeId}`,
} as const;

export const DEMO_CREDENTIALS = {
  email: "admin@orbitpeople.com",
  password: "demo123",
} as const;

export const EMPLOYMENT_TYPES = ["Full-time", "Part-time", "Contract", "Intern"] as const;
export const EMPLOYEE_STATUSES = ["Active", "On Leave", "Resigned", "Terminated"] as const;
export const GENDER_OPTIONS = ["Female", "Male", "Non-binary", "Prefer not to say"] as const;
export const ATTENDANCE_STATUSES = ["Present", "Absent", "Late", "Half-day", "On Leave"] as const;
export const EMPLOYMENT_RECORD_TYPES = ["Joining", "Promotion", "Transfer", "Salary Revision", "Resignation", "Termination"] as const;
