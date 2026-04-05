import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { 
  CreditCard, 
  Download, 
  Search, 
  Filter, 
  IndianRupee, 
  FileText, 
  CheckCircle2, 
  AlertCircle,
  TrendingUp,
  Printer,
  ChevronRight
} from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay } from 'date-fns';
import { dbService } from '../services/dbService';
import { User, Payslip, Attendance } from '../types';

export default function PayrollPage({ userId, user }: { userId?: string, user?: User }) {
  const [selectedMonth, setSelectedMonth] = useState(format(new Date(), 'yyyy-MM'));
  const [searchTerm, setSearchTerm] = useState('');

  const allUsers = dbService.getUsers(user?.companyId);
  const allAttendance = dbService.getAttendance().filter(a => allUsers.some(u => u.id === a.userId));
  const allPayslips = dbService.getPayslips().filter(p => allUsers.some(u => u.id === p.userId));

  const calculatePayroll = (user: User, month: string) => {
    const basic = (user.salary || 0) * 0.5;
    const hra = (user.salary || 0) * 0.3;
    const pf = Math.min(basic * 0.12, 1800); // Standard PF cap
    const pt = 200; // Standard PT in many Indian states
    const netSalary = (user.salary || 0) - pf - pt;

    return { basic, hra, pf, pt, netSalary };
  };

  const filteredUsers = allUsers.filter(u => 
    userId ? u.id === userId : (searchTerm ? u.name.toLowerCase().includes(searchTerm.toLowerCase()) : true)
  );

  const stats = useMemo(() => {
    const totalCost = allUsers.reduce((acc, u) => acc + (u.salary || 0), 0);
    const processed = allPayslips.filter(p => p.month === selectedMonth).length;
    
    return [
      { title: 'Total Payroll Cost', value: `₹${(totalCost / 100000).toFixed(2)}L`, icon: IndianRupee, color: 'text-indigo-600', bg: 'bg-indigo-50' },
      { title: 'Processed Payslips', value: `${processed}/${allUsers.length}`, icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50' },
      { title: 'Next Payout Date', value: '30 Apr 2024', icon: CreditCard, color: 'text-rose-600', bg: 'bg-rose-50' },
    ];
  }, [allUsers, allPayslips, selectedMonth]);

  const handleGeneratePayslip = (user: User) => {
    const { basic, hra, pf, pt, netSalary } = calculatePayroll(user, selectedMonth);
    const newPayslip: Payslip = {
      id: Math.random().toString(36).substr(2, 9),
      userId: user.id,
      month: selectedMonth,
      basic,
      hra,
      pf,
      pt,
      netSalary,
      generatedAt: new Date().toISOString()
    };
    dbService.addPayslip(newPayslip);
    alert(`Payslip generated for ${user.name} for ${selectedMonth}`);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {userId ? 'My Payslips' : 'Payroll Management'}
          </h1>
          <p className="text-slate-500">Calculate salaries, deductions, and generate payslips.</p>
        </div>
        {!userId && (
          <div className="flex items-center gap-3">
            <button className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-2">
              <Download size={18} />
              Bulk Export
            </button>
            <button className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 shadow-lg shadow-indigo-100 transition-all flex items-center gap-2">
              <TrendingUp size={18} />
              Process All
            </button>
          </div>
        )}
      </div>

      {!userId && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {stats.map((stat, idx) => (
            <div key={idx} className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
              <div className={`p-3 rounded-xl ${stat.bg} ${stat.color}`}>
                <stat.icon size={24} />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-500">{stat.title}</p>
                <p className="text-xl font-bold text-slate-900">{stat.value}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="bg-white rounded-3xl border border-slate-100 shadow-xl shadow-slate-200/50 overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center gap-4 bg-slate-50/50">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Search employee..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
            />
          </div>
          <div className="flex items-center gap-2">
            <input 
              type="month" 
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="px-4 py-2 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm font-medium"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50/50 text-slate-500 text-xs font-bold uppercase tracking-wider">
                <th className="px-6 py-4">Employee</th>
                <th className="px-6 py-4">Gross Salary</th>
                <th className="px-6 py-4">Deductions (PF+PT)</th>
                <th className="px-6 py-4">Net Payout</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredUsers.map((user) => {
                const { pf, pt, netSalary } = calculatePayroll(user, selectedMonth);
                const payslip = allPayslips.find(p => p.userId === user.id && p.month === selectedMonth);
                
                return (
                  <tr key={user.id} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-slate-100 text-slate-600 rounded-lg flex items-center justify-center font-bold text-sm">
                          {user.name[0]}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-900">{user.name}</p>
                          <p className="text-xs text-slate-500">{user.department}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm font-medium text-slate-600">
                      ₹{user.salary?.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-sm font-medium text-rose-600">
                      -₹{(pf + pt).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-sm font-bold text-emerald-600">
                      ₹{netSalary.toLocaleString()}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${payslip ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                        {payslip ? 'Processed' : 'Pending'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      {payslip ? (
                        <div className="flex items-center justify-end gap-2">
                          <button className="p-2 text-slate-400 hover:text-indigo-600 transition-all" title="View Payslip">
                            <FileText size={18} />
                          </button>
                          <button className="p-2 text-slate-400 hover:text-indigo-600 transition-all" title="Print">
                            <Printer size={18} />
                          </button>
                        </div>
                      ) : (
                        !userId && (
                          <button 
                            onClick={() => handleGeneratePayslip(user)}
                            className="px-4 py-1.5 bg-indigo-50 text-indigo-600 text-xs font-bold rounded-lg hover:bg-indigo-100 transition-all"
                          >
                            Process
                          </button>
                        )
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-indigo-900 text-white p-8 rounded-3xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="max-w-xl">
            <h3 className="text-xl font-bold mb-2">Indian Compliance Checklist</h3>
            <p className="text-indigo-200 text-sm mb-6">Ensure your payroll follows the latest statutory requirements for PF, ESI, and Professional Tax.</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                'PF Contribution (12% of Basic)',
                'Professional Tax (Slab based)',
                'HRA Exemption (Section 10)',
                'Standard Deduction (₹50,000/yr)'
              ].map((item, idx) => (
                <div key={idx} className="flex items-center gap-2 text-xs font-medium text-indigo-100">
                  <CheckCircle2 size={14} className="text-emerald-400" />
                  {item}
                </div>
              ))}
            </div>
          </div>
          <button className="px-8 py-4 bg-white text-indigo-900 rounded-2xl font-bold hover:bg-indigo-50 transition-all flex items-center gap-3 shadow-xl">
            Download Compliance Guide
            <ChevronRight size={20} />
          </button>
        </div>
      </div>
    </div>
  );
}
