create table if not exists public.employee_users (
  id text primary key,
  name text not null,
  email text not null unique,
  role text not null check (role in ('Admin', 'HR', 'Employee')),
  password_hash text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.employee_departments (
  id text primary key,
  name text not null,
  code text not null unique,
  description text not null default '',
  head_employee_id text,
  created_at date not null default current_date
);

create table if not exists public.employees (
  id text primary key,
  employee_code text not null unique,
  first_name text not null,
  last_name text not null,
  email text not null unique,
  phone text not null,
  avatar_url text not null default '',
  date_of_birth date not null,
  gender text not null,
  address text not null,
  department_id text not null references public.employee_departments(id) on update cascade,
  designation text not null,
  date_of_joining date not null,
  employment_type text not null check (employment_type in ('Full-time', 'Part-time', 'Contract', 'Intern')),
  status text not null check (status in ('Active', 'On Leave', 'Resigned', 'Terminated')),
  salary numeric(12,2) not null check (salary > 0),
  manager_id text references public.employees(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.employee_departments
  add constraint employee_departments_head_employee_id_fkey
  foreign key (head_employee_id) references public.employees(id) on delete set null
  not valid;

create table if not exists public.attendance_records (
  id text primary key,
  employee_id text not null references public.employees(id) on delete cascade,
  date date not null,
  check_in time,
  check_out time,
  status text not null check (status in ('Present', 'Absent', 'Late', 'Half-day', 'On Leave')),
  work_hours numeric(5,2) not null default 0 check (work_hours >= 0),
  unique (employee_id, date)
);

create table if not exists public.employment_records (
  id text primary key,
  employee_id text not null references public.employees(id) on delete cascade,
  type text not null check (type in ('Joining', 'Promotion', 'Transfer', 'Salary Revision', 'Resignation', 'Termination')),
  effective_date date not null,
  from_value text not null default '',
  to_value text not null,
  remarks text not null default '',
  document_url text
);

create table if not exists public.employee_notifications (
  id text primary key,
  message text not null,
  relative_time text not null,
  icon text not null,
  is_read boolean not null default false
);

create index if not exists attendance_records_employee_date_idx
  on public.attendance_records (employee_id, date desc);
create index if not exists employment_records_employee_date_idx
  on public.employment_records (employee_id, effective_date desc);

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'employee_users',
    'employee_departments',
    'employees',
    'attendance_records',
    'employment_records',
    'employee_notifications'
  ] loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format('revoke all on table public.%I from anon, authenticated', table_name);
    execute format('grant all on table public.%I to service_role', table_name);
  end loop;
end $$;
