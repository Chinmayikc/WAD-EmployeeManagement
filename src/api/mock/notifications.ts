export type NotificationIcon = "user-plus" | "users" | "file-clock";

export interface AppNotification {
  id: string;
  message: string;
  relativeTime: string;
  icon: NotificationIcon;
  isRead: boolean;
}

export const MOCK_NOTIFICATIONS: readonly AppNotification[] = [
  {
    id: "employee-joined",
    message: "Priya Sharma joined Engineering",
    relativeTime: "12 min ago",
    icon: "user-plus",
    isRead: false,
  },
  {
    id: "employees-late",
    message: "3 employees marked late today",
    relativeTime: "45 min ago",
    icon: "users",
    isRead: false,
  },
  {
    id: "contract-ending",
    message: "Rahul's contract ends in 7 days",
    relativeTime: "2 hr ago",
    icon: "file-clock",
    isRead: false,
  },
];
