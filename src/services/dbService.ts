import { User, Attendance, LeaveRequest, Payslip } from '../types';

// This service simulates a real database using LocalStorage
// It's designed to be easily replaced with Firebase or Supabase

const STORAGE_KEYS = {
  USERS: 'bharathr_users',
  ATTENDANCE: 'bharathr_attendance',
  LEAVES: 'bharathr_leaves',
  PAYSLIPS: 'bharathr_payslips',
  CURRENT_USER: 'bharathr_current_user'
};

const get = <T>(key: string): T[] => {
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : [];
};

const save = <T>(key: string, data: T[]) => {
  localStorage.setItem(key, JSON.stringify(data));
};

export const dbService = {
  // Auth
  getCurrentUser: (): User | null => {
    const data = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
    return data ? JSON.parse(data) : null;
  },
  setCurrentUser: (user: User | null) => {
    if (user) {
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    }
  },

  // Users
  getUsers: (companyId?: string): User[] => {
    const users = get<User>(STORAGE_KEYS.USERS);
    return companyId ? users.filter(u => u.companyId === companyId) : users;
  },
  addUser: (user: User) => {
    const users = get<User>(STORAGE_KEYS.USERS);
    users.push(user);
    save(STORAGE_KEYS.USERS, users);
  },
  updateUser: (user: User) => {
    const users = get<User>(STORAGE_KEYS.USERS);
    const index = users.findIndex(u => u.id === user.id);
    if (index !== -1) {
      users[index] = user;
      save(STORAGE_KEYS.USERS, users);
    }
  },
  deleteUser: (id: string) => {
    const users = get<User>(STORAGE_KEYS.USERS);
    save(STORAGE_KEYS.USERS, users.filter(u => u.id !== id));
  },

  // Attendance
  getAttendance: (userId?: string): Attendance[] => {
    const all = get<Attendance>(STORAGE_KEYS.ATTENDANCE);
    return userId ? all.filter(a => a.userId === userId) : all;
  },
  addAttendance: (attendance: Attendance) => {
    const all = get<Attendance>(STORAGE_KEYS.ATTENDANCE);
    all.push(attendance);
    save(STORAGE_KEYS.ATTENDANCE, all);
  },
  updateAttendance: (attendance: Attendance) => {
    const all = get<Attendance>(STORAGE_KEYS.ATTENDANCE);
    const index = all.findIndex(a => a.id === attendance.id);
    if (index !== -1) {
      all[index] = attendance;
      save(STORAGE_KEYS.ATTENDANCE, all);
    }
  },

  // Leaves
  getLeaves: (userId?: string): LeaveRequest[] => {
    const all = get<LeaveRequest>(STORAGE_KEYS.LEAVES);
    return userId ? all.filter(l => l.userId === userId) : all;
  },
  addLeave: (leave: LeaveRequest) => {
    const all = get<LeaveRequest>(STORAGE_KEYS.LEAVES);
    all.push(leave);
    save(STORAGE_KEYS.LEAVES, all);
  },
  updateLeave: (leave: LeaveRequest) => {
    const all = get<LeaveRequest>(STORAGE_KEYS.LEAVES);
    const index = all.findIndex(l => l.id === leave.id);
    if (index !== -1) {
      all[index] = leave;
      save(STORAGE_KEYS.LEAVES, all);
    }
  },

  // Payslips
  getPayslips: (userId?: string): Payslip[] => {
    const all = get<Payslip>(STORAGE_KEYS.PAYSLIPS);
    return userId ? all.filter(p => p.userId === userId) : all;
  },
  addPayslip: (payslip: Payslip) => {
    const all = get<Payslip>(STORAGE_KEYS.PAYSLIPS);
    all.push(payslip);
    save(STORAGE_KEYS.PAYSLIPS, all);
  }
};

// Initialize with some mock data if empty
if (dbService.getUsers().length === 0) {
  const admin: User = {
    id: 'admin-1',
    email: 'admin@bharathr.com',
    role: 'admin',
    name: 'HR Admin',
    department: 'HR',
    joiningDate: '2023-01-01',
    salary: 80000
  };
  const employee: User = {
    id: 'emp-1',
    email: 'employee@bharathr.com',
    role: 'employee',
    name: 'Samyak Jain',
    department: 'Engineering',
    joiningDate: '2023-06-01',
    salary: 60000
  };
  dbService.addUser(admin);
  dbService.addUser(employee);
}
