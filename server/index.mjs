import { createServer } from "node:http";
import { createHmac, timingSafeEqual } from "node:crypto";
import { pathToFileURL } from "node:url";
import { attendanceStatuses, employeeStatuses, employmentTypes, genders, hasSupabaseConfig, loadStore, nextId, persistStore, publicUser, verifyPassword } from "./store.mjs";

const PORT = Number(process.env.PORT ?? 4000);
const sessions = new Map();
const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const sessionSecret = process.env.AUTH_SESSION_SECRET ?? (isServerless ? "" : "orbit-people-local-session-secret");
const sessionLifetimeMs = 8 * 60 * 60 * 1000;
if (!sessionSecret) throw new Error("AUTH_SESSION_SECRET must be configured for serverless deployments.");
let store = await loadStore();

const allowedMethods = ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"];
const jsonHeaders = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "Access-Control-Allow-Origin": process.env.CORS_ORIGIN ?? "http://localhost:5173", "Access-Control-Allow-Headers": "Content-Type, Authorization", "Access-Control-Allow-Methods": allowedMethods.join(", ") };

function send(response, status, body) {
  response.writeHead(status, jsonHeaders);
  response.end(body === undefined ? "" : JSON.stringify(body));
}

function fail(status, message, details) {
  return { error: { message, ...(details ? { details } : {}) } };
}

async function readJson(request) {
  let body = "";
  for await (const chunk of request) {
    body += chunk;
    if (body.length > 1_000_000) throw Object.assign(new Error("Request body is too large."), { status: 413 });
  }
  if (!body) return {};
  try { return JSON.parse(body); } catch { throw Object.assign(new Error("Request body must be valid JSON."), { status: 400 }); }
}

function bearer(request) {
  const value = request.headers.authorization ?? "";
  return value.startsWith("Bearer ") ? value.slice(7) : "";
}

function encodeSession(payload) {
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = createHmac("sha256", sessionSecret).update(encoded).digest("base64url");
  return `${encoded}.${signature}`;
}

function decodeSession(token) {
  const [encoded, signature] = token.split(".");
  if (!encoded || !signature) return null;
  const expected = createHmac("sha256", sessionSecret).update(encoded).digest("base64url");
  const actualBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (actualBuffer.length !== expectedBuffer.length || !timingSafeEqual(actualBuffer, expectedBuffer)) return null;
  try {
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    return payload.expiresAt > Date.now() && typeof payload.userId === "string" ? payload : null;
  } catch {
    return null;
  }
}

function authenticate(request) {
  const token = bearer(request);
  const userId = sessions.get(token) ?? decodeSession(token)?.userId;
  return userId ? store.users.find((user) => user.id === userId) : null;
}

function requireUser(request, response) {
  const user = authenticate(request);
  if (!user) { send(response, 401, fail(401, "Authentication is required.")); return null; }
  return user;
}

async function commit() { await persistStore(store); }
function employee(id) { return store.employees.find((item) => item.id === id); }
function department(id) { return store.departments.find((item) => item.id === id); }
function ensureString(value, field, errors, { min = 1 } = {}) {
  if (typeof value !== "string" || value.trim().length < min) errors[field] = `${field} is required.`;
}
function validateEmployee(input, currentId) {
  const errors = {};
  ["firstName", "lastName", "employeeCode", "designation", "email", "phone", "address", "dateOfBirth", "dateOfJoining"].forEach((field) => ensureString(input[field], field, errors));
  if (!genders.includes(input.gender)) errors.gender = "Gender is invalid.";
  if (!employmentTypes.includes(input.employmentType)) errors.employmentType = "Employment type is invalid.";
  if (!employeeStatuses.includes(input.status)) errors.status = "Employee status is invalid.";
  if (!Number.isFinite(input.salary) || input.salary <= 0) errors.salary = "Salary must be greater than zero.";
  if (!department(input.departmentId)) errors.departmentId = "Department does not exist.";
  if (input.managerId && (!employee(input.managerId) || input.managerId === currentId)) errors.managerId = "Manager is invalid.";
  if (typeof input.email === "string" && !/^\S+@\S+\.\S+$/.test(input.email)) errors.email = "Email address is invalid.";
  if (store.employees.some((item) => item.id !== currentId && item.employeeCode.toLowerCase() === String(input.employeeCode).toLowerCase())) errors.employeeCode = "That employee ID is already in use.";
  if (store.employees.some((item) => item.id !== currentId && item.email.toLowerCase() === String(input.email).toLowerCase())) errors.email = "That email address is already in use.";
  return errors;
}
function normalizeEmployee(input, id) {
  return { id, employeeCode: input.employeeCode.trim(), firstName: input.firstName.trim(), lastName: input.lastName.trim(), email: input.email.trim().toLowerCase(), phone: input.phone.trim(), avatarUrl: input.avatarUrl ?? "", dateOfBirth: input.dateOfBirth, gender: input.gender, address: input.address.trim(), departmentId: input.departmentId, designation: input.designation.trim(), dateOfJoining: input.dateOfJoining, employmentType: input.employmentType, status: input.status, salary: Number(input.salary), managerId: input.managerId || null };
}
function departmentView(item) { return { ...item, employeeCount: store.employees.filter((employeeItem) => employeeItem.departmentId === item.id).length }; }
function employeeHistory(id) { return store.employmentHistory.filter((record) => record.employeeId === id).sort((a, b) => b.effectiveDate.localeCompare(a.effectiveDate)); }

async function route(request, response) {
  const url = new URL(request.url, `http://${request.headers.host ?? "localhost"}`);
  const rewrittenPath = url.searchParams.get("__path");
  const path = (rewrittenPath ? `/api/${rewrittenPath.replace(/^\/+/, "")}` : url.pathname).replace(/\/$/, "") || "/";
  if (request.method === "OPTIONS") return send(response, 204);
  if (path === "/api/health" && request.method === "GET") return send(response, 200, { status: "ok", service: "employee-management-api" });

  if (path === "/api/auth/login" && request.method === "POST") {
    const body = await readJson(request);
    const user = store.users.find((item) => item.email.toLowerCase() === String(body.email ?? "").trim().toLowerCase());
    if (!user || !verifyPassword(String(body.password ?? ""), user.passwordHash)) return send(response, 401, fail(401, "The email or password is incorrect."));
    const token = encodeSession({ userId: user.id, issuedAt: Date.now(), expiresAt: Date.now() + sessionLifetimeMs });
    sessions.set(token, user.id);
    return send(response, 200, { user: publicUser(user), token });
  }

  const user = requireUser(request, response);
  if (!user) return;
  if (path === "/api/auth/me" && request.method === "GET") return send(response, 200, { user: publicUser(user) });
  if (path === "/api/auth/logout" && request.method === "POST") { sessions.delete(bearer(request)); return send(response, 204); }

  const employeeMatch = path.match(/^\/api\/employees\/([^/]+)$/);
  const attendanceMatch = path.match(/^\/api\/employees\/([^/]+)\/attendance$/);
  const historyMatch = path.match(/^\/api\/employees\/([^/]+)\/employment-(?:history|records)$/);
  const recordMatch = path.match(/^\/api\/employment-records\/([^/]+)$/);
  const attendanceIdMatch = path.match(/^\/api\/attendance\/([^/]+)$/);

  if (path === "/api/employees" && request.method === "GET") return send(response, 200, store.employees.map((item) => ({ ...item })));
  if (path === "/api/employees" && request.method === "POST") {
    const body = await readJson(request); const errors = validateEmployee(body);
    if (Object.keys(errors).length) return send(response, 422, fail(422, "Employee validation failed.", errors));
    const created = normalizeEmployee(body, nextId("employee", store.employees)); store.employees.push(created);
    store.employmentHistory.push({ id: `record-joining-${created.id}`, employeeId: created.id, type: "Joining", effectiveDate: created.dateOfJoining, fromValue: "Candidate", toValue: created.designation, remarks: "Employee record created.", documentUrl: null });
    await commit(); return send(response, 201, created);
  }
  if (employeeMatch && request.method === "GET") { const item = employee(employeeMatch[1]); return item ? send(response, 200, item) : send(response, 404, fail(404, "Employee not found.")); }
  if (employeeMatch && request.method === "PUT") {
    const current = employee(employeeMatch[1]); if (!current) return send(response, 404, fail(404, "Employee not found."));
    const body = await readJson(request); const errors = validateEmployee(body, current.id);
    if (Object.keys(errors).length) return send(response, 422, fail(422, "Employee validation failed.", errors));
    const updated = normalizeEmployee(body, current.id); store.employees[store.employees.indexOf(current)] = updated;
    if (current.departmentId !== updated.departmentId) store.employmentHistory.push({ id: `record-transfer-${updated.id}-${Date.now()}`, employeeId: updated.id, type: "Transfer", effectiveDate: new Date().toISOString().slice(0, 10), fromValue: current.departmentId, toValue: updated.departmentId, remarks: "Department updated from employee profile.", documentUrl: null });
    if (current.salary !== updated.salary) store.employmentHistory.push({ id: `record-salary-${updated.id}-${Date.now()}`, employeeId: updated.id, type: "Salary Revision", effectiveDate: new Date().toISOString().slice(0, 10), fromValue: String(current.salary), toValue: String(updated.salary), remarks: "Salary updated from employee profile.", documentUrl: null });
    await commit(); return send(response, 200, updated);
  }
  if (employeeMatch && request.method === "DELETE") {
    const current = employee(employeeMatch[1]); if (!current) return send(response, 404, fail(404, "Employee not found."));
    store.employees = store.employees.filter((item) => item.id !== current.id).map((item) => item.managerId === current.id ? { ...item, managerId: null } : item);
    store.departments = store.departments.map((item) => item.headEmployeeId === current.id ? { ...item, headEmployeeId: null } : item);
    store.attendance = store.attendance.filter((item) => item.employeeId !== current.id); store.employmentHistory = store.employmentHistory.filter((item) => item.employeeId !== current.id); await commit(); return send(response, 204);
  }

  if (path === "/api/departments" && request.method === "GET") return send(response, 200, store.departments.map(departmentView));
  if (path === "/api/departments" && request.method === "POST") {
    const body = await readJson(request); const errors = {}; ensureString(body.name, "name", errors); ensureString(body.code, "code", errors, { min: 2 });
    if (store.departments.some((item) => item.code.toLowerCase() === String(body.code ?? "").toLowerCase())) errors.code = "That department code is already in use.";
    if (Object.keys(errors).length) return send(response, 422, fail(422, "Department validation failed.", errors));
    const created = { id: `department-${String(body.code).trim().toLowerCase()}`, name: body.name.trim(), code: body.code.trim().toUpperCase(), description: String(body.description ?? "").trim(), headEmployeeId: body.headEmployeeId || null, createdAt: new Date().toISOString().slice(0, 10) }; store.departments.push(created); await commit(); return send(response, 201, departmentView(created));
  }
  const departmentMatch = path.match(/^\/api\/departments\/([^/]+)$/);
  if (departmentMatch && request.method === "PUT") {
    const current = department(departmentMatch[1]); if (!current) return send(response, 404, fail(404, "Department not found.")); const body = await readJson(request); const errors = {}; ensureString(body.name, "name", errors); ensureString(body.code, "code", errors, { min: 2 }); if (store.departments.some((item) => item.id !== current.id && item.code.toLowerCase() === String(body.code ?? "").toLowerCase())) errors.code = "That department code is already in use."; if (body.headEmployeeId && !employee(body.headEmployeeId)) errors.headEmployeeId = "Department head is invalid."; if (Object.keys(errors).length) return send(response, 422, fail(422, "Department validation failed.", errors)); const updated = { ...current, name: body.name.trim(), code: body.code.trim().toUpperCase(), description: String(body.description ?? "").trim(), headEmployeeId: body.headEmployeeId || null }; store.departments[store.departments.indexOf(current)] = updated; await commit(); return send(response, 200, departmentView(updated));
  }
  if (departmentMatch && request.method === "DELETE") { const current = department(departmentMatch[1]); if (!current) return send(response, 404, fail(404, "Department not found.")); if (store.employees.some((item) => item.departmentId === current.id)) return send(response, 409, fail(409, "Move employees to another department before deleting this one.")); store.departments = store.departments.filter((item) => item.id !== current.id); await commit(); return send(response, 204); }

  if (path === "/api/attendance" && request.method === "GET") { const date = url.searchParams.get("date"); return send(response, 200, store.attendance.filter((item) => !date || item.date === date)); }
  if (attendanceMatch && request.method === "GET") { if (!employee(attendanceMatch[1])) return send(response, 404, fail(404, "Employee not found.")); return send(response, 200, store.attendance.filter((item) => item.employeeId === attendanceMatch[1]).sort((a, b) => b.date.localeCompare(a.date))); }
  if (attendanceMatch && request.method === "POST") { if (!employee(attendanceMatch[1])) return send(response, 404, fail(404, "Employee not found.")); const body = await readJson(request); if (!/^\d{4}-\d{2}-\d{2}$/.test(body.date) || !attendanceStatuses.includes(body.status)) return send(response, 422, fail(422, "Date and attendance status are required.")); const existing = store.attendance.find((item) => item.employeeId === attendanceMatch[1] && item.date === body.date); const record = { id: existing?.id ?? `attendance-${attendanceMatch[1]}-${body.date}`, employeeId: attendanceMatch[1], date: body.date, checkIn: body.checkIn || null, checkOut: body.checkOut || null, status: body.status, workHours: Number(body.workHours ?? 0) }; if (existing) store.attendance[store.attendance.indexOf(existing)] = record; else store.attendance.push(record); await commit(); return send(response, existing ? 200 : 201, record); }
  if (attendanceIdMatch && request.method === "PUT") { const current = store.attendance.find((item) => item.id === attendanceIdMatch[1]); if (!current) return send(response, 404, fail(404, "Attendance record not found.")); const body = await readJson(request); if (!attendanceStatuses.includes(body.status)) return send(response, 422, fail(422, "Attendance status is invalid.")); const updated = { ...current, ...body, id: current.id, employeeId: current.employeeId }; store.attendance[store.attendance.indexOf(current)] = updated; await commit(); return send(response, 200, updated); }
  if (attendanceIdMatch && request.method === "DELETE") { const before = store.attendance.length; store.attendance = store.attendance.filter((item) => item.id !== attendanceIdMatch[1]); if (before === store.attendance.length) return send(response, 404, fail(404, "Attendance record not found.")); await commit(); return send(response, 204); }

  if (historyMatch && request.method === "GET") { if (!employee(historyMatch[1])) return send(response, 404, fail(404, "Employee not found.")); return send(response, 200, employeeHistory(historyMatch[1])); }
  if (historyMatch && request.method === "POST") { if (!employee(historyMatch[1])) return send(response, 404, fail(404, "Employee not found.")); const body = await readJson(request); const required = ["type", "effectiveDate", "toValue"]; if (required.some((field) => !body[field])) return send(response, 422, fail(422, "Record type, effective date, and new value are required.")); const record = { id: `record-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, employeeId: historyMatch[1], type: body.type, effectiveDate: body.effectiveDate, fromValue: body.fromValue ?? "", toValue: body.toValue, remarks: body.remarks ?? "", documentUrl: body.documentUrl ?? null }; store.employmentHistory.push(record); await commit(); return send(response, 201, record); }
  if (recordMatch && request.method === "PUT") { const current = store.employmentHistory.find((item) => item.id === recordMatch[1]); if (!current) return send(response, 404, fail(404, "Employment record not found.")); const body = await readJson(request); const updated = { ...current, ...body, id: current.id, employeeId: current.employeeId }; store.employmentHistory[store.employmentHistory.indexOf(current)] = updated; await commit(); return send(response, 200, updated); }
  if (recordMatch && request.method === "DELETE") { const before = store.employmentHistory.length; store.employmentHistory = store.employmentHistory.filter((item) => item.id !== recordMatch[1]); if (before === store.employmentHistory.length) return send(response, 404, fail(404, "Employment record not found.")); await commit(); return send(response, 204); }
  if (path === "/api/employment-records" && request.method === "GET") return send(response, 200, [...store.employmentHistory].sort((a, b) => b.effectiveDate.localeCompare(a.effectiveDate)));

  if (path === "/api/notifications" && request.method === "GET") return send(response, 200, store.notifications);
  if (path === "/api/notifications/reset" && request.method === "POST") { store.notifications = store.notifications.map((item) => ({ ...item, isRead: false })); await commit(); return send(response, 200, store.notifications); }
  const notificationMatch = path.match(/^\/api\/notifications\/([^/]+)$/);
  if (notificationMatch && request.method === "PATCH") { const item = store.notifications.find((notification) => notification.id === notificationMatch[1]); if (!item) return send(response, 404, fail(404, "Notification not found.")); item.isRead = true; await commit(); return send(response, 200, item); }
  if (path === "/api/notifications/read-all" && request.method === "PATCH") { store.notifications = store.notifications.map((item) => ({ ...item, isRead: true })); await commit(); return send(response, 200, store.notifications); }

  return send(response, 404, fail(404, "Route not found."));
}

export { route };

const server = createServer((request, response) => {
  route(request, response).catch((error) => { console.error(error); send(response, error.status ?? 500, fail(error.status ?? 500, error.status ? error.message : "Unexpected server error.")); });
});

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  server.listen(PORT, () => console.log(`Employee management API listening on http://localhost:${PORT} (${hasSupabaseConfig ? "Supabase persistence" : "local file persistence"})`));
}
