import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link, useNavigate, useLocation, useParams } from 'react-router-dom';
import { 
  Users, 
  Calendar, 
  FileText, 
  LayoutDashboard, 
  LogOut, 
  Menu, 
  X, 
  Clock, 
  CreditCard,
  ChevronRight,
  User as UserIcon,
  Briefcase
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { dbService } from './services/dbService';
import { User, Role } from './types';

// Pages (to be implemented)
import LoginPage from './pages/LoginPage';
import AdminDashboard from './pages/AdminDashboard';
import EmployeeDashboard from './pages/EmployeeDashboard';
import EmployeeManagement from './pages/EmployeeManagement';
import AttendancePage from './pages/AttendancePage';
import LeaveManagement from './pages/LeaveManagement';
import PayrollPage from './pages/PayrollPage';

// Wrapper for viewing employee dashboard as admin
const AdminEmployeeDashboardView = () => {
  const { id } = useParams();
  if (!id) return <Navigate to="/employees" />;
  return <EmployeeDashboard userId={id} />;
};

const SidebarLink = ({ to, icon: Icon, label, onClick }: { to: string, icon: any, label: string, onClick?: () => void }) => {
  const location = useLocation();
  const isActive = location.pathname === to;

  return (
    <Link
      to={to}
      onClick={onClick}
      className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${
        isActive 
          ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200' 
          : 'text-slate-600 hover:bg-indigo-50 hover:text-indigo-600'
      }`}
    >
      <Icon size={20} />
      <span className="font-medium">{label}</span>
      {isActive && <motion.div layoutId="active-pill" className="ml-auto"><ChevronRight size={16} /></motion.div>}
    </Link>
  );
};

const Layout = ({ children, user, onLogout }: { children: React.ReactNode, user: User, onLogout: () => void }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const adminLinks = [
    { to: '/admin', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/employees', icon: Users, label: 'Employees' },
    { to: '/attendance', icon: Calendar, label: 'Attendance' },
    { to: '/leaves', icon: FileText, label: 'Leaves' },
    { to: '/payroll', icon: CreditCard, label: 'Payroll' },
  ];

  const employeeLinks = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'My Dashboard' },
    { to: '/my-attendance', icon: Clock, label: 'Attendance' },
    { to: '/my-leaves', icon: FileText, label: 'Apply Leave' },
    { to: '/my-payslips', icon: CreditCard, label: 'Payslips' },
  ];

  const links = user.role === 'admin' ? adminLinks : employeeLinks;

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsSidebarOpen(false)}
            className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40 lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside className={`
        fixed inset-y-0 left-0 z-50 w-72 bg-white border-r border-slate-200 transform transition-transform duration-300 ease-in-out lg:relative lg:translate-x-0
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="h-full flex flex-col p-6">
          <div className="flex items-center gap-3 mb-10 px-2">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-200 shrink-0">
              <Briefcase size={24} />
            </div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight break-words pr-2">
              {user.companyName || 'Company Portal'}
            </h1>
          </div>

          <nav className="flex-1 space-y-2">
            {links.map((link) => (
              <div key={link.to}>
                <SidebarLink 
                  to={link.to} 
                  icon={link.icon} 
                  label={link.label} 
                  onClick={() => setIsSidebarOpen(false)} 
                />
              </div>
            ))}
          </nav>

          <div className="mt-auto pt-6 border-t border-slate-100">
            <div className="flex items-center gap-3 px-2 mb-6">
              <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center text-slate-600">
                <UserIcon size={20} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-slate-900 truncate">{user.name}</p>
                <p className="text-xs text-slate-500 truncate capitalize">{user.role}</p>
              </div>
            </div>
            <button
              onClick={onLogout}
              className="flex items-center gap-3 w-full px-4 py-3 text-slate-600 hover:bg-red-50 hover:text-red-600 rounded-lg transition-colors"
            >
              <LogOut size={20} />
              <span className="font-medium">Logout</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 lg:px-10 sticky top-0 z-30">
          <button 
            onClick={() => setIsSidebarOpen(true)}
            className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg lg:hidden"
          >
            <Menu size={24} />
          </button>
          <div className="flex-1 lg:flex-none">
            <h2 className="text-lg font-semibold text-slate-800">
              Hi, {user.name}
            </h2>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden sm:block text-right">
              <p className="text-xs text-slate-500">{new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-6 lg:p-10">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
          <div className="fixed bottom-4 right-4 text-slate-300 text-xs font-bold opacity-50 pointer-events-none select-none">
            PayPado
          </div>
        </div>
      </main>
    </div>
  );
};

export default function App() {
  const [user, setUser] = useState<User | null>(dbService.getCurrentUser());

  const handleLogin = (loggedInUser: User) => {
    dbService.setCurrentUser(loggedInUser);
    setUser(loggedInUser);
  };

  const handleLogout = () => {
    dbService.setCurrentUser(null);
    setUser(null);
  };

  if (!user) {
    return <Router><LoginPage onLogin={handleLogin} /></Router>;
  }

  return (
    <Router>
      <Layout user={user} onLogout={handleLogout}>
        <Routes>
          {user.role === 'admin' ? (
            <>
              <Route path="/admin" element={<AdminDashboard user={user} />} />
              <Route path="/employees" element={<EmployeeManagement user={user} />} />
              <Route path="/admin/employee/:id" element={<AdminEmployeeDashboardView />} />
              <Route path="/attendance" element={<AttendancePage user={user} />} />
              <Route path="/leaves" element={<LeaveManagement user={user} />} />
              <Route path="/payroll" element={<PayrollPage user={user} />} />
              <Route path="*" element={<Navigate to="/admin" replace />} />
            </>
          ) : (
            <>
              <Route path="/dashboard" element={<EmployeeDashboard user={user} />} />
              <Route path="/my-attendance" element={<AttendancePage userId={user.id} />} />
              <Route path="/my-leaves" element={<LeaveManagement userId={user.id} />} />
              <Route path="/my-payslips" element={<PayrollPage userId={user.id} />} />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </>
          )}
        </Routes>
      </Layout>
    </Router>
  );
}
