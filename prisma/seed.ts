/**
 * =============================================================================
 * PRISMA DATABASE SEED — Phase 1 PostgreSQL Foundation
 * Idempotent: safe to run multiple times.  No duplicates created.
 * Password for all dev accounts: Password@123
 * =============================================================================
 */

import { PrismaClient, SystemRole, MembershipStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const DEFAULT_PASSWORD = 'Password@123';
const HASH = bcrypt.hashSync(DEFAULT_PASSWORD, 10);

async function main() {
  console.log('🌱 Starting Phase 1 seed...');

  // ── 1. Departments ──────────────────────────────────────────────────────────
  const departments = [
    { id: 'dept-cse',  name: 'Computer Science & Engineering',     code: 'CSE',         deptCode: '104', icon: 'laptop-outline',        color: '#3B82F6' },
    { id: 'dept-it',   name: 'Information Technology',             code: 'IT',          deptCode: '205', icon: 'globe-outline',          color: '#8B5CF6' },
    { id: 'dept-ece',  name: 'Electronics & Communication',        code: 'ECE',         deptCode: '106', icon: 'hardware-chip-outline',  color: '#EC4899' },
    { id: 'dept-eee',  name: 'Electrical & Electronics',           code: 'EEE',         deptCode: '105', icon: 'flash-outline',          color: '#EAB308' },
    { id: 'dept-aiml', name: 'Artificial Intelligence & ML',       code: 'AIML',        deptCode: '243', icon: 'bulb-outline',           color: '#06B6D4' },
    { id: 'dept-aids', name: 'Artificial Intelligence & DS',       code: 'AIDS',        deptCode: '244', icon: 'analytics-outline',      color: '#14B8A6' },
    { id: 'dept-eni',  name: 'Electronics & Instrumentation',      code: 'E&I',         deptCode: '107', icon: 'speedometer-outline',    color: '#6366F1' },
    { id: 'dept-mech', name: 'Mechanical Engineering',             code: 'MECH',        deptCode: '114', icon: 'cog-outline',            color: '#F59E0B' },
    { id: 'dept-civil',name: 'Civil Engineering',                  code: 'CIVIL',       deptCode: '103', icon: 'construct-outline',      color: '#10B981' },
    { id: 'dept-aero', name: 'Aeronautical Engineering',           code: 'AERONAUTICAL',deptCode: '101', icon: 'airplane-outline',       color: '#64748B' },
  ];

  for (const dept of departments) {
    await prisma.department.upsert({
      where: { id: dept.id },
      update: { name: dept.name, code: dept.code, deptCode: dept.deptCode, icon: dept.icon, color: dept.color },
      create: dept,
    });
  }
  console.log(`  ✓ ${departments.length} departments upserted`);

  // ── 2. Staff Accounts ───────────────────────────────────────────────────────
  // Upsert by staffId (the human-readable institutional ID).
  // Each account also gets an approved DepartmentMembership so the
  // existing auth middleware's membershipStatus check succeeds.

  type AccountSeed = {
    id: string;
    staffId: string;
    fullName: string;
    email: string;
    phone: string;
    systemRole: SystemRole;
    homeDepartmentId: string | null;
    designation: string;
    qualification: string;
    membershipStatus: MembershipStatus;
  };

  const accounts: AccountSeed[] = [
    {
      id: 'user-principal-001',
      staffId: 'ADM001',
      fullName: 'Dr. S. Rajendra Prasad',
      email: 'principal@university.edu',
      phone: '+91 94440 12345',
      systemRole: 'PRINCIPAL',
      homeDepartmentId: null,
      designation: 'Principal & Chief Academic Officer',
      qualification: 'Ph.D in Systems Engineering',
      membershipStatus: 'APPROVED',
    },
    {
      id: 'user-hod-cse-001',
      staffId: 'HOD001',
      fullName: 'Dr. K. Meenakshi',
      email: 'hod.cse@university.edu',
      phone: '+91 98401 23456',
      systemRole: 'HOD',
      homeDepartmentId: 'dept-cse',
      designation: 'Professor & Head of Department',
      qualification: 'Ph.D in Computer Science & Engineering',
      membershipStatus: 'APPROVED',
    },
    {
      id: 'user-faculty-001',
      staffId: 'FAC001',
      fullName: 'Prof. S. Arun Kumar',
      email: 'arun.kumar@university.edu',
      phone: '+91 97890 34567',
      systemRole: 'FACULTY',
      homeDepartmentId: 'dept-cse',
      designation: 'Assistant Professor (Senior Grade)',
      qualification: 'M.E., Ph.D (Pursuing)',
      membershipStatus: 'APPROVED',
    },
    {
      id: 'user-cc-001',
      staffId: 'CC001',
      fullName: 'Prof. T. Priya',
      email: 'priya.t@university.edu',
      phone: '+91 98765 43210',
      systemRole: 'FACULTY',
      homeDepartmentId: 'dept-cse',
      designation: 'Associate Professor',
      qualification: 'M.Tech, Ph.D in Computer Science',
      membershipStatus: 'APPROVED',
    },
    {
      id: 'user-pending-001',
      staffId: 'PENDING001',
      fullName: 'Dr. V. Anand',
      email: 'anand.v@university.edu',
      phone: '+91 99999 11111',
      systemRole: 'FACULTY',
      homeDepartmentId: 'dept-cse',
      designation: 'Assistant Professor',
      qualification: 'Ph.D in AI',
      membershipStatus: 'PENDING',
    },
  ];

  for (const acc of accounts) {
    await prisma.staffAccount.upsert({
      where: { staffId: acc.staffId },
      update: {
        fullName: acc.fullName,
        email: acc.email,
        phone: acc.phone,
        passwordHash: HASH,
        systemRole: acc.systemRole,
        homeDepartmentId: acc.homeDepartmentId,
        designation: acc.designation,
        qualification: acc.qualification,
        isActive: true,
      },
      create: {
        staffId: acc.staffId,
        fullName: acc.fullName,
        email: acc.email,
        phone: acc.phone,
        passwordHash: HASH,
        systemRole: acc.systemRole,
        homeDepartmentId: acc.homeDepartmentId,
        designation: acc.designation,
        qualification: acc.qualification,
        isActive: true,
      },
    });

    // Upsert a DepartmentMembership for non-Principal accounts
    if (acc.homeDepartmentId) {
      const dbStaff = await prisma.staffAccount.findUnique({ where: { staffId: acc.staffId } });
      if (dbStaff) {
        const memId = `mem-${acc.staffId.toLowerCase()}-dept`;
        const existing = await prisma.departmentMembership.findFirst({
          where: { staffId: dbStaff.id, departmentId: acc.homeDepartmentId },
        });
        if (!existing) {
          await prisma.departmentMembership.create({
            data: {
              staffId: dbStaff.id,
              departmentId: acc.homeDepartmentId,
              status: acc.membershipStatus,
            },
          });
        } else if (existing.status !== acc.membershipStatus) {
          await prisma.departmentMembership.update({
            where: { id: existing.id },
            data: { status: acc.membershipStatus },
          });
        }
      }
    }
  }
  console.log(`  ✓ ${accounts.length} staff accounts upserted`);

  // ── 3. Summary ──────────────────────────────────────────────────────────────
  const staffCount = await prisma.staffAccount.count();
  const deptCount  = await prisma.department.count();
  console.log(`\n✅ Seed complete.  DB now has ${deptCount} departments, ${staffCount} staff accounts.`);
  console.log('   Default password for all dev accounts: Password@123');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
