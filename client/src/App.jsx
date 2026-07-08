import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { usePermissions } from './hooks/usePermissions';
import { AppLayout } from './components/AppLayout';

// Auth Pages
import { Login } from './pages/auth/Login';

// Admin Pages
import { Dashboard } from './pages/admin/Dashboard';
import { Employees } from './pages/admin/Employees';
import { Departments } from './pages/admin/Departments';
import { Positions } from './pages/admin/Positions';
import { Attendance } from './pages/admin/Attendance';
import { Leaves } from './pages/admin/Leaves';
import { Payroll } from './pages/admin/Payroll';

// Manager Pages
import { ManagerDashboard } from './pages/manager/ManagerDashboard';

// Employee Pages
import { MyDashboard } from './pages/employee/MyDashboard';
import { MyAttendance } from './pages/employee/MyAttendance';
import { MyLeaves } from './pages/employee/MyLeaves';
import { MyPayslips } from './pages/employee/MyPayslips';
import { MyProfile } from './pages/employee/MyProfile';
import { NotFound } from './pages/NotFound';

// Module 1: Documents & Policies Pages
import { MyDocuments } from './pages/employee/MyDocuments';
import { Policies } from './pages/employee/Policies';
import { DocumentsAdmin } from './pages/admin/DocumentsAdmin';
import { PolicyAcknowledgmentTracker } from './pages/admin/PolicyAcknowledgmentTracker';

// Module 2: Communication Hub Pages
import { Announcements } from './pages/shared/Announcements';

// Module 3: Goals & Performance Pages
import { MyGoals } from './pages/employee/MyGoals';
import { TeamGoals } from './pages/manager/TeamGoals';

// Module 4: Team Tasks Pages
import { MyTasks } from './pages/employee/MyTasks';
import { TeamTasks } from './pages/manager/TeamTasks';

// Module 5: Hiring & Recruitment Pages
import { JobPostings } from './pages/admin/Hiring/JobPostings';
import { CandidatePipeline } from './pages/admin/Hiring/CandidatePipeline';

// Loader spinner
import { Loader2 } from 'lucide-react';

// Protected Route Wrapper
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-3 text-sm text-muted-foreground">Restoring security session...</span>
      </div>
    );
  }

  return isAuthenticated ? children : <Navigate to="/login" replace />;
};

// Scoped Permission Route Wrapper
const PermissionRoute = ({ children, resource, action }) => {
  const { hasPermission } = usePermissions();
  return hasPermission(resource, action) ? children : <Navigate to="/dashboard" replace />;
};

// Dynamic Dashboard Switcher based on User Role
const DashboardSwitcher = () => {
  const { role } = usePermissions();

  if (role === 'Admin') return <Dashboard />;
  if (role === 'Manager') return <ManagerDashboard />;
  return <MyDashboard />;
};

export const App = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public Login Route */}
          <Route path="/login" element={<Login />} />

          {/* Secure Private Shell */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            {/* Switched Home Dashboard */}
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<DashboardSwitcher />} />

            {/* Admin/Manager Directories */}
            <Route
              path="employees"
              element={
                <PermissionRoute resource="employees" action="read">
                  <Employees />
                </PermissionRoute>
              }
            />
            <Route
              path="departments"
              element={
                <PermissionRoute resource="departments" action="read">
                  <Departments />
                </PermissionRoute>
              }
            />
            <Route
              path="positions"
              element={
                <PermissionRoute resource="positions" action="read">
                  <Positions />
                </PermissionRoute>
              }
            />
            <Route
              path="attendance"
              element={
                <PermissionRoute resource="attendance" action="read">
                  <Attendance />
                </PermissionRoute>
              }
            />
            <Route
              path="leaves"
              element={
                <PermissionRoute resource="leaves" action="read">
                  <Leaves />
                </PermissionRoute>
              }
            />
            <Route
              path="payroll"
              element={
                <PermissionRoute resource="payroll" action="read">
                  <Payroll />
                </PermissionRoute>
              }
            />
            <Route
              path="admin/documents"
              element={
                <PermissionRoute resource="documents" action="read">
                  <DocumentsAdmin />
                </PermissionRoute>
              }
            />
            <Route
              path="admin/policy-tracker"
              element={
                <PermissionRoute resource="policies" action="track_compliance">
                  <PolicyAcknowledgmentTracker />
                </PermissionRoute>
              }
            />
            <Route
              path="admin/team-goals"
              element={
                <PermissionRoute resource="goals" action="read">
                  <TeamGoals />
                </PermissionRoute>
              }
            />
            <Route
              path="admin/team-tasks"
              element={
                <PermissionRoute resource="tasks" action="read">
                  <TeamTasks />
                </PermissionRoute>
              }
            />
            <Route
              path="admin/job-postings"
              element={
                <PermissionRoute resource="hiring" action="read_job">
                  <JobPostings />
                </PermissionRoute>
              }
            />
            <Route
              path="admin/candidate-pipeline"
              element={
                <PermissionRoute resource="hiring" action="read_candidate">
                  <CandidatePipeline />
                </PermissionRoute>
              }
            />

            {/* Employee Self-Service */}
            <Route path="my-attendance" element={<MyAttendance />} />
            <Route path="my-leaves" element={<MyLeaves />} />
            <Route path="my-payslips" element={<MyPayslips />} />
            <Route path="my-profile" element={<MyProfile />} />
            <Route path="my-documents" element={<MyDocuments />} />
            <Route path="policies" element={<Policies />} />
            <Route path="announcements" element={<Announcements />} />
            <Route path="my-goals" element={<MyGoals />} />
            <Route path="my-tasks" element={<MyTasks />} />

            {/* Catch-all Navigation */}
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;
