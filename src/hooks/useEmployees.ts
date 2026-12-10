import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createEmployee,
  deleteEmployee,
  getAttendanceForDate,
  getDepartments,
  getEmployee,
  getEmployeeAttendance,
  getEmployeeEmploymentHistory,
  getEmployees,
  saveEmployeeAttendance,
  updateEmployee,
  type EmployeeInput,
  type AttendanceInput,
} from "../api/employees";

const employeeKeys = {
  all: ["employees"] as const,
  detail: (id: string) => ["employees", id] as const,
  departments: ["departments"] as const,
  attendance: (id: string) => ["employee-attendance", id] as const,
  attendanceDate: (date: string) => ["attendance", date] as const,
  history: (id: string) => ["employee-history", id] as const,
};

export function useEmployees() {
  return useQuery({ queryKey: employeeKeys.all, queryFn: getEmployees });
}

export function useEmployee(id: string) {
  return useQuery({
    queryKey: employeeKeys.detail(id),
    queryFn: () => getEmployee(id),
    enabled: Boolean(id),
  });
}

export function useDepartments() {
  return useQuery({ queryKey: employeeKeys.departments, queryFn: getDepartments });
}

export function useEmployeeAttendance(id: string) {
  return useQuery({
    queryKey: employeeKeys.attendance(id),
    queryFn: () => getEmployeeAttendance(id),
    enabled: Boolean(id),
  });
}

export function useAttendanceForDate(date: string) {
  return useQuery({
    queryKey: employeeKeys.attendanceDate(date),
    queryFn: () => getAttendanceForDate(date),
  });
}

export function useSaveEmployeeAttendance() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: AttendanceInput }) => saveEmployeeAttendance(id, input),
    onSuccess: async (record) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: employeeKeys.attendance(record.employeeId) }),
        queryClient.invalidateQueries({ queryKey: ["attendance"] }),
      ]);
    },
  });
}

export function useEmployeeEmploymentHistory(id: string) {
  return useQuery({
    queryKey: employeeKeys.history(id),
    queryFn: () => getEmployeeEmploymentHistory(id),
    enabled: Boolean(id),
  });
}

export function useCreateEmployee() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: EmployeeInput) => createEmployee(input),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: employeeKeys.all }),
        queryClient.invalidateQueries({ queryKey: employeeKeys.departments }),
      ]);
    },
  });
}

export function useUpdateEmployee() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: EmployeeInput }) => updateEmployee(id, input),
    onSuccess: async (employee) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: employeeKeys.all }),
        queryClient.invalidateQueries({ queryKey: employeeKeys.detail(employee.id) }),
        queryClient.invalidateQueries({ queryKey: employeeKeys.departments }),
      ]);
    },
  });
}

export function useDeleteEmployee() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteEmployee(id),
    onSuccess: async (_result, id) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: employeeKeys.all }),
        queryClient.removeQueries({ queryKey: employeeKeys.detail(id), exact: true }),
        queryClient.removeQueries({ queryKey: employeeKeys.attendance(id), exact: true }),
        queryClient.removeQueries({ queryKey: employeeKeys.history(id), exact: true }),
        queryClient.invalidateQueries({ queryKey: ["attendance"] }),
        queryClient.invalidateQueries({ queryKey: employeeKeys.departments }),
      ]);
    },
  });
}
