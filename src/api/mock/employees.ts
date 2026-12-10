import { addYears, eachDayOfInterval, format, getDay, parseISO, subDays, subMonths } from "date-fns";
import type {
  AttendanceRecord,
  AttendanceStatus,
  Department,
  Employee,
  EmploymentRecord,
  EmploymentRecordType,
} from "../../types";
import {
  ATTENDANCE_STATUSES,
  EMPLOYEE_STATUSES,
  EMPLOYMENT_RECORD_TYPES,
  EMPLOYMENT_TYPES,
  GENDER_OPTIONS,
} from "../../utils/constants";

export type EmployeeInput = Omit<Employee, "id">;

const NETWORK_DELAY_MS = 300;
const wait = () => new Promise((resolve) => window.setTimeout(resolve, NETWORK_DELAY_MS));

const departmentSeed: Omit<Department, "employeeCount">[] = [
  { id: "department-engineering", name: "Engineering", code: "ENG", description: "Product engineering and quality", headEmployeeId: "employee-001", createdAt: "2019-04-15" },
  { id: "department-people", name: "People & Culture", code: "PPL", description: "People operations and talent", headEmployeeId: "employee-002", createdAt: "2019-04-15" },
  { id: "department-finance", name: "Finance", code: "FIN", description: "Finance, planning, and accounting", headEmployeeId: "employee-003", createdAt: "2019-04-15" },
  { id: "department-design", name: "Design", code: "DSN", description: "Product design and research", headEmployeeId: "employee-004", createdAt: "2019-04-15" },
  { id: "department-operations", name: "Operations", code: "OPS", description: "Business and workplace operations", headEmployeeId: "employee-005", createdAt: "2019-04-15" },
  { id: "department-marketing", name: "Marketing", code: "MKT", description: "Brand, content, and growth", headEmployeeId: "employee-006", createdAt: "2019-04-15" },
];

const firstNames = [
  "Alex", "Priya", "Jordan", "Maya", "Noah", "Sofia", "Ethan", "Aisha", "Liam", "Amara",
  "Mateo", "Nina", "Owen", "Leila", "Arjun", "Grace", "Theo", "Zara", "Caleb", "Ivy",
];

const lastNames = [
  "Morgan", "Sharma", "Reed", "Patel", "Brooks", "Kim", "Bennett", "Khan", "Carter", "Lopez",
  "Chen", "Foster", "Singh", "Parker", "Wright", "Rivera", "Scott", "Turner", "Adams", "Murphy",
  "Price", "Desai", "Hayes", "Baker", "Coleman", "Ward", "Flores", "Ross", "Jenkins", "Powell",
  "Long", "Perry", "Bailey", "Hughes", "Butler", "Barnes", "Fisher", "Simmons", "Graham", "Diaz",
];

const departmentsByEmployeeIndex = departmentSeed.map((department) => department.id);
const designationsByDepartment: Record<string, string[]> = {
  "department-engineering": ["Software Engineer", "Senior Engineer", "QA Engineer", "Engineering Manager"],
  "department-people": ["People Partner", "Recruiter", "HR Operations Specialist", "People Manager"],
  "department-finance": ["Financial Analyst", "Accountant", "Payroll Specialist", "Finance Manager"],
  "department-design": ["Product Designer", "UX Researcher", "Visual Designer", "Design Lead"],
  "department-operations": ["Operations Coordinator", "Program Manager", "Workplace Specialist", "Operations Lead"],
  "department-marketing": ["Marketing Specialist", "Content Strategist", "Growth Associate", "Marketing Lead"],
};

const employmentTypes = [EMPLOYMENT_TYPES[0], EMPLOYMENT_TYPES[0], EMPLOYMENT_TYPES[0], EMPLOYMENT_TYPES[1], EMPLOYMENT_TYPES[2], EMPLOYMENT_TYPES[3]] as const;
const addresses = [
  "Brooklyn, New York",
  "Queens, New York",
  "Austin, Texas",
  "Seattle, Washington",
  "Portland, Oregon",
  "Toronto, Ontario",
  "Chicago, Illinois",
  "Denver, Colorado",
];

const employees: Employee[] = Array.from({ length: 40 }, (_, index) => {
  const firstName = firstNames[index % firstNames.length];
  const lastName = lastNames[(index * 7) % lastNames.length];
  const departmentId = departmentsByEmployeeIndex[index % departmentsByEmployeeIndex.length];
  const year = 2017 + (index % 9);
  const month = (index * 2) % 12;
  const dateOfJoining = format(new Date(year, month, 1), "yyyy-MM-dd");
  const status = index === 10 || index === 23
    ? EMPLOYEE_STATUSES[2]
    : index === 31
      ? EMPLOYEE_STATUSES[3]
      : index === 7 || index === 18 || index === 28
        ? EMPLOYEE_STATUSES[1]
        : EMPLOYEE_STATUSES[0];
  const departmentIndex = index % departmentsByEmployeeIndex.length;
  const id = `employee-${String(index + 1).padStart(3, "0")}`;

  return {
    id,
    employeeCode: `EMP-${String(1001 + index)}`,
    firstName,
    lastName,
    email: `${firstName}.${lastName}@orbitpeople.com`.toLowerCase(),
    phone: `+1 (555) ${String(100 + ((index * 37) % 900))}-${String(1000 + index)}`,
    avatarUrl: "",
    dateOfBirth: format(new Date(1985 + (index % 15), (index * 5) % 12, 4 + ((index * 3) % 24)), "yyyy-MM-dd"),
    gender: GENDER_OPTIONS[index % GENDER_OPTIONS.length],
    address: addresses[index % addresses.length],
    departmentId,
    designation: designationsByDepartment[departmentId][index % 4],
    dateOfJoining,
    employmentType: employmentTypes[index % employmentTypes.length],
    status,
    salary: 48_000 + (index % 8) * 7_500 + departmentIndex * 1_800,
    managerId: index < departmentsByEmployeeIndex.length
      ? null
      : `employee-${String(departmentIndex + 1).padStart(3, "0")}`,
  };
});

const attendanceStatuses: AttendanceStatus[] = [
  ATTENDANCE_STATUSES[0],
  ATTENDANCE_STATUSES[0],
  ATTENDANCE_STATUSES[0],
  ATTENDANCE_STATUSES[2],
  ATTENDANCE_STATUSES[3],
  ATTENDANCE_STATUSES[1],
];

let attendanceRecords: AttendanceRecord[] = employees
  .filter((employee) => employee.status === EMPLOYEE_STATUSES[0] || employee.status === EMPLOYEE_STATUSES[1])
  .flatMap((employee, employeeIndex) =>
    eachDayOfInterval({ start: subDays(new Date(), 29), end: new Date() })
      .filter((date) => getDay(date) !== 0 && getDay(date) !== 6)
      .map((date, dayIndex) => {
        const status: AttendanceStatus = employee.status === EMPLOYEE_STATUSES[1] && (dayIndex + employeeIndex) % 3 !== 0
          ? ATTENDANCE_STATUSES[4]
          : attendanceStatuses[(dayIndex + employeeIndex) % attendanceStatuses.length];
        const hasWorkTime = status === ATTENDANCE_STATUSES[0] || status === ATTENDANCE_STATUSES[2] || status === ATTENDANCE_STATUSES[3];
        const checkIn = status === ATTENDANCE_STATUSES[2] ? "09:24" : hasWorkTime ? "09:00" : null;
        const workHours = status === ATTENDANCE_STATUSES[3] ? 4 : status === ATTENDANCE_STATUSES[0] || status === ATTENDANCE_STATUSES[2] ? 8 : 0;

        return {
          id: `attendance-${employee.id}-${format(date, "yyyy-MM-dd")}`,
          employeeId: employee.id,
          date: format(date, "yyyy-MM-dd"),
          checkIn,
          checkOut: hasWorkTime ? (status === ATTENDANCE_STATUSES[3] ? "13:00" : "17:30") : null,
          status,
          workHours,
        };
      }),
  );

let employmentRecords: EmploymentRecord[] = employees.flatMap((employee, index) => {
  const records: EmploymentRecord[] = [{
    id: `record-joining-${employee.id}`,
    employeeId: employee.id,
    type: EMPLOYMENT_RECORD_TYPES[0],
    effectiveDate: employee.dateOfJoining,
    fromValue: "Candidate",
    toValue: employee.designation,
    remarks: `Joined ${departmentSeed[index % departmentSeed.length].name}.`,
    documentUrl: null,
  }];
  const joinDate = parseISO(employee.dateOfJoining);
  const joiningYear = joinDate.getFullYear();

  if (joiningYear <= 2023 && index % 4 === 0) {
    records.push({
      id: `record-promotion-${employee.id}`,
      employeeId: employee.id,
      type: "Promotion",
      effectiveDate: format(addYears(joinDate, 2), "yyyy-MM-dd"),
      fromValue: "Associate",
      toValue: employee.designation,
      remarks: "Promoted in recognition of strong performance.",
      documentUrl: null,
    });
  }

  if (employee.status === EMPLOYEE_STATUSES[2] || employee.status === EMPLOYEE_STATUSES[3]) {
    const type: EmploymentRecordType = employee.status === EMPLOYEE_STATUSES[2] ? EMPLOYMENT_RECORD_TYPES[4] : EMPLOYMENT_RECORD_TYPES[5];
    records.push({
      id: `record-exit-${employee.id}`,
      employeeId: employee.id,
      type,
      effectiveDate: format(subMonths(new Date(), 2 + (index % 4)), "yyyy-MM-dd"),
      fromValue: employee.designation,
      toValue: employee.status,
      remarks: employee.status === EMPLOYEE_STATUSES[2] ? "Resignation recorded." : "Employment ended.",
      documentUrl: null,
    });
  }

  return records;
});

let nextEmployeeNumber = employees.length + 1;

function assertUniqueEmployeeFields(input: EmployeeInput, currentId?: string) {
  const duplicateCode = employees.some(
    (employee) => employee.id !== currentId && employee.employeeCode.toLowerCase() === input.employeeCode.toLowerCase(),
  );
  if (duplicateCode) throw new Error("That employee ID is already in use.");

  const duplicateEmail = employees.some(
    (employee) => employee.id !== currentId && employee.email.toLowerCase() === input.email.toLowerCase(),
  );
  if (duplicateEmail) throw new Error("That email address is already in use.");
}

export async function getEmployees(): Promise<Employee[]> {
  await wait();
  return employees.map((employee) => ({ ...employee }));
}

export async function getEmployee(id: string): Promise<Employee> {
  await wait();
  const employee = employees.find((item) => item.id === id);
  if (!employee) throw new Error("Employee not found.");
  return { ...employee };
}

export async function getDepartments(): Promise<Department[]> {
  await wait();
  return departmentSeed.map((department) => ({
    ...department,
    employeeCount: employees.filter((employee) => employee.departmentId === department.id).length,
  }));
}

export async function getEmployeeAttendance(employeeId: string): Promise<AttendanceRecord[]> {
  await wait();
  return attendanceRecords
    .filter((record) => record.employeeId === employeeId)
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((record) => ({ ...record }));
}

export async function getAttendanceForDate(date: string): Promise<AttendanceRecord[]> {
  await wait();
  return attendanceRecords
    .filter((record) => record.date === date)
    .map((record) => ({ ...record }));
}

export async function getEmployeeEmploymentHistory(employeeId: string): Promise<EmploymentRecord[]> {
  await wait();
  return employmentRecords
    .filter((record) => record.employeeId === employeeId)
    .sort((a, b) => b.effectiveDate.localeCompare(a.effectiveDate))
    .map((record) => ({ ...record }));
}

export async function createEmployee(input: EmployeeInput): Promise<Employee> {
  await wait();
  assertUniqueEmployeeFields(input);
  const employee: Employee = {
    ...input,
    id: `employee-${String(nextEmployeeNumber++).padStart(3, "0")}`,
  };
  employees.push(employee);
  employmentRecords.push({
    id: `record-joining-${employee.id}`,
    employeeId: employee.id,
    type: EMPLOYMENT_RECORD_TYPES[0],
    effectiveDate: employee.dateOfJoining,
    fromValue: "Candidate",
    toValue: employee.designation,
    remarks: "Employee record created.",
    documentUrl: null,
  });
  return { ...employee };
}

export async function updateEmployee(id: string, input: EmployeeInput): Promise<Employee> {
  await wait();
  assertUniqueEmployeeFields(input, id);
  const index = employees.findIndex((employee) => employee.id === id);
  if (index < 0) throw new Error("Employee not found.");
  employees[index] = { ...input, id };
  return { ...employees[index] };
}

export async function deleteEmployee(id: string): Promise<void> {
  await wait();
  const index = employees.findIndex((employee) => employee.id === id);
  if (index < 0) throw new Error("Employee not found.");
  employees.splice(index, 1);
  employees.forEach((employee, employeeIndex) => {
    if (employee.managerId === id) employees[employeeIndex] = { ...employee, managerId: null };
  });
  departmentSeed.forEach((department, departmentIndex) => {
    if (department.headEmployeeId === id) departmentSeed[departmentIndex] = { ...department, headEmployeeId: null };
  });
  attendanceRecords = attendanceRecords.filter((record) => record.employeeId !== id);
  employmentRecords = employmentRecords.filter((record) => record.employeeId !== id);
}
