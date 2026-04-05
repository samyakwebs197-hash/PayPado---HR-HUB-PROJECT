import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  FileText, 
  Plus, 
  Check, 
  X, 
  Clock, 
  Calendar, 
  AlertCircle, 
  Search, 
  Filter,
  CheckCircle2,
  XCircle,
  MessageSquare
} from 'lucide-react';
import { format } from 'date-fns';
import { dbService } from '../services/dbService';
import { LeaveRequest, User } from '../types';

export default function LeaveManagement({ userId, user }: { userId?: string, user?: User }) {
  const allUsers = dbService.getUsers(user?.companyId);
  const [leaves, setLeaves] = useState<LeaveRequest[]>(
    dbService.getLeaves(userId).filter(l => allUsers.some(u => u.id === l.userId))
  );
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');

  const filteredLeaves = useMemo(() => {
    let filtered = leaves;
    if (filterStatus !== 'all') {
      filtered = filtered.filter(l => l.status === filterStatus);
    }
    if (searchTerm) {
      filtered = filtered.filter(l => l.userName.toLowerCase().includes(searchTerm.toLowerCase()));
    }
    return filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [leaves, filterStatus, searchTerm]);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const currentUser = dbService.getCurrentUser();
    if (!currentUser) return;

    const newLeave: LeaveRequest = {
      id: Math.random().toString(36).substr(2, 9),
      userId: currentUser.id,
      userName: currentUser.name,
      type: formData.get('type') as any,
      startDate: formData.get('startDate') as string,
      endDate: formData.get('endDate') as string,
      reason: formData.get('reason') as string,
      status: 'pending',
      createdAt: new Date().toISOString()
    };

    dbService.addLeave(newLeave);
    setLeaves([...leaves, newLeave]);
    setIsModalOpen(false);
  };

  const handleStatusChange = (id: string, status: 'approved' | 'rejected') => {
    const leave = leaves.find(l => l.id === id);
    if (leave) {
      const updated = { ...leave, status };
      dbService.updateLeave(updated);
      setLeaves(leaves.map(l => l.id === id ? updated : l));
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {userId ? 'My Leave Requests' : 'Leave Management'}
          </h1>
          <p className="text-slate-500">Manage time-off requests and balances.</p>
        </div>
        {userId && (
          <button 
            onClick={() => setIsModalOpen(true)}
            className="px-6 py-3 bg-indigo-600 text-white rounded-2xl text-sm font-bold hover:bg-indigo-700 shadow-lg shadow-indigo-100 transition-all flex items-center gap-2"
          >
            <Plus size={20} />
            Apply for Leave
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { title: 'Total Requests', value: leaves.length, icon: FileText, color: 'text-indigo-600', bg: 'bg-indigo-50' },
          { title: 'Approved', value: leaves.filter(l => l.status === 'approved').length, icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { title: 'Pending', value: leaves.filter(l => l.status === 'pending').length, icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50' },
          { title: 'Rejected', value: leaves.filter(l => l.status === 'rejected').length, icon: XCircle, color: 'text-rose-600', bg: 'bg-rose-50' },
        ].map((stat, idx) => (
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

      <div className="bg-white rounded-3xl border border-slate-100 shadow-xl shadow-slate-200/50 overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center gap-4 bg-slate-50/50">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Search by name..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter size={18} className="text-slate-400" />
            <select 
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as any)}
              className="px-4 py-2 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm font-medium"
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {filteredLeaves.map((leave) => (
            <div key={leave.id} className="p-6 hover:bg-slate-50/50 transition-colors group">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex items-start gap-4">
                  <div className={`p-3 rounded-2xl ${
                    leave.type === 'sick' ? 'bg-rose-50 text-rose-600' : 
                    leave.type === 'casual' ? 'bg-indigo-50 text-indigo-600' : 
                    'bg-emerald-50 text-emerald-600'
                  }`}>
                    <Calendar size={24} />
                  </div>
                  <div>
                    <div className="flex items-center gap-3 mb-1">
                      <h4 className="text-lg font-bold text-slate-900">{leave.userName}</h4>
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        leave.status === 'approved' ? 'bg-emerald-100 text-emerald-700' : 
                        leave.status === 'rejected' ? 'bg-rose-100 text-rose-700' : 
                        'bg-amber-100 text-amber-700'
                      }`}>
                        {leave.status}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-slate-600 flex items-center gap-2">
                      <span className="capitalize">{leave.type} Leave</span>
                      <span className="w-1 h-1 bg-slate-300 rounded-full" />
                      <span>{format(new Date(leave.startDate), 'dd MMM')} - {format(new Date(leave.endDate), 'dd MMM yyyy')}</span>
                    </p>
                    <div className="mt-3 flex items-center gap-2 text-slate-500">
                      <MessageSquare size={14} />
                      <p className="text-xs italic">"{leave.reason}"</p>
                    </div>
                  </div>
                </div>

                {!userId && leave.status === 'pending' && (
                  <div className="flex items-center gap-3">
                    <button 
                      onClick={() => handleStatusChange(leave.id, 'rejected')}
                      className="px-4 py-2 text-rose-600 font-bold text-sm hover:bg-rose-50 rounded-xl transition-colors flex items-center gap-2"
                    >
                      <X size={18} />
                      Reject
                    </button>
                    <button 
                      onClick={() => handleStatusChange(leave.id, 'approved')}
                      className="px-6 py-2 bg-emerald-600 text-white font-bold text-sm hover:bg-emerald-700 rounded-xl shadow-lg shadow-emerald-100 transition-all flex items-center gap-2"
                    >
                      <Check size={18} />
                      Approve
                    </button>
                  </div>
                )}

                <div className="text-right">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Requested On</p>
                  <p className="text-xs font-bold text-slate-600">{format(new Date(leave.createdAt), 'dd MMM, hh:mm a')}</p>
                </div>
              </div>
            </div>
          ))}
          {filteredLeaves.length === 0 && (
            <div className="text-center py-20">
              <FileText className="mx-auto text-slate-200 mb-4" size={64} />
              <p className="text-slate-500 font-medium">No leave requests found.</p>
            </div>
          )}
        </div>
      </div>

      {/* Apply Leave Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-indigo-600 text-white rounded-xl">
                    <Calendar size={24} />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900">Apply for Leave</h3>
                </div>
                <button onClick={() => setIsModalOpen(false)} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors">
                  <X size={24} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-8 space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-bold text-slate-700 mb-2">Leave Type</label>
                    <select name="type" required className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none appearance-none font-medium">
                      <option value="sick">Sick Leave</option>
                      <option value="casual">Casual Leave</option>
                      <option value="paid">Paid Leave</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">Start Date</label>
                    <input name="startDate" type="date" required className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none" />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">End Date</label>
                    <input name="endDate" type="date" required className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-bold text-slate-700 mb-2">Reason</label>
                    <textarea name="reason" required rows={3} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none resize-none" placeholder="Briefly explain the reason for leave..."></textarea>
                  </div>
                </div>

                <div className="pt-6 flex items-center justify-end gap-4">
                  <button type="button" onClick={() => setIsModalOpen(false)} className="px-6 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors">
                    Cancel
                  </button>
                  <button type="submit" className="px-8 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-bold hover:bg-indigo-700 shadow-lg shadow-indigo-100 transition-all">
                    Submit Request
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
