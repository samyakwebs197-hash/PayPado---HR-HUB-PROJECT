import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import * as XLSX from 'xlsx';
import { useNavigate } from 'react-router-dom';
import { 
  Users, 
  Calendar, 
  FileText, 
  TrendingUp, 
  ArrowUpRight, 
  ArrowDownRight, 
  Clock,
  CreditCard,
  CheckCircle2,
  AlertCircle,
  Download,
  UserPlus,
  Activity,
  BarChart as BarChartIcon,
  MapPin
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import { dbService } from '../services/dbService';
import { User } from '../types';

const StatCard = ({ title, value, icon: Icon, trend, color }: { title: string, value: string | number, icon: any, trend?: string, color: string }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm shadow-slate-200/50 hover:shadow-md transition-shadow"
  >
    <div className="flex items-start justify-between mb-4">
      <div className={`p-3 rounded-xl ${color} bg-opacity-10 text-${color.split('-')[1]}-600`}>
        <Icon size={24} />
      </div>
      {trend && (
        <div className={`flex items-center gap-1 text-xs font-bold ${trend.startsWith('+') ? 'text-emerald-600' : 'text-rose-600'}`}>
          {trend}
          {trend.startsWith('+') ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
        </div>
      )}
    </div>
    <h3 className="text-slate-500 text-sm font-medium mb-1">{title}</h3>
    <p className="text-2xl font-bold text-slate-900 tracking-tight">{value}</p>
  </motion.div>
);

export default function AdminDashboard({ user }: { user: User }) {
  const navigate = useNavigate();
  const users = dbService.getUsers(user.companyId);
  const employees = users.filter(u => u.role === 'employee');
  const attendance = dbService.getAttendance().filter(a => employees.some(e => e.id === a.userId));
  const leaves = dbService.getLeaves().filter(l => employees.some(e => e.id === l.userId));
  const payslips = dbService.getPayslips().filter(p => employees.some(e => e.id === p.userId));

  if (employees.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
        <div className="w-24 h-24 bg-indigo-50 rounded-full flex items-center justify-center text-indigo-600 mb-6">
          <Users size={48} />
        </div>
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Welcome to {user.companyName}</h2>
        <p className="text-slate-500 max-w-md mb-8">
          Your company portal is ready. To get started with attendance, leaves, and payroll, you need to add your employees first.
        </p>
        <button 
          onClick={() => navigate('/employees')}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-xl font-semibold flex items-center gap-2 transition-colors shadow-lg shadow-indigo-200"
        >
          <UserPlus size={20} />
          Add Employees
        </button>
      </div>
    );
  }

  const exportAllReports = () => {
    try {
      const wb = XLSX.utils.book_new();

      // 1. Employees Sheet
      const employeesData = users.map(u => ({
        ID: u.id,
        Name: u.name,
        Email: u.email,
        Role: u.role,
        Department: u.department || '-',
        'Joining Date': u.joiningDate || '-',
        Salary: u.salary || 0
      }));
      const wsEmployees = XLSX.utils.json_to_sheet(employeesData);
      XLSX.utils.book_append_sheet(wb, wsEmployees, "Employees");

      // 2. Attendance Sheet
      const attendanceData = attendance.map(a => {
        const user = users.find(u => u.id === a.userId);
        return {
          'Employee Name': user?.name || 'Unknown',
          Date: a.date,
          'Punch In': a.punchIn ? new Date(a.punchIn).toLocaleTimeString() : '-',
          'Punch Out': a.punchOut ? new Date(a.punchOut).toLocaleTimeString() : '-',
          Status: a.status
        };
      });
      const wsAttendance = XLSX.utils.json_to_sheet(attendanceData);
      XLSX.utils.book_append_sheet(wb, wsAttendance, "Attendance");

      // 3. Leaves Sheet
      const leavesData = leaves.map(l => ({
        'Employee Name': l.userName,
        Type: l.type,
        'Start Date': l.startDate,
        'End Date': l.endDate,
        Reason: l.reason,
        Status: l.status,
        'Applied On': new Date(l.createdAt).toLocaleDateString()
      }));
      const wsLeaves = XLSX.utils.json_to_sheet(leavesData);
      XLSX.utils.book_append_sheet(wb, wsLeaves, "Leaves");

      // 4. Payroll Sheet
      const payrollData = payslips.map(p => {
        const user = users.find(u => u.id === p.userId);
        return {
          'Employee Name': user?.name || 'Unknown',
          Month: p.month,
          'Basic Salary': p.basic,
          HRA: p.hra,
          PF: p.pf,
          PT: p.pt,
          'Net Salary': p.netSalary,
          'Generated At': new Date(p.generatedAt).toLocaleDateString()
        };
      });
      const wsPayroll = XLSX.utils.json_to_sheet(payrollData);
      XLSX.utils.book_append_sheet(wb, wsPayroll, "Payroll");

      // 5. Locations Sheet
      const locationData: any[] = [];
      attendance.forEach(a => {
        const user = users.find(u => u.id === a.userId);
        const userName = user?.name || 'Unknown';
        
        if (a.punchInLocation) {
          locationData.push({
            'Employee Name': userName,
            'Date': a.date,
            'Time': a.punchIn ? new Date(a.punchIn).toLocaleTimeString() : '-',
            'Type': 'Punch In',
            'Address': a.punchInLocation.address || '-'
          });
        }
        
        if (a.locationPings) {
          a.locationPings.forEach(ping => {
            locationData.push({
              'Employee Name': userName,
              'Date': a.date,
              'Time': new Date(ping.timestamp).toLocaleTimeString(),
              'Type': 'Ping',
              'Address': ping.address || '-'
            });
          });
        }
        
        if (a.punchOutLocation) {
          locationData.push({
            'Employee Name': userName,
            'Date': a.date,
            'Time': a.punchOut ? new Date(a.punchOut).toLocaleTimeString() : '-',
            'Type': 'Punch Out',
            'Address': a.punchOutLocation.address || '-'
          });
        }
      });
      if (locationData.length > 0) {
        const wsLocations = XLSX.utils.json_to_sheet(locationData);
        XLSX.utils.book_append_sheet(wb, wsLocations, "Locations");
      }

      // Download
      XLSX.writeFile(wb, `Company_Master_Report_${new Date().toISOString().split('T')[0]}.xlsx`);
    } catch (error) {
      console.error("Export failed:", error);
      alert("Failed to export reports. Please try again.");
    }
  };

  const exportLocationData = () => {
    try {
      const locationData: any[] = [];
      
      attendance.forEach(a => {
        const user = users.find(u => u.id === a.userId);
        const userName = user?.name || 'Unknown';
        
        if (a.punchInLocation) {
          locationData.push({
            'Employee Name': userName,
            'Date': a.date,
            'Time': a.punchIn ? new Date(a.punchIn).toLocaleTimeString() : '-',
            'Type': 'Punch In',
            'Address': a.punchInLocation.address || '-'
          });
        }
        
        if (a.locationPings) {
          a.locationPings.forEach(ping => {
            locationData.push({
              'Employee Name': userName,
              'Date': a.date,
              'Time': new Date(ping.timestamp).toLocaleTimeString(),
              'Type': 'Ping',
              'Address': ping.address || '-'
            });
          });
        }
        
        if (a.punchOutLocation) {
          locationData.push({
            'Employee Name': userName,
            'Date': a.date,
            'Time': a.punchOut ? new Date(a.punchOut).toLocaleTimeString() : '-',
            'Type': 'Punch Out',
            'Address': a.punchOutLocation.address || '-'
          });
        }
      });

      if (locationData.length === 0) {
        alert("No location data available to export.");
        return;
      }

      const ws = XLSX.utils.json_to_sheet(locationData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Locations");
      XLSX.writeFile(wb, `Employee_Locations_${new Date().toISOString().split('T')[0]}.csv`);
    } catch (error) {
      console.error("Export failed:", error);
      alert("Failed to export location data. Please try again.");
    }
  };

  const stats = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    const presentToday = attendance.filter(a => a.date === today && a.punchIn).length;
    const pendingLeaves = leaves.filter(l => l.status === 'pending').length;
    const totalPayroll = users.reduce((acc, u) => acc + (u.salary || 0), 0);

    return [
      { title: 'Total Employees', value: users.length, icon: Users, trend: '+2', color: 'bg-indigo-500' },
      { title: 'Present Today', value: presentToday, icon: CheckCircle2, trend: '92%', color: 'bg-emerald-500' },
      { title: 'Pending Leaves', value: pendingLeaves, icon: AlertCircle, trend: '-5', color: 'bg-amber-500' },
      { title: 'Monthly Payroll', value: `₹${(totalPayroll / 100000).toFixed(2)}L`, icon: CreditCard, trend: '+1.2%', color: 'bg-rose-500' },
    ];
  }, [users, attendance, leaves]);

  const chartData = useMemo(() => {
    if (attendance.length === 0) return [];
    
    const data = [];
    for (let i = 4; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
      
      const presentCount = attendance.filter(a => a.date === dateStr && a.status === 'present').length;
      const absentCount = attendance.filter(a => a.date === dateStr && a.status === 'absent').length;
      
      data.push({ name: dayName, present: presentCount, absent: absentCount });
    }
    return data;
  }, [attendance]);

  const payrollTrend = [
    { month: 'Jan', cost: 450000 },
    { month: 'Feb', cost: 465000 },
    { month: 'Mar', cost: 480000 },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Company Overview</h1>
          <p className="text-slate-500">Welcome back, Admin. Here's what's happening today.</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={exportLocationData}
            className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-2"
          >
            <MapPin size={18} />
            Export Locations (CSV)
          </button>
          <button 
            onClick={exportAllReports}
            className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 transition-colors flex items-center gap-2 shadow-sm shadow-indigo-200"
          >
            <Download size={18} />
            Export All Reports
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, idx) => (
          <StatCard key={idx} {...stat} />
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {attendance.length > 0 ? (
          <div className="lg:col-span-2 bg-white p-8 rounded-2xl border border-slate-100 shadow-sm shadow-slate-200/50">
            <div className="flex items-center justify-between mb-8">
              <h3 className="text-lg font-bold text-slate-900">Attendance Overview</h3>
              <select className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 outline-none focus:ring-2 focus:ring-indigo-500">
                <option>Last 7 Days</option>
                <option>Last 30 Days</option>
              </select>
            </div>
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#fff', borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                    cursor={{ fill: '#f8fafc' }}
                  />
                  <Bar dataKey="present" fill="#6366f1" radius={[4, 4, 0, 0]} barSize={32} />
                  <Bar dataKey="absent" fill="#f43f5e" radius={[4, 4, 0, 0]} barSize={32} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        ) : (
          <div className="lg:col-span-2 bg-white p-8 rounded-2xl border border-slate-100 shadow-sm shadow-slate-200/50 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-slate-400 mb-4">
              <BarChartIcon size={32} />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">No Attendance Data Yet</h3>
            <p className="text-slate-500 max-w-sm">Once your employees start punching in, attendance graphs will appear here.</p>
          </div>
        )}

        <div className="bg-white p-8 rounded-2xl border border-slate-100 shadow-sm shadow-slate-200/50">
          <h3 className="text-lg font-bold text-slate-900 mb-6">Recent Activities</h3>
          {attendance.length > 0 || leaves.length > 0 ? (
            <div className="space-y-6">
              {attendance.slice(-3).reverse().map((a, idx) => {
                const u = users.find(u => u.id === a.userId);
                return (
                  <div key={`att-${idx}`} className="flex items-start gap-4">
                    <div className={`p-2 rounded-lg bg-indigo-50 text-indigo-600`}>
                      <Clock size={18} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">{u?.name || 'Unknown User'}</p>
                      <p className="text-xs text-slate-500">{a.punchOut ? 'Punched Out' : 'Punched In'}</p>
                    </div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase">
                      {a.punchOut ? new Date(a.punchOut).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : new Date(a.punchIn).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                    </span>
                  </div>
                );
              })}
              {leaves.slice(-2).reverse().map((l, idx) => (
                <div key={`lv-${idx}`} className="flex items-start gap-4">
                  <div className={`p-2 rounded-lg bg-amber-50 text-amber-600`}>
                    <FileText size={18} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">{l.userName}</p>
                    <p className="text-xs text-slate-500">Applied for {l.type} leave</p>
                  </div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">
                    {new Date(l.createdAt).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center text-center py-10">
              <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center text-slate-400 mb-3">
                <Activity size={24} />
              </div>
              <p className="text-sm text-slate-500">No recent activities to show.</p>
            </div>
          )}
          {attendance.length > 0 && (
            <button className="w-full mt-8 py-3 text-sm font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-xl transition-colors">
              View All Activity
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
