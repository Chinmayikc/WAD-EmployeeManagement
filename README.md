# Employee Management System

This project is a React/Vite employee-management UI backed by a small Node.js HTTP API. The API persists its data in `server/data.json` (ignored by Git) and creates a seeded organization on first start.

## Run locally

Install dependencies once:

```bash
npm install
```

Start the API in one terminal:

```bash
npm run dev:backend
```

Start Vite in another terminal:

```bash
npm run dev
```

The Vite dev server proxies `/api` to `http://localhost:4000`. The seeded account is `admin@orbitpeople.com` / `demo123`.

## Backend resources

- `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout`
- Employee profile CRUD: `/api/employees` and `/api/employees/:id`
- Department CRUD: `/api/departments` and `/api/departments/:id`
- Attendance reads and writes: `/api/attendance`, `/api/attendance/:id`, and `/api/employees/:id/attendance`
- Employment history reads and writes: `/api/employees/:id/employment-history` (also accepted as `/api/employees/:id/employment-records`) and `/api/employment-records/:id`
- Notifications: `/api/notifications`, `/api/notifications/:id`, `/api/notifications/read-all`
- Health check: `GET /api/health`

All resources except login and health require the bearer token returned by login. Employee deletion removes related attendance/history records and clears manager/department-head references. Employee updates automatically record department transfers and salary revisions.

Set `PORT`, `CORS_ORIGIN`, or `EMPLOYEE_DATA_FILE` to configure the API for another environment.
