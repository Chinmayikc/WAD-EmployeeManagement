import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { getNotifications, markAllNotificationsAsRead, markNotificationAsRead, resetNotifications as resetNotificationsApi, type AppNotification } from "../api/notifications";
import { useAuth } from "./AuthContext";

interface NotificationContextValue {
  notifications: AppNotification[];
  unreadCount: number;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  resetNotifications: () => void;
}

const NotificationContext = createContext<NotificationContextValue | null>(null);

export function NotificationProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const unreadCount = notifications.filter((notification) => !notification.isRead).length;

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      return;
    }
    void getNotifications().then(setNotifications).catch(() => setNotifications([]));
  }, [user]);

  function markAsRead(id: string) {
    void markNotificationAsRead(id).catch(() => undefined);
    setNotifications((current) =>
      current.map((notification) =>
        notification.id === id ? { ...notification, isRead: true } : notification,
      ),
    );
  }

  function markAllAsRead() {
    void markAllNotificationsAsRead().catch(() => undefined);
    setNotifications((current) =>
      current.map((notification) => ({ ...notification, isRead: true })),
    );
  }

  function resetNotifications() {
    void resetNotificationsApi().then(setNotifications).catch(() => undefined);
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
