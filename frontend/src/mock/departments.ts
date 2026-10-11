export interface DepartmentItem {
  id: string;
  code: string;
  name: string;
  deptCode: string;
  color: string;
  icon: string;
}

export const MOCK_DEPARTMENTS: DepartmentItem[] = [
  {
    id: 'dept-cse',
    code: 'CSE',
    name: 'Computer Science & Engineering',
    deptCode: '104',
    color: '#1E3A8A',
    icon: 'laptop-outline',
  },
  {
    id: 'dept-ece',
    code: 'ECE',
    name: 'Electronics & Communication Engineering',
    deptCode: '106',
    color: '#0284C7',
    icon: 'hardware-chip-outline',
  },
  {
    id: 'dept-it',
    code: 'IT',
    name: 'Information Technology',
    deptCode: '205',
    color: '#7C3AED',
    icon: 'globe-outline',
  },
  {
    id: 'dept-eee',
    code: 'EEE',
    name: 'Electrical & Electronics Engineering',
    deptCode: '105',
    color: '#D97706',
    icon: 'flash-outline',
  },
  {
    id: 'dept-mech',
    code: 'MECH',
    name: 'Mechanical Engineering',
    deptCode: '114',
    color: '#DC2626',
    icon: 'construct-outline',
  },
];
