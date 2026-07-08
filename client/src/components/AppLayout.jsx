import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation, Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Building,
  Briefcase,
  Clock,
  CalendarDays,
  IndianRupee,
  UserCircle,
  LogOut,
  Menu,
  Bell,
  Sparkles,
  Sun,
  Moon,
  FileText,
  BookOpen,
  Megaphone,
  Target,
  ClipboardList,
} from 'lucide-react';
import { useAuth, api } from '../context/AuthContext';
import { usePermissions } from '../hooks/usePermissions';
import { Button } from './ui/button';
import { Sheet, SheetContent, SheetTrigger, SheetClose } from './ui/sheet';
import { Avatar, AvatarImage, AvatarFallback } from './ui/avatar';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';
import { CommandPalette } from './CommandPalette';
import { AIChatWidget } from './AIChatWidget';

export const AppLayout = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, logout } = useAuth();
  const { role } = usePermissions();
  
  const navigate = useNavigate();
  const location = useLocation();

  // Dark Mode State & Toggle
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'light');

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  // Live Notifications State & Fetches
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/api/notifications?limit=10');
      setNotifications(res.data.notifications);
      setUnreadCount(res.data.unreadCount);
    } catch (err) {
      console.error('Error fetching notifications:', err);
    }
  };

  useEffect(() => {
    fetchNotifications();
    // Poll notifications every 30 seconds for live updates
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleMarkAsRead = async (id) => {
    try {
      const res = await api.patch(`/api/notifications/${id}/read`);
      setNotifications(prev => prev.map(n => n._id === id ? { ...n, read: true } : n));
      setUnreadCount(res.data.unreadCount);
    } catch (err) {
      console.error('Error marking notification read:', err);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await api.patch('/api/notifications/read-all');
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error('Error marking all notifications read:', err);
    }
  };

  // Define navigation configuration by role
  const getNavLinks = () => {
    const common = [
      { title: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
      { title: 'Communication Hub', path: '/announcements', icon: Megaphone },
    ];
    const empProfile = [{ title: 'My Profile', path: '/my-profile', icon: UserCircle }];

    if (role === 'Admin') {
      return [
        ...common,
        { title: 'Employees', path: '/employees', icon: Users },
        { title: 'Departments', path: '/departments', icon: Building },
        { title: 'Positions', path: '/positions', icon: Briefcase },
        { title: 'Attendance Logs', path: '/attendance', icon: Clock },
        { title: 'Leaves', path: '/leaves', icon: CalendarDays },
        { title: 'Payroll Control', path: '/payroll', icon: IndianRupee },
        { title: 'Documents Control', path: '/admin/documents', icon: FileText },
        { title: 'Policy Compliance', path: '/admin/policy-tracker', icon: BookOpen },
        { title: 'Performance & OKRs', path: '/admin/team-goals', icon: Target },
        { title: 'Team Tasks', path: '/admin/team-tasks', icon: ClipboardList },
        { title: 'Job Postings', path: '/admin/job-postings', icon: Briefcase },
        { title: 'Candidate Pipeline', path: '/admin/candidate-pipeline', icon: Users },
        ...empProfile,
      ];
    }

    if (role === 'Manager') {
      return [
        ...common,
        { title: 'Employees', path: '/employees', icon: Users },
        { title: 'Attendance Logs', path: '/attendance', icon: Clock },
        { title: 'Leave Requests', path: '/leaves', icon: CalendarDays },
        { title: 'Team Documents', path: '/admin/documents', icon: FileText },
        { title: 'Policy Tracking', path: '/admin/policy-tracker', icon: BookOpen },
        { title: 'Performance & OKRs', path: '/admin/team-goals', icon: Target },
        { title: 'Team Tasks', path: '/admin/team-tasks', icon: ClipboardList },
        { title: 'Job Postings', path: '/admin/job-postings', icon: Briefcase },
        { title: 'Candidate Pipeline', path: '/admin/candidate-pipeline', icon: Users },
        ...empProfile,
      ];
    }

    // Standard Employee links
    return [
      ...common,
      { title: 'My Punch Card', path: '/my-attendance', icon: Clock },
      { title: 'My Leaves', path: '/my-leaves', icon: CalendarDays },
      { title: 'My Payslips', path: '/my-payslips', icon: IndianRupee },
      { title: 'My Documents', path: '/my-documents', icon: FileText },
      { title: 'Policies & Forms', path: '/policies', icon: BookOpen },
      { title: 'My Goals & OKRs', path: '/my-goals', icon: Target },
      { title: 'My Tasks', path: '/my-tasks', icon: ClipboardList },
      ...empProfile,
    ];
  };

  const links = getNavLinks();
  const activeProfile = user?.employeeProfile || {};
  const userInitials = activeProfile.firstName
    ? `${activeProfile.firstName[0]}${activeProfile.lastName[0]}`
    : 'HR';

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };



  const NavigationList = ({ isMobile = false, closeMobile = () => {} }) => (
    <nav className="flex flex-col gap-1 px-2 py-4">
      {links.map((link) => {
        const Icon = link.icon;
        const isActive = location.pathname === link.path;
        return (
          <Link
            key={link.path}
            to={link.path}
            onClick={closeMobile}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-all ${
              isActive
                ? 'bg-gradient-to-r from-primary to-secondary text-white shadow-md shadow-indigo-500/15 scale-[1.02]'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground'
            }`}
          >
            <Icon className="h-4.5 w-4.5" />
            <span className="font-display">{link.title}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-background flex">
      {/* 1. DESKTOP SIDEBAR */}
      <aside className="hidden md:flex flex-col w-64 border-r bg-card fixed inset-y-0 left-0 z-20">
        <div className="h-16 border-b flex items-center px-6 gap-3">
          <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-white font-bold font-display shadow-md shadow-primary/20">
            M
          </div>
          <div>
            <h1 className="font-bold text-base font-display tracking-tight bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
              Mobi HR
            </h1>
            <span className="text-[10px] text-muted-foreground uppercase font-mono tracking-wider font-semibold">
              EMS India ({role})
            </span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          <NavigationList />
        </div>

        <div className="p-4 border-t bg-muted/20">
          <Button
            variant="ghost"
            onClick={handleLogout}
            className="w-full justify-start text-muted-foreground hover:text-destructive hover:bg-destructive/10"
          >
            <LogOut className="h-4 w-4 mr-2" />
            Logout
          </Button>
        </div>
      </aside>

      {/* 2. MAIN LAYOUT WINDOW */}
      <div className="flex-1 flex flex-col md:pl-64 min-h-screen">
        {/* TOP NAVBAR */}
        <header className="h-16 border-b bg-card flex items-center justify-between px-4 sm:px-6 fixed top-0 right-0 left-0 md:left-64 z-10">
          {/* Mobile Drawer Trigger */}
          <div className="flex items-center gap-4">
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open navigation menu">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="p-0 w-64 flex flex-col">
                <div className="h-16 border-b flex items-center px-6 gap-3 shrink-0">
                  <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-white font-bold font-display">
                    M
                  </div>
                  <div>
                    <h2 className="font-bold text-base font-display">Mobi HR</h2>
                    <span className="text-[10px] text-muted-foreground font-mono">{role} Portal</span>
                  </div>
                </div>
                <div className="flex-1 overflow-y-auto">
                  <NavigationList isMobile closeMobile={() => setMobileMenuOpen(false)} />
                </div>
                <div className="p-4 border-t">
                  <Button variant="outline" onClick={handleLogout} className="w-full text-destructive hover:bg-destructive/10">
                    <LogOut className="h-4 w-4 mr-2" />
                    Logout
                  </Button>
                </div>
              </SheetContent>
            </Sheet>

            {/* Command Palette */}
            <CommandPalette />
          </div>

          {/* Right Header: Notification & Profile */}
          <div className="flex items-center gap-2">
            {/* Dark Mode Toggle */}
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              className="text-muted-foreground hover:text-foreground"
              aria-label="Toggle dark mode theme"
            >
              {theme === 'light' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
            </Button>

            {/* Notification Popover */}
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" className="relative text-muted-foreground hover:text-foreground" aria-label="Open notifications">
                  <Bell className="h-5 w-5" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[15px] h-[15px] px-1 bg-rose-600 text-white rounded-full flex items-center justify-center text-[8px] font-bold font-mono">
                      {unreadCount}
                    </span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-80 p-0" align="end">
                <div className="flex items-center justify-between border-b px-4 py-2.5 bg-muted/10">
                  <h3 className="font-semibold text-xs text-foreground uppercase tracking-wider font-display">Notifications</h3>
                  {unreadCount > 0 && (
                    <button onClick={handleMarkAllAsRead} className="text-[10px] text-primary font-bold hover:underline">
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-[300px] overflow-y-auto divide-y">
                  {notifications.length === 0 ? (
                    <p className="text-xs text-muted-foreground italic text-center py-6">No new notifications</p>
                  ) : (
                    notifications.map((notif) => (
                      <div
                        key={notif._id}
                        onClick={() => !notif.read && handleMarkAsRead(notif._id)}
                        className={`p-3 text-xs flex flex-col gap-1 transition-colors cursor-pointer hover:bg-muted/30 ${
                          !notif.read ? 'bg-primary/5 font-semibold text-foreground' : 'text-muted-foreground'
                        }`}
                      >
                        <p>{notif.message}</p>
                        <span className="text-[9px] font-mono opacity-80">
                          {new Date(notif.createdAt).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </PopoverContent>
            </Popover>

            {/* Profile Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2.5 outline-none" aria-label="User account menu">
                  <Avatar className="h-9 w-9 border-2 border-primary/20 hover:border-primary transition-colors">
                    {activeProfile.photo ? (
                      <AvatarImage src={activeProfile.photo} alt={activeProfile.firstName} />
                    ) : null}
                    <AvatarFallback>{userInitials}</AvatarFallback>
                  </Avatar>
                  <span className="hidden sm:block text-left">
                    <p className="text-xs font-semibold text-foreground truncate max-w-[120px]">
                      {activeProfile.firstName ? `${activeProfile.firstName} ${activeProfile.lastName}` : user?.email}
                    </p>
                    <p className="text-[10px] text-muted-foreground capitalize truncate max-w-[120px]">
                      {role}
                    </p>
                  </span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56" align="end">
                <DropdownMenuLabel className="font-display">My Account</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate('/my-profile')}>
                  <UserCircle className="mr-2 h-4 w-4" />
                  <span>My Profile</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="text-destructive focus:bg-destructive/10 focus:text-destructive">
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Logout</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* 3. PRIMARY CONTENT PANEL */}
        <main id="main-content" className="flex-1 pt-20 pb-10 px-4 sm:px-6 md:px-8 bg-muted/10">
          {/* Skip link target */}
          <Outlet />
        </main>
      </div>

      {/* 4. AI FLOATING CHAT WIDGET */}
      <AIChatWidget />
    </div>
  );
};

export default AppLayout;
