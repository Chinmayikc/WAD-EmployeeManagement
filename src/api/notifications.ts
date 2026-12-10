import { apiClient } from "./client";

export type NotificationIcon = "user-plus" | "users" | "file-clock";
export interface AppNotification {
  id: string;
  message: string;
  relativeTime: string;
  icon: NotificationIcon;
  isRead: boolean;
}

export async function getNotifications() { return (await apiClient.get<AppNotification[]>("/notifications")).data; }
export async function markNotificationAsRead(id: string) { return (await apiClient.patch<AppNotification>(`/notifications/${id}`)).data; }
export async function markAllNotificationsAsRead() { return (await apiClient.patch<AppNotification[]>("/notifications/read-all")).data; }
export async function resetNotifications() { return (await apiClient.post<AppNotification[]>("/notifications/reset")).data; }
