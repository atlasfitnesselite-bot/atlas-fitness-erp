import { Suspense, lazy } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './store/useAuthStore'
import DashboardLayout from './layouts/DashboardLayout'
import AuthLayout from './layouts/AuthLayout'
import Login from './pages/auth/Login'
import ForgotPassword from './pages/auth/ForgotPassword'
import ResetPassword from './pages/auth/ResetPassword'
import Dashboard from './pages/dashboard/Dashboard'
import NotFound from './pages/NotFound'
import Forbidden from './pages/Forbidden'
import ServerError from './pages/ServerError'
import { Toaster } from './components/ui/toaster'
import RevenuePinModalHost from './components/RevenuePinModalHost'

const Profile = lazy(() => import('./pages/profile/Profile'))
const Settings = lazy(() => import('./pages/settings/Settings'))
const EmployeeList = lazy(() => import('./pages/hrms/EmployeeList'))
const EmployeeProfile = lazy(() => import('./pages/hrms/EmployeeProfile'))
const Departments = lazy(() => import('./pages/hrms/Departments'))
const Designations = lazy(() => import('./pages/hrms/Designations'))
const EmploymentTypes = lazy(() => import('./pages/hrms/EmploymentTypes'))
const OrgStructure = lazy(() => import('./pages/hrms/OrgStructure'))
const KioskLayout = lazy(() => import('./pages/kiosk/KioskLayout'))
const KioskSuccess = lazy(() => import('./pages/kiosk/KioskSuccess'))
const AttendanceDashboard = lazy(() => import('./pages/attendance/AttendanceDashboard'))
const AttendanceAnalytics = lazy(() => import('./pages/attendance/AttendanceAnalytics'))
const AttendanceReports = lazy(() => import('./pages/attendance/AttendanceReports'))
const AttendanceCorrections = lazy(() => import('./pages/attendance/AttendanceCorrections'))
const PayrollDashboard = lazy(() => import('./pages/payroll/PayrollDashboard'))
const AttendanceHistory = lazy(() => import('./pages/attendance/AttendanceHistory'))
const AttendanceSettings = lazy(() => import('./pages/attendance/AttendanceSettings'))
const ShiftDashboard = lazy(() => import('./pages/shift/ShiftDashboard'))
const ShiftList = lazy(() => import('./pages/shift/ShiftList'))
const ShiftCalendar = lazy(() => import('./pages/shift/ShiftCalendar'))
const ShiftAssignment = lazy(() => import('./pages/shift/ShiftAssignment'))
const ShiftAssignmentsList = lazy(() => import('./pages/shift/ShiftAssignmentsList'))
const ShiftRequests = lazy(() => import('./pages/shift/ShiftRequests'))
const LeaveDashboard = lazy(() => import('./pages/leave/LeaveDashboard'))
const LeaveTypes = lazy(() => import('./pages/leave/LeaveTypes'))
const LeaveBalance = lazy(() => import('./pages/leave/LeaveBalance'))
const LeaveRequests = lazy(() => import('./pages/leave/LeaveRequests'))
const LeaveCalendar = lazy(() => import('./pages/leave/LeaveCalendar'))
const HolidayCalendar = lazy(() => import('./pages/leave/HolidayCalendar'))
const LeaveReports = lazy(() => import('./pages/leave/LeaveReports'))
const MemberDirectory = lazy(() => import('./pages/members/MemberDirectory'))
const MemberRegistration = lazy(() => import('./pages/members/MemberRegistration'))
const MemberProfile = lazy(() => import('./pages/members/MemberProfile'))
const BillingDashboard = lazy(() => import('./pages/billing/BillingDashboard'))
const PromoCodesPage = lazy(() => import('./pages/billing/PromoCodesPage'))
// PT Module
const PTCalendar = lazy(() => import('./pages/pt/PTCalendar'))
const MemberFitnessHub = lazy(() => import('./pages/pt/MemberFitnessHub'))
const BodyMeasurements = lazy(() => import('./pages/pt/BodyMeasurements'))
const WorkoutNotes = lazy(() => import('./pages/pt/WorkoutNotes'))
const ClientFeedback = lazy(() => import('./pages/pt/ClientFeedback'))
const PTProgress = lazy(() => import('./pages/pt/PTProgress'))
const ClientProgressProfile = lazy(() => import('./pages/pt/ClientProgressProfile'))
const PTEarnings = lazy(() => import('./pages/pt/PTEarnings'))
const TrainerLeaderboard = lazy(() => import('./pages/pt/TrainerLeaderboard'))
const PTDashboard = lazy(() => import('./pages/pt/PTDashboard'))
const ExpensesDashboard = lazy(() => import('./pages/expenses/ExpensesDashboard'))
const AssetsDashboard = lazy(() => import('./pages/assets/AssetsDashboard'))
const SecurityDashboard = lazy(() => import('./pages/security/SecurityDashboard'))
const KioskTerminal = lazy(() => import('./pages/kiosk/KioskTerminal'))
const SalesReport = lazy(() => import('./pages/reports/SalesReport'))
const FinanceReport = lazy(() => import('./pages/reports/FinanceReport'))
const ComprehensiveReports = lazy(() => import('./pages/reports/ComprehensiveReports'))
const AuditorReportPage = lazy(() => import('./pages/reports/AuditorReportPage'))
const AnalyticsDashboard = lazy(() => import('./pages/analytics/AnalyticsDashboard'))
const CafeDashboard = lazy(() => import('./pages/cafe/CafeDashboard'))
const CleaningDashboard = lazy(() => import('./pages/cleaning/CleaningDashboard'))
const Notifications = lazy(() => import('./pages/notifications/Notifications'))
const ChatPage = lazy(() => import('./pages/chat/ChatPage'))
const SubscriptionsDashboard = lazy(() => import('./pages/subscriptions/SubscriptionsDashboard'))
const EquipmentDashboard = lazy(() => import('./pages/equipment/EquipmentDashboard'))
const TaskBoard = lazy(() => import('./pages/tasks/TaskBoard'))
const MyTasks = lazy(() => import('./pages/tasks/MyTasks'))
const DocumentCenter = lazy(() => import('./pages/documents/DocumentCenter'))
const TransformationTimeline = lazy(() => import('./pages/pt/TransformationTimeline'))
const ClientPhotos = lazy(() => import('./pages/pt/ClientPhotos'))
const PersonalTrainersHub = lazy(() => import('./pages/pt/PersonalTrainersHub'))
const EnquiriesPage = lazy(() => import('./pages/enquiries/EnquiriesPage'))
const PublicPortal = lazy(() => import('./pages/portal/PublicPortal'))

// A simple protected route wrapper
function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuthStore()
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }
  return children
}

// RBAC wrapper
function RoleProtectedRoute({ children, allowedRoles }) {
  const { isAuthenticated, hasRole } = useAuthStore()
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }
  
  const hasAccess = allowedRoles.some(role => hasRole(role))
  if (!hasAccess) {
    return <Navigate to="/403" replace />
  }

  return children
}

function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<div className="flex min-h-[240px] items-center justify-center text-sm text-muted-foreground">Loading page...</div>}>
        <Routes>
          {/* Auth Routes */}
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<Login />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
        </Route>

        {/* Protected Dashboard Routes */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="profile" element={<Profile />} />
          <Route path="chat" element={<RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER', 'TRAINER', 'RECEPTION', 'CAFE', 'CLEANING']}><ChatPage /></RoleProtectedRoute>} />
          
          <Route 
            path="settings" 
            element={
              <RoleProtectedRoute allowedRoles={['OWNER']}>
                <Settings />
              </RoleProtectedRoute>
            } 
          />

          <Route 
            path="employees" 
            element={
              <RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER']}>
                <EmployeeList />
              </RoleProtectedRoute>
            } 
          />
          <Route 
            path="employees/:id" 
            element={
              <RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER']}>
                <EmployeeProfile />
              </RoleProtectedRoute>
            } 
          />
          <Route 
            path="departments" 
            element={
              <RoleProtectedRoute allowedRoles={['OWNER']}>
                <Departments />
              </RoleProtectedRoute>
            } 
          />
          <Route 
            path="designations" 
            element={
              <RoleProtectedRoute allowedRoles={['OWNER']}>
                <Designations />
              </RoleProtectedRoute>
            } 
          />
          <Route 
            path="employment-types" 
            element={
              <RoleProtectedRoute allowedRoles={['OWNER']}>
                <EmploymentTypes />
              </RoleProtectedRoute>
            } 
          />
          <Route 
            path="org-structure" 
            element={
              <RoleProtectedRoute allowedRoles={['OWNER']}>
                <OrgStructure />
              </RoleProtectedRoute>
            } 
          />
          <Route path="attendance" element={<RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER']}><AttendanceDashboard /></RoleProtectedRoute>} />
          <Route path="attendance/analytics" element={<RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER']}><AttendanceAnalytics /></RoleProtectedRoute>} />
          <Route path="attendance/reports" element={<RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER']}><AttendanceReports /></RoleProtectedRoute>} />
          <Route path="attendance/payroll-summary" element={<RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER']}><PayrollDashboard /></RoleProtectedRoute>} />
          
          {/* Reports & Analytics */}
          <Route path="analytics" element={<RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER']}><AnalyticsDashboard /></RoleProtectedRoute>} />
          <Route path="reports/sales" element={<RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER']}><SalesReport /></RoleProtectedRoute>} />
          <Route path="reports/finance" element={<RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER']}><FinanceReport /></RoleProtectedRoute>} />
          <Route path="reports/comprehensive" element={<RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER', 'ADMIN']}><ComprehensiveReports /></RoleProtectedRoute>} />
          <Route path="reports/auditor" element={<RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER', 'ADMIN']}><AuditorReportPage /></RoleProtectedRoute>} />

          {/* Facilities */}
          <Route path="equipment" element={<RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER']}><EquipmentDashboard /></RoleProtectedRoute>} />
          <Route path="cafe" element={<RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER', 'CAFE']}><CafeDashboard /></RoleProtectedRoute>} />
          <Route path="cleaning" element={<RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER', 'CLEANING']}><CleaningDashboard /></RoleProtectedRoute>} />


          {/* System */}
          <Route path="notifications" element={<RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER', 'TRAINER', 'RECEPTION', 'CAFE', 'CLEANING']}><Notifications /></RoleProtectedRoute>} />
          
          <Route path="attendance/corrections" element={<RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER']}><AttendanceCorrections /></RoleProtectedRoute>} />
          <Route path="payroll" element={<RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER']}><PayrollDashboard /></RoleProtectedRoute>} />
          <Route 
            path="attendance/history" 
            element={
              <RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER']}>
                <AttendanceHistory />
              </RoleProtectedRoute>
            } 
          />
          <Route 
            path="attendance/settings" 
            element={
              <RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER']}>
                <AttendanceSettings />
              </RoleProtectedRoute>
            } 
          />
          {/* Leave Management Routes */}
          <Route path="leave">
            <Route index element={
              <RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER', 'TRAINER', 'RECEPTION', 'CAFE', 'CLEANING']}>
                <LeaveDashboard />
              </RoleProtectedRoute>
            } />
            <Route path="types" element={
              <RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER']}>
                <LeaveTypes />
              </RoleProtectedRoute>
            } />
            <Route path="balances" element={
              <RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER']}>
                <LeaveBalance />
              </RoleProtectedRoute>
            } />
            <Route path="requests" element={
              <RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER', 'TRAINER', 'RECEPTION', 'CAFE', 'CLEANING']}>
                <LeaveRequests />
              </RoleProtectedRoute>
            } />
            <Route path="calendar" element={
              <RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER', 'TRAINER', 'RECEPTION', 'CAFE', 'CLEANING']}>
                <LeaveCalendar />
              </RoleProtectedRoute>
            } />
            <Route path="holidays" element={
              <RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER', 'TRAINER', 'RECEPTION', 'CAFE', 'CLEANING']}>
                <HolidayCalendar />
              </RoleProtectedRoute>
            } />
            <Route path="reports" element={
              <RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER']}>
                <LeaveReports />
              </RoleProtectedRoute>
            } />
          </Route>
          
          {/* Shift Management Routes */}
          <Route path="shifts" element={<RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER']}><ShiftDashboard /></RoleProtectedRoute>} />
          <Route path="shifts/list" element={<RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER']}><ShiftList /></RoleProtectedRoute>} />
          <Route path="pt">
            <Route path="trainers" element={<RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER', 'RECEPTION']}><PersonalTrainersHub /></RoleProtectedRoute>} />
            <Route path="dashboard" element={<RoleProtectedRoute allowedRoles={['TRAINER']}><PTDashboard /></RoleProtectedRoute>} />
            <Route path="calendar" element={<RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER', 'TRAINER']}><PTCalendar /></RoleProtectedRoute>} />
            <Route path="fitness" element={<RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER', 'TRAINER']}><MemberFitnessHub /></RoleProtectedRoute>} />
            <Route path="progress" element={<RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER', 'TRAINER']}><PTProgress /></RoleProtectedRoute>} />
            <Route path="photos" element={<RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER', 'TRAINER']}><ClientPhotos /></RoleProtectedRoute>} />
            <Route path="timeline/:memberId" element={<RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER', 'TRAINER']}><TransformationTimeline /></RoleProtectedRoute>} />
            <Route path="notes" element={<RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER', 'TRAINER']}><WorkoutNotes /></RoleProtectedRoute>} />
            <Route path="measurements" element={<RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER', 'TRAINER']}><BodyMeasurements /></RoleProtectedRoute>} />
            <Route path="feedback" element={<RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER', 'TRAINER']}><ClientFeedback /></RoleProtectedRoute>} />
            <Route path="earnings" element={<RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER', 'TRAINER']}><PTEarnings /></RoleProtectedRoute>} />
            <Route path="performance" element={<RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER', 'TRAINER']}><TrainerLeaderboard /></RoleProtectedRoute>} />
            <Route path="members/:id/progress" element={<RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER', 'TRAINER']}><ClientProgressProfile /></RoleProtectedRoute>} />
            <Route path="leaderboard" element={<RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER', 'TRAINER']}><TrainerLeaderboard /></RoleProtectedRoute>} />
          </Route>
          <Route path="shifts/calendar" element={<RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER']}><ShiftCalendar /></RoleProtectedRoute>} />
          <Route path="shifts/assign" element={<RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER']}><ShiftAssignment /></RoleProtectedRoute>} />
          <Route path="shifts/assignments/list" element={<RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER']}><ShiftAssignmentsList /></RoleProtectedRoute>} />
          <Route path="shifts/requests" element={<RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER', 'TRAINER', 'RECEPTION', 'CAFE', 'CLEANING']}><ShiftRequests /></RoleProtectedRoute>} />
          
          {/* Enquiries Route */}
          <Route
            path="enquiries"
            element={
              <RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER', 'RECEPTION']}>
                <EnquiriesPage />
              </RoleProtectedRoute>
            }
          />

          {/* Members Routes */}
          <Route path="members">
            <Route index element={
              <RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER', 'RECEPTION', 'TRAINER']}>
                <MemberDirectory />
              </RoleProtectedRoute>
            } />
            <Route path="new" element={
              <RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER', 'RECEPTION']}>
                <MemberRegistration />
              </RoleProtectedRoute>
            } />
            <Route path=":id" element={
              <RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER', 'RECEPTION', 'TRAINER']}>
                <MemberProfile />
              </RoleProtectedRoute>
            } />
            <Route path=":id/edit" element={
              <RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER', 'RECEPTION']}>
                <MemberRegistration />
              </RoleProtectedRoute>
            } />
          </Route>
          
          {/* PT Module Routes (Removed Duplicate) */}

          {/* Memberships & Billing Routes */}
          <Route 
            path="subscriptions" 
            element={
              <RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER']}>
                <SubscriptionsDashboard />
              </RoleProtectedRoute>
            } 
          />
          <Route 
            path="billing" 
            element={
              <RoleProtectedRoute allowedRoles={['OWNER']}>
                <BillingDashboard />
              </RoleProtectedRoute>
            } 
          />
          <Route 
            path="promo-codes" 
            element={
              <RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER']}>
                <PromoCodesPage />
              </RoleProtectedRoute>
            } 
          />
          {/* Operations Routes */}
          <Route 
            path="tasks" 
            element={
              <RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER', 'ADMIN']}>
                <TaskBoard />
              </RoleProtectedRoute>
            } 
          />
          <Route 
            path="my-tasks" 
            element={
              <RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER', 'CLEANING', 'CAFE', 'RECEPTION', 'TRAINER', 'ADMIN']}>
                <MyTasks />
              </RoleProtectedRoute>
            } 
          />
          <Route 
            path="documents" 
            element={
              <RoleProtectedRoute allowedRoles={['OWNER', 'MANAGER', 'ADMIN']}>
                <DocumentCenter />
              </RoleProtectedRoute>
            } 
          />
          <Route 
            path="expenses" 
            element={
              <RoleProtectedRoute allowedRoles={['OWNER']}>
                <ExpensesDashboard />
              </RoleProtectedRoute>
            } 
          />
          <Route 
            path="assets" 
            element={
              <RoleProtectedRoute allowedRoles={['OWNER']}>
                <AssetsDashboard />
              </RoleProtectedRoute>
            } 
          />
          <Route 
            path="security" 
            element={
              <RoleProtectedRoute allowedRoles={['OWNER', 'ADMIN']}>
                <SecurityDashboard />
              </RoleProtectedRoute>
            } 
          />
        </Route>

        {/* Standalone Public QR Self-Service Portal */}
        <Route path="/portal" element={<PublicPortal />} />

        {/* Standalone Kiosk Mode */}
        <Route path="/kiosk" element={<KioskLayout />}>
          <Route index element={<KioskTerminal />} />
          <Route path="success" element={<KioskSuccess />} />
        </Route>

        {/* Redirects */}
        <Route path="/dashboard" element={<Navigate to="/" replace />} />

          {/* Error Routes */}
          <Route path="/403" element={<Forbidden />} />
          <Route path="/500" element={<ServerError />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      <Toaster />
      <RevenuePinModalHost />
    </BrowserRouter>
  )
}

export default App
