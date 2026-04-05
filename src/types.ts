export type Role = 'admin' | 'employee';

export interface User {
  id: string;
  email?: string;
  username?: string;
  password?: string;
  role: Role;
  name: string;
  companyName?: string;
  companyId?: string;
  department?: string;
  joiningDate?: string;
  salary?: number;
  isVerified?: boolean;
}

export interface Attendance {
  id: string;
  userId: string;
  date: string; // ISO date string
  punchIn: string; // ISO timestamp
  punchOut?: string; // ISO timestamp
  status: 'present' | 'absent' | 'half-day';
  punchInLocation?: {
    lat: number;
    lng: number;
    address?: string;
  };
  punchOutLocation?: {
    lat: number;
    lng: number;
    address?: string;
  };
  locationPings?: {
    timestamp: string;
    lat: number;
    lng: number;
    address?: string;
  }[];
}

export interface LeaveRequest {
  id: string;
  userId: string;
  userName: string;
  type: 'sick' | 'casual' | 'paid';
  startDate: string;
  endDate: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

export interface Payslip {
  id: string;
  userId: string;
  month: string; // e.g., "2024-03"
  basic: number;
  hra: number;
  pf: number;
  pt: number;
  netSalary: number;
  generatedAt: string;
}
