import "dotenv/config";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { randomBytes, scryptSync } from "node:crypto";

const DATA_FILE = process.env.EMPLOYEE_DATA_FILE ?? join(process.cwd(), "server", "data.json");
const hasSupabaseConfig = Boolean(process.env.SUPABASE_URL && (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY));
const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);

const departments = [
  ["Engineering", "ENG", "Product engineering and quality"],
  ["People & Culture", "PPL", "People operations and talent"],
  ["Finance", "FIN", "Finance, planning, and accounting"],
  ["Design", "DSN", "Product design and research"],
  ["Operations", "OPS", "Business and workplace operations"],
  ["Marketing", "MKT", "Brand, content, and growth"],
];

const firstNames = ["Alex", "Priya", "Jordan", "Maya", "Noah", "Sofia", "Ethan", "Aisha", "Liam", "Amara", "Mateo", "Nina", "Owen", "Leila", "Arjun", "Grace", "Theo", "Zara", "Caleb", "Ivy"];
const lastNames = ["Morgan", "Sharma", "Reed", "Patel", "Brooks", "Kim", "Bennett", "Khan", "Carter", "Lopez", "Chen", "Foster", "Singh", "Parker", "Wright", "Rivera", "Scott", "Turner", "Adams", "Murphy", "Price", "Desai", "Hayes", "Baker", "Coleman", "Ward", "Flores", "Ross", "Jenkins", "Powell", "Long", "Perry", "Bailey", "Hughes", "Butler", "Barnes", "Fisher", "Simmons", "Graham", "Diaz"];
const addresses = ["Brooklyn, New York", "Queens, New York", "Austin, Texas", "Seattle, Washington", "Portland, Oregon", "Toronto, Ontario", "Chicago, Illinois", "Denver, Colorado"];
const designations = ["Software Engineer", "People Partner", "Financial Analyst", "Product Designer", "Program Manager", "Marketing Specialist"];
const employmentTypes = ["Full-time", "Full-time", "Full-time", "Part-time", "Contract", "Intern"];
const employeeStatuses = ["Active", "On Leave", "Resigned", "Terminated"];
const genders = ["Female", "Male", "Non-binary", "Prefer not to say"];
const attendanceStatuses = ["Present", "Present", "Present", "Late", "Half-day", "Absent"];

function dateOnly(date) {
  return date.toISOString().slice(0, 10);
}

function daysAgo(amount) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() - amount);
  return date;
}

function makePasswordHash(password, salt = randomBytes(16).toString("hex")) {
  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}

export function verifyPassword(password, storedHash) {
  const [salt, expected] = storedHash.split(":");
  if (!salt || !expected) return false;
  return scryptSync(password, salt, 64).toString("hex") === expected;
}

function seedStore() {
  const departmentRows = departments.map(([name, code, description], index) => ({
    id: `department-${code.toLowerCase()}`,
    name,
    code,
    description,
    headEmployeeId: `employee-${String(index + 1).padStart(3, "0")}`,
    createdAt: "2019-04-15",
  }));

  const employees = Array.from({ length: 40 }, (_, index) => {
    const departmentIndex = index % departmentRows.length;
    const firstName = firstNames[index % firstNames.length];
    const lastName = lastNames[(index * 7) % lastNames.length];
    const id = `employee-${String(index + 1).padStart(3, "0")}`;
    const status = index === 10 || index === 23 ? "Resigned" : index === 31 ? "Terminated" : [7, 18, 28].includes(index) ? "On Leave" : "Active";
    const year = 2017 + (index % 9);
    const month = (index * 2) % 12;
    const joiningDate = new Date(year, month, 1);
    return {
      id,
      employeeCode: `EMP-${1001 + index}`,
      firstName,
      lastName,
      email: `${firstName}.${lastName}@orbitpeople.com`.toLowerCase(),
      phone: `+1 (555) ${100 + ((index * 37) % 900)}-${1000 + index}`,
      avatarUrl: "",
      dateOfBirth: dateOnly(new Date(1985 + (index % 15), (index * 5) % 12, 4 + ((index * 3) % 24))),
      gender: genders[index % genders.length],
      address: addresses[index % addresses.length],
      departmentId: departmentRows[departmentIndex].id,
      designation: designations[departmentIndex],
      dateOfJoining: dateOnly(joiningDate),
      employmentType: employmentTypes[departmentIndex],
      status,
      salary: 48000 + (index % 8) * 7500 + departmentIndex * 1800,
      managerId: index < departmentRows.length ? null : `employee-${String(departmentIndex + 1).padStart(3, "0")}`,
    };
  });

  const attendance = [];
  for (const [employeeIndex, employee] of employees.filter((item) => item.status === "Active" || item.status === "On Leave").entries()) {
    for (let dayIndex = 0; dayIndex < 30; dayIndex += 1) {
      const date = daysAgo(dayIndex);
      if (date.getDay() === 0 || date.getDay() === 6) continue;
      const status = employee.status === "On Leave" && (dayIndex + employeeIndex) % 3 !== 0 ? "On Leave" : attendanceStatuses[(dayIndex + employeeIndex) % attendanceStatuses.length];
      const hasWorkTime = ["Present", "Late", "Half-day"].includes(status);
      attendance.push({
        id: `attendance-${employee.id}-${dateOnly(date)}`,
        employeeId: employee.id,
        date: dateOnly(date),
        checkIn: status === "Late" ? "09:24" : hasWorkTime ? "09:00" : null,
        checkOut: hasWorkTime ? status === "Half-day" ? "13:00" : "17:30" : null,
        status,
        workHours: status === "Half-day" ? 4 : hasWorkTime ? 8 : 0,
      });
    }
  }

  const employmentHistory = employees.map((employee, index) => [{
    id: `record-joining-${employee.id}`,
    employeeId: employee.id,
    type: "Joining",
    effectiveDate: employee.dateOfJoining,
    fromValue: "Candidate",
    toValue: employee.designation,
    remarks: `Joined ${departmentRows[index % departmentRows.length].name}.`,
    documentUrl: null,
  }, ...(index % 4 === 0 && Number(employee.dateOfJoining.slice(0, 4)) <= 2023 ? [{
    id: `record-promotion-${employee.id}`,
    employeeId: employee.id,
    type: "Promotion",
    effectiveDate: `${Number(employee.dateOfJoining.slice(0, 4)) + 2}${employee.dateOfJoining.slice(4)}`,
    fromValue: "Associate",
    toValue: employee.designation,
    remarks: "Promoted in recognition of strong performance.",
    documentUrl: null,
  }] : []), ...(["Resigned", "Terminated"].includes(employee.status) ? [{
    id: `record-exit-${employee.id}`,
    employeeId: employee.id,
    type: employee.status === "Resigned" ? "Resignation" : "Termination",
    effectiveDate: dateOnly(daysAgo(60 + index)),
    fromValue: employee.designation,
    toValue: employee.status,
    remarks: employee.status === "Resigned" ? "Resignation recorded." : "Employment ended.",
    documentUrl: null,
  }] : [])]).flat();

  return {
    version: 1,
    users: [{ id: "user-admin", name: "Alex Morgan", email: "admin@orbitpeople.com", role: "Admin", passwordHash: makePasswordHash("demo123") }],
    employees,
    departments: departmentRows,
    attendance,
    employmentHistory,
    notifications: [
      { id: "employee-joined", message: "Priya Sharma joined Engineering", relativeTime: "12 min ago", icon: "user-plus", isRead: false },
      { id: "employees-late", message: "3 employees marked late today", relativeTime: "45 min ago", icon: "users", isRead: false },
      { id: "contract-ending", message: "Rahul's contract ends in 7 days", relativeTime: "2 hr ago", icon: "file-clock", isRead: false },
    ],
  };
}

function ensureDataDirectory() {
  mkdirSync(dirname(DATA_FILE), { recursive: true });
}

export async function loadStore() {
  if (hasSupabaseConfig) {
    const { loadSupabaseStore } = await import("./supabaseStore.mjs");
    return loadSupabaseStore(seedStore);
  }
  // Vercel functions have an ephemeral, read-only filesystem. Keep the demo
  // fallback available without attempting to create server/data.json there.
  if (isServerless) return seedStore();
  ensureDataDirectory();
  if (!existsSync(DATA_FILE)) {
    const initial = seedStore();
    await persistStore(initial);
    return initial;
  }
  return JSON.parse(readFileSync(DATA_FILE, "utf8"));
}

export async function persistStore(store) {
  if (hasSupabaseConfig) {
    const { persistSupabaseStore } = await import("./supabaseStore.mjs");
    return persistSupabaseStore(store);
  }
  if (isServerless) return;
  ensureDataDirectory();
  const temporaryFile = `${DATA_FILE}.tmp`;
  writeFileSync(temporaryFile, JSON.stringify(store, null, 2));
  renameSync(temporaryFile, DATA_FILE);
}

export function publicUser(user) {
  const { passwordHash: _passwordHash, ...safeUser } = user;
  return safeUser;
}

export function nextId(prefix, rows) {
  const max = rows.reduce((highest, row) => {
    const match = String(row.id).match(/(\d+)$/);
    return Math.max(highest, match ? Number(match[1]) : 0);
  }, 0);
  return `${prefix}-${String(max + 1).padStart(3, "0")}`;
}

export { DATA_FILE, employeeStatuses, attendanceStatuses, genders, employmentTypes, hasSupabaseConfig, seedStore };
