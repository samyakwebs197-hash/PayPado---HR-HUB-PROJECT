import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { 
  Calendar as CalendarIcon, 
  Clock, 
  Search, 
  Download, 
  ChevronLeft, 
  ChevronRight,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Filter
} from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isToday, addMonths, subMonths } from 'date-fns';
import { dbService } from '../services/dbService';
import { Attendance, User } from '../types';

export default function AttendancePage({ userId, user }: { userId?: string, user?: User }) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDept, setSelectedDept] = useState<string>('all');

  const allUsers = dbService.getUsers(user?.companyId);
  const allAttendance = dbService.getAttendance().filter(a => allUsers.some(u => u.id === a.userId));

  const daysInMonth = useMemo(() => {
    return eachDayOfInterval({
      start: startOfMonth(currentMonth),
      end: endOfMonth(currentMonth)
    });
  }, [currentMonth]);

  const filteredAttendance = useMemo(() => {
    let filtered = allAttendance;
    
    // Filter by User ID if passed as prop
    if (userId) {
      filtered = filtered.filter(a => a.userId === userId);
    } else {
      // Filter by Department and Search Term for Admin
      filtered = filtered.filter(a => {
        const user = allUsers.find(u => u.id === a.userId);
        if (!user) return false;
        
        const matchesSearch = user.name.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesDept = selectedDept === 'all' || user.department === selectedDept;
        
        return matchesSearch && matchesDept;
      });
    }

    // Filter by Month
    return filtered.filter(a => {
      const date = new Date(a.date);
      return date.getMonth() === currentMonth.getMonth() && date.getFullYear() === currentMonth.getFullYear();
    });
  }, [allAttendance, userId, selectedDept, searchTerm, currentMonth, allUsers]);

  const exportToCSV = () => {
    try {
      if (filteredAttendance.length === 0) {
        alert("No attendance records to export for this month.");
        return;
      }
      const headers = ['Employee', 'Date', 'Punch In', 'Punch Out', 'Status'];
      const rows = filteredAttendance.map(a => {
        const user = allUsers.find(u => u.id === a.userId);
        return [
          user?.name || 'Unknown',
          a.date,
          a.punchIn ? format(new Date(a.punchIn), 'HH:mm:ss') : '-',
          a.punchOut ? format(new Date(a.punchOut), 'HH:mm:ss') : '-',
          a.status
        ];
      });

      const escapeCSV = (str: string) => `"${String(str).replace(/"/g, '""')}"`;
      const csvContent = [headers, ...rows].map(row => row.map(escapeCSV).join(",")).join("\n");
      
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);
      link.setAttribute("href", url);
      link.setAttribute("download", `attendance_${format(currentMonth, 'MMM_yyyy')}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error(err);
      alert("Failed to export CSV. Please try opening the app in a new tab.");
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {userId ? 'My Attendance History' : 'Company Attendance'}
          </h1>
          <p className="text-slate-500">Track daily punch-in/out records and monthly trends.</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={exportToCSV}
            className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-2"
          >
            <Download size={18} />
            Export Report
          </button>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-100 shadow-xl shadow-slate-200/50 overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-6 bg-slate-50/50">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
              className="p-2 hover:bg-white rounded-xl border border-transparent hover:border-slate-200 transition-all"
            >
              <ChevronLeft size={20} />
            </button>
            <h2 className="text-lg font-bold text-slate-900 min-w-[140px] text-center">
              {format(currentMonth, 'MMMM yyyy')}
            </h2>
            <button 
              onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
              className="p-2 hover:bg-white rounded-xl border border-transparent hover:border-slate-200 transition-all"
            >
              <ChevronRight size={20} />
            </button>
          </div>

          {!userId && (
            <div className="flex flex-col sm:flex-row items-center gap-4 flex-1 max-w-2xl">
              <div className="relative flex-1 w-full">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input 
                  type="text" 
                  placeholder="Search employee..." 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
                />
              </div>
              <select 
                value={selectedDept}
                onChange={(e) => setSelectedDept(e.target.value)}
                className="w-full sm:w-48 px-4 py-2 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm font-medium"
              >
                <option value="all">All Departments</option>
                <option value="Engineering">Engineering</option>
                <option value="HR">HR</option>
                <option value="Marketing">Marketing</option>
                <option value="Sales">Sales</option>
                <option value="Finance">Finance</option>
              </select>
            </div>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 text-slate-500 text-xs font-bold uppercase tracking-wider">
                <th className="px-6 py-4 border-b border-slate-100">Employee</th>
                {daysInMonth.map(day => (
                  <th key={day.toString()} className={`px-2 py-4 text-center border-b border-slate-100 min-w-[40px] ${isToday(day) ? 'bg-indigo-50 text-indigo-600' : ''}`}>
                    <p className="text-[10px]">{format(day, 'EEE')}</p>
                    <p className="text-sm">{format(day, 'd')}</p>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {allUsers.filter(u => userId ? u.id === userId : (searchTerm ? u.name.toLowerCase().includes(searchTerm.toLowerCase()) : true)).map(user => (
                <tr key={user.id} className="hover:bg-slate-50/30 transition-colors">
                  <td className="px-6 py-4 sticky left-0 bg-white z-10 shadow-[4px_0_10px_-4px_rgba(0,0,0,0.05)]">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-slate-100 text-slate-600 rounded-lg flex items-center justify-center font-bold text-xs">
                        {user.name[0]}
                      </div>
                      <p className="text-sm font-bold text-slate-900 truncate max-w-[120px]">{user.name}</p>
                    </div>
                  </td>
                  {daysInMonth.map(day => {
                    const record = allAttendance.find(a => a.userId === user.id && isSameDay(new Date(a.date), day));
                    return (
                      <td key={day.toString()} className="px-2 py-4 text-center">
                        {record ? (
                          <div className="flex flex-col items-center gap-1 group relative">
                            <CheckCircle2 className="text-emerald-500" size={20} />
                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block z-20">
                              <div className="bg-slate-900 text-white text-[10px] py-1.5 px-2.5 rounded shadow-lg whitespace-nowrap flex flex-col gap-1 text-left">
                                <div><span className="text-slate-400">In:</span> {record.punchIn ? format(new Date(record.punchIn), 'HH:mm') : '--'}</div>
                                {record.locationPings && record.locationPings.map((ping, idx) => (
                                  <div key={idx}><span className="text-slate-400">Ping:</span> {format(new Date(ping.timestamp), 'HH:mm')}</div>
                                ))}
                                <div><span className="text-slate-400">Out:</span> {record.punchOut ? format(new Date(record.punchOut), 'HH:mm') : '--'}</div>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="w-1.5 h-1.5 bg-slate-200 rounded-full mx-auto" />
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
            <CheckCircle2 size={24} />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">Average Attendance</p>
            <p className="text-xl font-bold text-slate-900">92.4%</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-rose-50 text-rose-600 rounded-xl">
            <XCircle size={24} />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">Total Absents</p>
            <p className="text-xl font-bold text-slate-900">14 Days</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
            <AlertCircle size={24} />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">Late Comers</p>
            <p className="text-xl font-bold text-slate-900">8 Records</p>
          </div>
        </div>
      </div>
    </div>
  );
}
