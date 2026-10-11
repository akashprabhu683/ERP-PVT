export type UserRole = 'SUPERADMIN' | 'PRINCIPAL' | 'HOD' | 'FACULTY';

export type MembershipStatus = 'APPROVED' | 'PENDING' | 'REJECTED';

export interface User {
  id: string;
  staffId: string; // e.g. ADM001, HOD001, FAC001, CC001
  password?: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  isCC: boolean;
  ccClassId?: string; // Assigned class e.g. 'CSE III-A'
  departmentId: string; // Home department id
  departmentName: string; // Home department name
  age?: number;
  designation: string;
  qualification: string;
  membershipStatus: MembershipStatus;
  rejectionReason?: string;
  avatarUrl?: string;
  officeRoom?: string;
  consultationHours?: string;
  specialization?: string;
  createdAt: string;
}

export interface RegistrationPayload {
  fullName: string;
  staffId: string;
  email: string;
  phone: string;
  role: 'FACULTY' | 'HOD'; // Principal/Admin cannot be registered publicly
  departmentId: string;
  departmentName: string;
  age: number;
  designation: string;
  qualification: string;
  password: string;
}

export interface AuthState {
  currentUser: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}
