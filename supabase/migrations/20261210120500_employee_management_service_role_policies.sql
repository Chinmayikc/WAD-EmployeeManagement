create policy employee_users_service_role on public.employee_users
  for all to service_role using (true) with check (true);

create policy employee_departments_service_role on public.employee_departments
  for all to service_role using (true) with check (true);

create policy employees_service_role on public.employees
  for all to service_role using (true) with check (true);

create policy attendance_records_service_role on public.attendance_records
  for all to service_role using (true) with check (true);

create policy employment_records_service_role on public.employment_records
  for all to service_role using (true) with check (true);

create policy employee_notifications_service_role on public.employee_notifications
  for all to service_role using (true) with check (true);
