import { useEffect, useRef, useState } from "react";
import { Bell, BriefcaseBusiness, Building2, CalendarCheck2, CheckCheck, ChevronDown, ChevronLeft, Clock, FileClock, LayoutDashboard, LogOut, Menu, Monitor, Moon, Settings, Sun, UserPlus, UserRound, Users, X } from "lucide-react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import type { NotificationIcon } from "../api/mock/notifications";
import { useAuth } from "../context/AuthContext";
import { useNotifications } from "../context/NotificationContext";
import { useTheme, type ThemeMode } from "../context/ThemeContext";
import { APP_NAME, ROUTES } from "../utils/constants";

const navigation = [
  { label: "Dashboard", to: ROUTES.dashboard, icon: LayoutDashboard },
  { label: "Employees", to: ROUTES.employees, icon: Users },
  { label: "Departments", to: "/departments", icon: Building2 },
  { label: "Attendance", to: "/attendance", icon: CalendarCheck2 },
  { label: "Employment records", to: "/employment-records", icon: BriefcaseBusiness },
];

const themeOptions: { mode: ThemeMode; label: string; icon: typeof Sun }[] = [
  { mode: "light", label: "Light", icon: Sun },
  { mode: "dark", label: "Dark", icon: Moon },
  { mode: "system", label: "System", icon: Monitor },
];

const notificationIcons: Record<NotificationIcon, typeof UserPlus> = {
  "user-plus": UserPlus,
  users: Users,
  "file-clock": FileClock,
};

export function AppLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activePopover, setActivePopover] = useState<"notifications" | "theme" | "profile" | null>(null);
  const [profileView, setProfileView] = useState<"menu" | "profile" | "settings">("menu");
  const popoverControlsRef = useRef<HTMLDivElement>(null);
  const { user, logout } = useAuth();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const ThemeIcon = theme === "dark" ? Moon : theme === "light" ? Sun : Monitor;

  useEffect(() => {
    if (!activePopover) return;

    function dismissOnOutsideClick(event: PointerEvent) {
      if (event.target instanceof Node && !popoverControlsRef.current?.contains(event.target)) {
        setActivePopover(null);
      }
    }

    function dismissOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setActivePopover(null);
    }

    document.addEventListener("pointerdown", dismissOnOutsideClick);
    document.addEventListener("keydown", dismissOnEscape);
    return () => {
      document.removeEventListener("pointerdown", dismissOnOutsideClick);
      document.removeEventListener("keydown", dismissOnEscape);
    };
  }, [activePopover]);

  function togglePopover(popover: "notifications" | "theme" | "profile") {
    if (popover === "profile" && activePopover !== "profile") setProfileView("menu");
    setActivePopover(activePopover === popover ? null : popover);
  }

  function signOut() {
    setActivePopover(null);
    logout();
    navigate(ROUTES.login, { replace: true });
  }

  function toggleTheme() {
    setTheme(theme === "dark" ? "light" : "dark");
  }

  return (
    <div className="min-h-screen bg-paper text-ink">
      {mobileMenuOpen && (
        <button
          aria-label="Close navigation menu"
          className="fixed inset-0 z-30 bg-overlay lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-[260px] flex-col border-r border-line bg-surface px-5 py-6 transition-transform lg:translate-x-0 ${mobileMenuOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex items-center justify-between px-2">
          <Link to={ROUTES.dashboard} className="flex items-center gap-3" onClick={() => setMobileMenuOpen(false)}>
            <span className="flex h-10 w-10 items-center justify-center rounded-md bg-accent text-on-accent">
              <BriefcaseBusiness size={20} />
            </span>
            <span className="font-display text-lg font-medium tracking-tight text-ink">{APP_NAME}</span>
          </Link>
          <button className="rounded-md p-2 text-muted hover:bg-paper lg:hidden" aria-label="Close menu" onClick={() => setMobileMenuOpen(false)}>
            <X size={19} />
          </button>
        </div>

        <p className="eyebrow mb-3 mt-10 px-3">Workspace</p>
        <nav aria-label="Main navigation" className="space-y-1">
          {navigation.map(({ label, to, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) => `flex items-center gap-3 rounded-md border-l-2 py-2.5 pl-[10px] pr-3 text-sm font-medium transition ${isActive ? "border-accent text-ink" : "border-transparent text-muted hover:text-ink"}`}
            >
              <Icon size={18} strokeWidth={1.8} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto rounded-md border border-line bg-paper p-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-md border border-line bg-surface text-accent">
            <BriefcaseBusiness size={17} />
          </div>
          <p className="mt-3 text-sm font-semibold text-ink">People operations</p>
          <p className="mt-1 text-xs leading-5 text-muted">Your people, organized in one place.</p>
        </div>
      </aside>

      <div className="min-h-screen lg:pl-[260px]">
        <header className="sticky top-0 z-20 flex h-[72px] items-center justify-between border-b border-line bg-surface px-5 sm:px-8">
          <button className="rounded-md p-2 text-muted hover:bg-paper lg:hidden" aria-label="Open menu" onClick={() => setMobileMenuOpen(true)}>
            <Menu size={21} />
          </button>
          <div className="hidden text-sm text-muted sm:block">Good morning, <span className="font-semibold text-ink">{user?.name.split(" ")[0]}</span></div>
          <div ref={popoverControlsRef} className="ml-auto flex items-center gap-3">
            <div className="relative">
              <button
                aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ""}`}
                aria-expanded={activePopover === "notifications"}
                aria-controls="notifications-panel"
                onClick={() => togglePopover("notifications")}
                className="relative rounded-md p-2.5 text-muted hover:bg-paper"
              >
                <Bell size={19} strokeWidth={1.8} />
                {unreadCount > 0 && <span aria-hidden="true" className="absolute right-2 top-2 h-1.5 w-1.5 rounded-sm bg-accent" />}
              </button>
              {activePopover === "notifications" && (
                <section
                  id="notifications-panel"
                  role="dialog"
                  aria-label="Notifications"
                  className="absolute right-0 top-12 z-50 w-[calc(100vw-2.5rem)] max-w-[360px] rounded-md border border-line bg-surface"
                >
                  <div className="flex items-center justify-between border-b border-line px-4 py-3.5">
                    <div>
                      <h2 className="text-sm font-semibold text-ink">Notifications</h2>
                      <p className="mt-0.5 text-xs text-muted">
                        {unreadCount > 0 ? `${unreadCount} unread` : "You're all caught up"}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={unreadCount === 0}
                      onClick={markAllAsRead}
                      className="text-xs font-medium text-accent hover:underline disabled:cursor-default disabled:text-muted disabled:no-underline"
                    >
                      Mark all as read
                    </button>
                  </div>
                  <ul className="max-h-[min(60vh,420px)] overflow-y-auto py-1">
                    {notifications.map((notification) => {
                      const Icon = notificationIcons[notification.icon];
                      return (
                        <li key={notification.id}>
                          <button
                            type="button"
                            onClick={() => markAsRead(notification.id)}
                            className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-paper"
                          >
                            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-line bg-paper text-accent">
                              <Icon size={16} strokeWidth={1.7} />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className={`block text-sm leading-5 ${notification.isRead ? "text-muted" : "font-medium text-ink"}`}>
                                {notification.message}
                              </span>
                              <span className="mt-1 flex items-center gap-1.5 font-mono text-[10px] text-muted">
                                <Clock size={12} /> {notification.relativeTime}
                              </span>
                            </span>
                            {!notification.isRead && <span aria-label="Unread" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-sm bg-accent" />}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              )}
            </div>
            <div className="relative">
              <button
                aria-label={`Choose theme. Current theme: ${theme}.`}
                aria-expanded={activePopover === "theme"}
                aria-haspopup="menu"
                onClick={() => togglePopover("theme")}
                className="rounded-md p-2.5 text-muted hover:bg-paper"
              >
                <ThemeIcon size={19} strokeWidth={1.8} />
              </button>
              {activePopover === "theme" && (
                <div role="menu" aria-label="Theme" className="absolute right-0 top-12 w-36 rounded-md border border-line bg-surface p-1">
                  {themeOptions.map(({ mode, label, icon: Icon }) => (
                    <button
                      key={mode}
                      role="menuitemradio"
                      aria-checked={theme === mode}
                      onClick={() => {
                        setTheme(mode);
                        setActivePopover(null);
                      }}
                      className={`flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm ${theme === mode ? "bg-accent-soft text-accent" : "text-muted hover:bg-paper hover:text-ink"}`}
                    >
                      <Icon size={16} /> {label}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="relative">
              <button
                aria-expanded={activePopover === "profile"}
                aria-haspopup="menu"
                onClick={() => togglePopover("profile")}
                className="flex items-center gap-2 rounded-md p-1.5 pr-2 hover:bg-paper"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-md bg-accent-soft text-xs font-bold text-accent">
                  {user?.name.split(" ").map((part) => part[0]).join("").slice(0, 2)}
                </span>
                <span className="hidden text-left sm:block">
                  <span className="block text-xs font-semibold text-ink">{user?.name}</span>
                  <span className="block text-[11px] text-muted">{user?.role}</span>
                </span>
                <ChevronDown size={15} className="hidden text-muted sm:block" />
              </button>
              {activePopover === "profile" && (
                <div className="absolute right-0 top-12 z-50 w-56 rounded-md border border-line bg-surface p-1.5">
                  {profileView === "menu" ? (
                    <div role="menu" aria-label="Profile menu">
                      <button role="menuitem" onClick={() => setProfileView("profile")} className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-muted hover:bg-paper hover:text-ink">
                        <UserRound size={16} /> My profile
                      </button>
                      <button role="menuitem" onClick={() => setProfileView("settings")} className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-muted hover:bg-paper hover:text-ink">
                        <Settings size={16} /> Settings
                      </button>
                      <button role="menuitem" onClick={toggleTheme} className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-muted hover:bg-paper hover:text-ink">
                        {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
                        {theme === "dark" ? "Use light theme" : "Use dark theme"}
                      </button>
                      <div className="my-1 border-t border-line" />
                      <button role="menuitem" onClick={signOut} className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-muted hover:bg-paper hover:text-ink">
                        <LogOut size={16} /> Sign out
                      </button>
                    </div>
                  ) : (
                    <div>
                      <button
                        type="button"
                        onClick={() => setProfileView("menu")}
                        className="flex items-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium text-muted hover:bg-paper hover:text-ink"
                      >
                        <ChevronLeft size={14} /> Back
                      </button>
                      {profileView === "profile" ? (
                        <section aria-label="My profile" className="px-3 pb-3 pt-2">
                          <p className="font-display text-lg text-ink">My profile</p>
                          <div className="mt-3 flex h-10 w-10 items-center justify-center rounded-md bg-accent-soft text-sm font-semibold text-accent">
                            {user?.name.split(" ").map((part) => part[0]).join("").slice(0, 2)}
                          </div>
                          <p className="mt-3 text-sm font-semibold text-ink">{user?.name}</p>
                          <p className="mt-1 break-all text-xs text-muted">{user?.email}</p>
                          <p className="mt-3 border-t border-line pt-3 text-xs text-muted">{user?.role}</p>
                        </section>
                      ) : (
                        <section aria-label="Settings" className="px-2 pb-2 pt-2">
                          <p className="px-1 pb-2 font-display text-lg text-ink">Settings</p>
                          <p className="px-1 pb-2 text-xs font-medium uppercase tracking-wide text-muted">Appearance</p>
                          {themeOptions.map(({ mode, label, icon: Icon }) => (
                            <button
                              key={mode}
                              type="button"
                              role="menuitemradio"
                              aria-checked={theme === mode}
                              onClick={() => setTheme(mode)}
                              className={`flex w-full items-center justify-between rounded-md px-2 py-2 text-left text-sm ${theme === mode ? "bg-accent-soft text-accent" : "text-muted hover:bg-paper hover:text-ink"}`}
                            >
                              <span className="flex items-center gap-2"><Icon size={15} /> {label}</span>
                              {theme === mode && <CheckCheck size={14} />}
                            </button>
                          ))}
                        </section>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-[1440px] px-5 py-8 sm:px-8 sm:py-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
