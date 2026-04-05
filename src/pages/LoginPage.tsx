import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Briefcase, Mail, Lock, ArrowRight, Shield, User as UserIcon, Building2 } from 'lucide-react';
import { dbService } from '../services/dbService';
import { User } from '../types';

interface LoginPageProps {
  onLogin: (user: User) => void;
}

export default function LoginPage({ onLogin }: LoginPageProps) {
  const [loginType, setLoginType] = useState<'admin' | 'employee'>('employee');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [error, setError] = useState('');
  const [isVerificationPending, setIsVerificationPending] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');
  const [pendingAdmin, setPendingAdmin] = useState<User | null>(null);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const users = dbService.getUsers();
    
    if (loginType === 'admin') {
      let user = users.find(u => u.email?.toLowerCase() === email.toLowerCase() && u.role === 'admin');
      if (user) {
        if (!user.isVerified) {
          setPendingAdmin(user);
          setIsVerificationPending(true);
          return;
        }
        if (companyName) {
          user.companyName = companyName;
          dbService.updateUser(user);
        }
        onLogin(user);
      } else {
        if (!companyName) {
          setError('Company Name is required for new Admin registration.');
          return;
        }
        const newCompanyId = 'comp-' + Date.now();
        const newAdmin: User = {
          id: 'admin-' + Date.now(),
          email: email.toLowerCase(),
          password: password,
          role: 'admin',
          name: 'HR Admin',
          companyName: companyName,
          companyId: newCompanyId,
          isVerified: false,
        };
        dbService.addUser(newAdmin);
        setPendingAdmin(newAdmin);
        setIsVerificationPending(true);
      }
    } else {
      // Employee login
      let user = users.find(u => u.username?.toLowerCase() === username.toLowerCase() && u.role === 'employee');
      if (user) {
        onLogin(user);
      } else {
        // Auto-create employee
        const newEmployee: User = {
          id: 'emp-' + Date.now(),
          username: username.toLowerCase(),
          password: password,
          role: 'employee',
          name: username, // Use username as name initially
          department: 'Unassigned',
        };
        dbService.addUser(newEmployee);
        onLogin(newEmployee);
      }
    }
  };

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    if (verificationCode === '123456') {
      if (pendingAdmin) {
        pendingAdmin.isVerified = true;
        dbService.updateUser(pendingAdmin);
        onLogin(pendingAdmin);
      }
    } else {
      setError('Invalid verification code. Use 123456 for this demo.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-3xl shadow-xl shadow-slate-200 border border-slate-100 overflow-hidden"
        >
          {isVerificationPending ? (
            <div className="p-8">
              <h2 className="text-xl font-bold text-slate-900 mb-4">Verify your email</h2>
              <p className="text-slate-500 text-sm mb-6">We've sent a verification code to {pendingAdmin?.email}. (For this demo, enter 123456)</p>
              <form onSubmit={handleVerify} className="space-y-4">
                <input
                  type="text"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value)}
                  placeholder="Enter 6-digit code"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all outline-none"
                  required
                />
                {error && <p className="text-red-500 text-xs">{error}</p>}
                <button type="submit" className="w-full bg-indigo-600 text-white py-3 rounded-xl font-semibold">Verify</button>
              </form>
            </div>
          ) : (
            <>
              <div className="flex border-b border-slate-100">
                <button
                  onClick={() => { setLoginType('employee'); setError(''); }}
                  className={`flex-1 py-4 text-sm font-bold flex items-center justify-center gap-2 transition-colors ${
                    loginType === 'employee' ? 'bg-indigo-50 text-indigo-700 border-b-2 border-indigo-600' : 'text-slate-500 hover:bg-slate-50'
                  }`}
                >
                  <UserIcon size={18} />
                  Employee Login
                </button>
                <button
                  onClick={() => { setLoginType('admin'); setError(''); }}
                  className={`flex-1 py-4 text-sm font-bold flex items-center justify-center gap-2 transition-colors ${
                    loginType === 'admin' ? 'bg-indigo-50 text-indigo-700 border-b-2 border-indigo-600' : 'text-slate-500 hover:bg-slate-50'
                  }`}
                >
                  <Shield size={18} />
                  Admin / HR Login
                </button>
              </div>

              <div className="p-8">
                <div className="flex flex-col items-center mb-8">
                  <div className="w-14 h-14 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-indigo-200 mb-4">
                    <Briefcase size={32} />
                  </div>
                  <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                    {loginType === 'admin' ? 'Company Portal' : 'Employee Portal'}
                  </h1>
                  <p className="text-slate-500 text-sm mt-1 text-center">
                    {loginType === 'admin' ? 'Manage your workforce and payroll' : 'Access your attendance and payslips'}
                  </p>
                </div>

                <form onSubmit={handleLogin} className="space-y-4">
                  <AnimatePresence mode="wait">
                    {loginType === 'admin' && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden"
                      >
                        <label className="block text-sm font-medium text-slate-700 mb-1">Company Name</label>
                        <div className="relative mb-4">
                          <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                          <input
                            type="text"
                            value={companyName}
                            onChange={(e) => setCompanyName(e.target.value)}
                            placeholder="e.g. Acme Corp"
                            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all outline-none"
                            required={loginType === 'admin'}
                          />
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {loginType === 'admin' ? (
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">Email Address</label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="name@company.com"
                          className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all outline-none"
                          required
                        />
                      </div>
                    </div>
                  ) : (
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">Username</label>
                      <div className="relative">
                        <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                        <input
                          type="text"
                          value={username}
                          onChange={(e) => setUsername(e.target.value)}
                          placeholder="e.g. keshav"
                          className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all outline-none"
                          required
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                      <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all outline-none"
                        required
                      />
                    </div>
                  </div>

                  {error && (
                    <motion.p 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="text-red-500 text-xs font-medium bg-red-50 p-3 rounded-lg border border-red-100"
                    >
                      {error}
                    </motion.p>
                  )}

                  <button
                    type="submit"
                    className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 rounded-xl shadow-lg shadow-indigo-100 transition-all flex items-center justify-center gap-2 group mt-2"
                  >
                    {loginType === 'admin' ? 'Enter Admin Portal' : 'Sign In'}
                    <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                  </button>
                </form>
              </div>
            </>
          )}
        </motion.div>

        <p className="text-center text-slate-400 text-xs mt-8">
          &copy; {new Date().getFullYear()} HRMS SaaS. Built for Indian Compliance.
        </p>
      </div>
    </div>
  );
}
