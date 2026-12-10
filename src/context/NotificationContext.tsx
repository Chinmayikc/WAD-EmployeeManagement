import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { MOCK_NOTIFICATIONS, type AppNotification } from "../api/mock/notifications";

interface NotificationContextValue {
  notifications: AppNotification[];
  unreadCount: number;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  resetNotifications: () => void;
}

const NotificationContext = createContext<NotificationContextValue | null>(null);

function getMockNotifications() {
  return MOCK_NOTIFICATIONS.map((notification) => ({ ...notification }));
}

export function NotificationProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState<AppNotification[]>(getMockNotifications);
  const unreadCount = notifications.filter((notification) => !notification.isRead).length;

  function markAsRead(id: string) {
    setNotifications((current) =>
      current.map((notification) =>
        notification.id === id ? { ...notification, isRead: true } : notification,
      ),
    );
  }

  function markAllAsRead() {
    setNotifications((current) =>
      current.map((notification) => ({ ...notification, isRead: true })),
    );
  }

  function resetNotifications() {
    setNotifications(getMockNotifications());
  }

  const value = useMemo(
    () => ({ notifications, unreadCount, markAsRead, markAllAsRead, resetNotifications }),
    [notifications, unreadCount],
  );

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error("useNotifications must be used within a NotificationProvider.");
  }
  return context;
}
