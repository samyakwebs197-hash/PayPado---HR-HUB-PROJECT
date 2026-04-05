import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'motion/react';
import { 
  Clock, 
  Calendar, 
  FileText, 
  CreditCard, 
  CheckCircle2, 
  XCircle,
  ArrowRight,
  Download,
  AlertCircle,
  Briefcase,
  MapPin,
  User as UserLucideIcon
} from 'lucide-react';
import { dbService } from '../services/dbService';
import { User, Attendance } from '../types';

export default function EmployeeDashboard({ user: propUser, userId }: { user?: User, userId?: string }) {
  const user = propUser || dbService.getUsers().find(u => u.id === userId);
  
  if (!user) {
    return <div>User not found</div>;
  }

  const [attendance, setAttendance] = useState<Attendance[]>(dbService.getAttendance(user.id));
  const [isPunchedIn, setIsPunchedIn] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [locationError, setLocationError] = useState<string | null>(null);
  const [isPunching, setIsPunching] = useState(false);
  const [isPinging, setIsPinging] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    const today = new Date().toISOString().split('T')[0];
    const todayAttendance = [...attendance].reverse().find(a => a.date === today);
    setIsPunchedIn(!!todayAttendance && !todayAttendance.punchOut);
    return () => clearInterval(timer);
  }, [attendance]);

  const handlePunch = () => {
    setLocationError(null);
    setIsPunching(true);

    const today = new Date().toISOString().split('T')[0];
    const now = new Date().toISOString();
    const todayAttendance = [...attendance].reverse().find(a => a.date === today);

    const processPunch = async (coords?: { lat: number, lng: number }) => {
      let address: string | undefined = undefined;
      
      if (coords) {
        try {
          const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${coords.lat}&lon=${coords.lng}`);
          const data = await response.json();
          if (data && data.display_name) {
            address = data.display_name;
          }
        } catch (error) {
          console.error("Error fetching address:", error);
        }
      }

      const locationData = coords ? { ...coords, address } : undefined;

      if (!isPunchedIn) {
        const newAttendance: Attendance = {
          id: Math.random().toString(36).substr(2, 9),
          userId: user.id,
          date: today,
          punchIn: now,
          status: 'present',
          punchInLocation: locationData
        };
        dbService.addAttendance(newAttendance);
        setAttendance([...attendance, newAttendance]);
      } else if (todayAttendance) {
        const updated = { ...todayAttendance, punchOut: now, punchOutLocation: locationData };
        dbService.updateAttendance(updated);
        setAttendance(attendance.map(a => a.id === updated.id ? updated : a));
      }
      setIsPunching(false);
    };

    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          processPunch({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        (error) => {
          console.error("Error getting location:", error);
          setLocationError("Location access is required for attendance tracking. Please enable it in your browser settings.");
          setIsPunching(false);
        },
        { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }
      );
    } else {
      setLocationError("Geolocation is not supported by your browser.");
      setIsPunching(false);
    }
  };

  const pingLocation = async () => {
    if (!isPunchedIn) return;
    const today = new Date().toISOString().split('T')[0];
    const currentAttendance = dbService.getAttendance(user.id);
    const todayAttendance = [...currentAttendance].reverse().find(a => a.date === today);
    if (!todayAttendance || todayAttendance.punchOut) return;

    setIsPinging(true);
    setLocationError(null);

    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const coords = { lat: position.coords.latitude, lng: position.coords.longitude };
          let address: string | undefined = undefined;
          try {
            const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${coords.lat}&lon=${coords.lng}`);
            const data = await response.json();
            if (data && data.display_name) {
              address = data.display_name;
            }
          } catch (error) {
            console.error("Error fetching address:", error);
          }
          
          const newPing = { timestamp: new Date().toISOString(), ...coords, address };
          const updated = { 
            ...todayAttendance, 
            locationPings: [...(todayAttendance.locationPings || []), newPing] 
          };
          dbService.updateAttendance(updated);
          setAttendance(prev => prev.map(a => a.id === updated.id ? updated : a));
          setIsPinging(false);
        },
        (error) => {
          console.error("Error getting location:", error);
          setLocationError("Failed to get current location. Please check permissions.");
          setIsPinging(false);
        },
        { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }
      );
    } else {
      setLocationError("Geolocation is not supported by your browser.");
      setIsPinging(false);
    }
  };

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isPunchedIn) {
      // Auto ping every 5 minutes (300000 ms)
      interval = setInterval(() => {
        pingLocation();
      }, 300000);
    }
    return () => clearInterval(interval);
  }, [isPunchedIn, attendance]);

  const stats = useMemo(() => {
    const presentDays = attendance.filter(a => a.status === 'present').length;
    const leaveBalance = 12; // Mock balance
    const recentPayslip = dbService.getPayslips(user.id)[0];

    return [
      { title: 'Attendance %', value: '94%', icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50' },
      { title: 'Leave Balance', value: leaveBalance, icon: Calendar, color: 'text-indigo-600', bg: 'bg-indigo-50' },
      { title: 'Last Salary', value: recentPayslip ? `₹${recentPayslip.netSalary.toLocaleString()}` : '₹0', icon: CreditCard, color: 'text-rose-600', bg: 'bg-rose-50' },
    ];
  }, [attendance, user.id]);

  return (
    <div className="space-y-8">
      <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-xl shadow-slate-200/50 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-50 rounded-full -translate-y-1/2 translate-x-1/2 -z-10" />
        <div className="flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="flex items-center gap-6">
            <div className="w-20 h-20 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-indigo-200">
              <UserLucideIcon size={40} />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Namaste, {user.name}!</h1>
              <p className="text-slate-500 font-medium">Have a productive day at {user.department}.</p>
            </div>
          </div>
          <div className="flex flex-col items-center md:items-end gap-2">
            <p className="text-4xl font-mono font-bold text-slate-900 tracking-tighter">
              {currentTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </p>
            <p className="text-sm font-semibold text-slate-400 uppercase tracking-widest">
              {currentTime.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })}
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-4">
          <div className="flex flex-wrap gap-4">
            <button
              onClick={handlePunch}
              disabled={isPunching}
              className={`px-8 py-4 rounded-2xl font-bold text-lg shadow-lg transition-all flex items-center gap-3 disabled:opacity-70 disabled:cursor-not-allowed ${
                isPunchedIn 
                  ? 'bg-rose-500 hover:bg-rose-600 text-white shadow-rose-100' 
                  : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-100'
              }`}
            >
              <Clock size={24} className={isPunching ? 'animate-spin' : ''} />
              {isPunching ? 'Processing...' : isPunchedIn ? 'Punch Out' : 'Punch In'}
            </button>
            {isPunchedIn && (
              <button 
                onClick={pingLocation}
                disabled={isPinging}
                className="px-8 py-4 bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-100 shadow-lg rounded-2xl font-bold text-lg transition-all flex items-center gap-3 disabled:opacity-70 disabled:cursor-not-allowed"
              >
                <MapPin size={24} className={isPinging ? 'animate-bounce' : ''} />
                {isPinging ? 'Recording...' : 'Record Current Location'}
              </button>
            )}
            <button className="px-8 py-4 bg-white border border-slate-200 rounded-2xl font-bold text-lg text-slate-700 hover:bg-slate-50 transition-all flex items-center gap-3">
              <Calendar size={24} />
              View Calendar
            </button>
          </div>
          {locationError && (
            <motion.div 
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-2 text-rose-600 bg-rose-50 p-3 rounded-xl border border-rose-100 max-w-fit"
            >
              <AlertCircle size={18} />
              <span className="text-sm font-medium">{locationError}</span>
            </motion.div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {stats.map((stat, idx) => (
          <motion.div
            key={idx}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: idx * 0.1 }}
            className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-5"
          >
            <div className={`p-4 rounded-xl ${stat.bg} ${stat.color}`}>
              <stat.icon size={28} />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">{stat.title}</p>
              <p className="text-2xl font-bold text-slate-900">{stat.value}</p>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white p-8 rounded-2xl border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-lg font-bold text-slate-900">Recent Attendance</h3>
            <button className="text-sm font-bold text-indigo-600 hover:underline">View History</button>
          </div>
          <div className="space-y-4">
            {attendance.slice(-5).reverse().map((a, idx) => (
              <div key={idx} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center text-slate-400 border border-slate-100">
                    <Clock size={18} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <p className="text-sm font-bold text-slate-900">{new Date(a.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</p>
                    </div>
                    <div className="flex flex-col gap-1.5 mt-1">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-medium w-6">In:</span> 
                        <span>{a.punchIn ? new Date(a.punchIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--'}</span>
                        {a.punchInLocation && (
                          <a 
                            href={`https://www.google.com/maps?q=${a.punchInLocation.lat},${a.punchInLocation.lng}`} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="flex items-center gap-1 text-emerald-600 hover:text-emerald-700 transition-colors bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-100"
                            title="View Location on Map"
                          >
                            <MapPin size={10} className="shrink-0" />
                            <span className="text-[10px] leading-tight line-clamp-2">{a.punchInLocation.address || 'Location verified'}</span>
                          </a>
                        )}
                      </div>
                      {a.locationPings && a.locationPings.map((ping, pIdx) => (
                        <div key={pIdx} className="flex items-center gap-2 text-xs text-slate-500">
                          <span className="font-medium w-6">Ping:</span> 
                          <span>{new Date(ping.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          <a 
                            href={`https://www.google.com/maps?q=${ping.lat},${ping.lng}`} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="flex items-center gap-1 text-indigo-600 hover:text-indigo-700 transition-colors bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-100"
                            title="View Location on Map"
                          >
                            <MapPin size={10} className="shrink-0" />
                            <span className="text-[10px] leading-tight line-clamp-2">{ping.address || 'Location verified'}</span>
                          </a>
                        </div>
                      ))}
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-medium w-6">Out:</span> 
                        <span>{a.punchOut ? new Date(a.punchOut).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--'}</span>
                        {a.punchOutLocation && (
                          <a 
                            href={`https://www.google.com/maps?q=${a.punchOutLocation.lat},${a.punchOutLocation.lng}`} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="flex items-center gap-1 text-emerald-600 hover:text-emerald-700 transition-colors bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-100"
                            title="View Location on Map"
                          >
                            <MapPin size={10} className="shrink-0" />
                            <span className="text-[10px] leading-tight line-clamp-2">{a.punchOutLocation.address || 'Location verified'}</span>
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
                <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase ${a.status === 'present' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                  {a.status}
                </span>
              </div>
            ))}
            {attendance.length === 0 && (
              <div className="text-center py-10">
                <AlertCircle className="mx-auto text-slate-300 mb-2" size={40} />
                <p className="text-slate-500 text-sm">No attendance records found.</p>
              </div>
            )}
          </div>
        </div>

        <div className="bg-white p-8 rounded-2xl border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-lg font-bold text-slate-900">Recent Payslips</h3>
            <button className="text-sm font-bold text-indigo-600 hover:underline">View All</button>
          </div>
          <div className="space-y-4">
            {dbService.getPayslips(user.id).slice(0, 3).map((p, idx) => (
              <div key={idx} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center text-indigo-600 border border-slate-100">
                    <FileText size={18} />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900">{new Date(p.month + '-01').toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</p>
                    <p className="text-xs text-slate-500">Net Salary: ₹{p.netSalary.toLocaleString()}</p>
                  </div>
                </div>
                <button className="p-2 text-slate-400 hover:text-indigo-600 transition-colors">
                  <Download size={20} />
                </button>
              </div>
            ))}
            {dbService.getPayslips(user.id).length === 0 && (
              <div className="text-center py-10">
                <CreditCard className="mx-auto text-slate-300 mb-2" size={40} />
                <p className="text-slate-500 text-sm">No payslips generated yet.</p>
              </div>
            )}
          </div>
          <div className="mt-8 p-4 bg-indigo-50 rounded-xl border border-indigo-100 flex items-center gap-4">
            <AlertCircle className="text-indigo-600" size={24} />
            <p className="text-xs text-indigo-700 font-medium">Your next payroll cycle ends on 30th April. Ensure all leaves are applied by 25th.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function UserIcon({ size }: { size: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>;
}
