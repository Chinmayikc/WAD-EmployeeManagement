import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL;
const secretKey = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
const client = createClient(url, secretKey, { auth: { autoRefreshToken: false, persistSession: false } });

const tableNames = {
  users: "employee_users",
  departments: "employee_departments",
  employees: "employees",
  attendance: "attendance_records",
  employmentHistory: "employment_records",
  notifications: "employee_notifications",
};

function withError(result, label) {
  if (result.error) throw new Error(`Supabase ${label} failed: ${result.error.message}`);
  return result.data ?? [];
}

function userRow(user) { return { id: user.id, name: user.name, email: user.email, role: user.role, password_hash: user.passwordHash }; }
function departmentRow(department, includeHead = true) { return { id: department.id, name: department.name, code: department.code, description: department.description, head_employee_id: includeHead ? department.headEmployeeId : null, created_at: department.createdAt }; }
function employeeRow(employee) { return { id: employee.id, employee_code: employee.employeeCode, first_name: employee.firstName, last_name: employee.lastName, email: employee.email, phone: employee.phone, avatar_url: employee.avatarUrl, date_of_birth: employee.dateOfBirth, gender: employee.gender, address: employee.address, department_id: employee.departmentId, designation: employee.designation, date_of_joining: employee.dateOfJoining, employment_type: employee.employmentType, status: employee.status, salary: employee.salary, manager_id: employee.managerId }; }
function attendanceRow(record) { return { id: record.id, employee_id: record.employeeId, date: record.date, check_in: record.checkIn, check_out: record.checkOut, status: record.status, work_hours: record.workHours }; }
function historyRow(record) { return { id: record.id, employee_id: record.employeeId, type: record.type, effective_date: record.effectiveDate, from_value: record.fromValue, to_value: record.toValue, remarks: record.remarks, document_url: record.documentUrl }; }
function notificationRow(notification) { return { id: notification.id, message: notification.message, relative_time: notification.relativeTime, icon: notification.icon, is_read: notification.isRead }; }

function userFromRow(row) { return { id: row.id, name: row.name, email: row.email, role: row.role, passwordHash: row.password_hash }; }
function departmentFromRow(row) { return { id: row.id, name: row.name, code: row.code, description: row.description, headEmployeeId: row.head_employee_id, createdAt: row.created_at }; }
function employeeFromRow(row) { return { id: row.id, employeeCode: row.employee_code, firstName: row.first_name, lastName: row.last_name, email: row.email, phone: row.phone, avatarUrl: row.avatar_url, dateOfBirth: row.date_of_birth, gender: row.gender, address: row.address, departmentId: row.department_id, designation: row.designation, dateOfJoining: row.date_of_joining, employmentType: row.employment_type, status: row.status, salary: Number(row.salary), managerId: row.manager_id }; }
function attendanceFromRow(row) { return { id: row.id, employeeId: row.employee_id, date: row.date, checkIn: row.check_in?.slice(0, 5) ?? null, checkOut: row.check_out?.slice(0, 5) ?? null, status: row.status, workHours: Number(row.work_hours) }; }
function historyFromRow(row) { return { id: row.id, employeeId: row.employee_id, type: row.type, effectiveDate: row.effective_date, fromValue: row.from_value, toValue: row.to_value, remarks: row.remarks, documentUrl: row.document_url }; }
function notificationFromRow(row) { return { id: row.id, message: row.message, relativeTime: row.relative_time, icon: row.icon, isRead: row.is_read }; }

async function readTable(table) {
  return withError(await client.from(table).select("*"), `read ${table}`);
}

async function syncTable(table, rows, conflict = "id") {
  const existing = withError(await client.from(table).select("id"), `read ${table} ids`);
  const currentIds = new Set(rows.map((row) => row.id));
  const staleIds = existing.filter((row) => !currentIds.has(row.id)).map((row) => row.id);
  if (staleIds.length) withError(await client.from(table).delete().in("id", staleIds), `delete stale ${table}`);
  if (rows.length) withError(await client.from(table).upsert(rows, { onConflict: conflict }), `write ${table}`);
}

export async function loadSupabaseStore(seedStore) {
  const [users, departments, employees, attendance, employmentHistory, notifications] = await Promise.all(
    Object.values(tableNames).map(readTable),
  );
  const isEmpty = [users, departments, employees, attendance, employmentHistory, notifications].every((rows) => rows.length === 0);
  if (isEmpty) {
    const initial = seedStore();
    await persistSupabaseStore(initial);
    return initial;
  }
  return {
    version: 1,
    users: users.map(userFromRow),
    departments: departments.map(departmentFromRow),
    employees: employees.map(employeeFromRow),
    attendance: attendance.map(attendanceFromRow),
    employmentHistory: employmentHistory.map(historyFromRow),
    notifications: notifications.map(notificationFromRow),
  };
}

export async function persistSupabaseStore(store) {
  await syncTable(tableNames.users, store.users.map(userRow));
  await syncTable(tableNames.departments, store.departments.map((department) => departmentRow(department, false)));
  await syncTable(tableNames.employees, store.employees.map(employeeRow));
  await syncTable(tableNames.attendance, store.attendance.map(attendanceRow));
  await syncTable(tableNames.employmentHistory, store.employmentHistory.map(historyRow));
  await syncTable(tableNames.notifications, store.notifications.map(notificationRow));
  if (store.departments.length) withError(await client.from(tableNames.departments).upsert(store.departments.map((department) => departmentRow(department)), { onConflict: "id" }), "write department heads");
}
