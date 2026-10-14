/**
 * =============================================================================
 * PRISMA STAFF REPOSITORY — Phase 1
 * PostgreSQL-backed staff lookup/creation.
 * This replaces the in-memory Map for auth-critical paths only.
 * All other domains still use repository.ts (in-memory) until Phase 2+.
 * =============================================================================
 */

import { prisma } from '../db/prisma';
import { SystemRole, MembershipStatus } from '@prisma/client';
import { inMemoryRepo, runWithFallback } from './dbRepository';
import { SeedStaff } from './seedData';

function toStaffRecordFromSeed(s: SeedStaff | null): StaffRecord | null {
  if (!s) return null;
  return {
    id: s.id,
    staffId: s.staffId,
    fullName: s.fullName,
    email: s.email,
    phone: s.phone,
    passwordHash: s.passwordHash,
    systemRole: s.systemRole as SystemRole,
    homeDepartmentId: s.homeDepartmentId,
    designation: s.designation,
    qualification: s.qualification,
    isCC: s.isCC,
    ccClassId: s.ccClassId,
    membershipStatus: s.membershipStatus,
  };
}

// The shape the rest of the server (auth.ts, middleware/auth.ts) already expects.
// Mirrors SeedStaff from seedData.ts so NO caller changes are needed.
export interface StaffRecord {
  id: string;
  staffId: string;
  fullName: string;
  email: string;
  phone: string;
  passwordHash: string;
  systemRole: SystemRole;
  homeDepartmentId?: string;
  designation: string;
  qualification: string;
  isCC: boolean;
  ccClassId?: string;
  membershipStatus: 'APPROVED' | 'PENDING' | 'REJECTED';
}

/**
 * Map a raw Prisma StaffAccount + its memberships into the StaffRecord shape
 * that auth.ts and middleware/auth.ts already consume.
 */
function toStaffRecord(
  raw: Awaited<ReturnType<typeof findRaw>>
): StaffRecord | null {
  if (!raw) return null;

  // Derive CC status from class_coordinator_assignments
  const ccAssignment = raw.ccAssignments.find((a) => a.isActive);
  const membership   = raw.memberships[0]; // most recent approved one

  let membershipStatus: 'APPROVED' | 'PENDING' | 'REJECTED' = 'PENDING';
  if (raw.systemRole === 'PRINCIPAL') {
    membershipStatus = 'APPROVED'; // Principal is always approved; no DepartmentMembership required
  } else if (membership) {
    membershipStatus = membership.status as 'APPROVED' | 'PENDING' | 'REJECTED';
  }

  return {
    id: raw.id,
    staffId: raw.staffId,
    fullName: raw.fullName,
    email: raw.email,
    phone: raw.phone,
    passwordHash: raw.passwordHash,
    systemRole: raw.systemRole,
    homeDepartmentId: raw.homeDepartmentId ?? undefined,
    designation: raw.designation,
    qualification: raw.qualification,
    isCC: !!ccAssignment,
    ccClassId: ccAssignment?.classId ?? undefined,
    membershipStatus,
  };
}

/** Internal Prisma query — shared by the two public finders below. */
async function findRaw(where: { id?: string; staffId?: string; email?: string }) {
  return prisma.staffAccount.findFirst({
    where: {
      isActive: true,
      OR: [
        where.id      ? { id: where.id }           : undefined,
        where.staffId ? { staffId: where.staffId }  : undefined,
        where.email   ? { email: where.email }       : undefined,
      ].filter(Boolean) as any,
    },
    include: {
      memberships: {
        orderBy: { createdAt: 'desc' },
        take: 1, // most recent membership record
      },
      ccAssignments: {
        where: { isActive: true },
        take: 1,
      },
    },
  });
}

// ── Public API (mirrors AppRepository methods used by auth.ts / middleware) ──

/**
 * Look up by the internal UUID (used by JWT middleware to refresh claims).
 */
export async function findStaffById(id: string): Promise<StaffRecord | null> {
  return runWithFallback(
    async () => toStaffRecord(await findRaw({ id })),
    async () => toStaffRecordFromSeed(await inMemoryRepo.findStaffById(id))
  );
}

/**
 * Look up by Staff ID string (e.g. FAC001) OR by email.
 * Case-insensitive, trims whitespace — matches existing in-memory behaviour.
 */
export async function findStaffByStaffId(staffIdOrEmail: string): Promise<StaffRecord | null> {
  const clean = staffIdOrEmail.trim();
  return runWithFallback(
    async () => {
      const raw = await prisma.staffAccount.findFirst({
        where: {
          isActive: true,
          OR: [
            { staffId: { equals: clean, mode: 'insensitive' } },
            { email:   { equals: clean, mode: 'insensitive' } },
          ],
        },
        include: {
          memberships: { orderBy: { createdAt: 'desc' }, take: 1 },
          ccAssignments: { where: { isActive: true }, take: 1 },
        },
      });
      return toStaffRecord(raw);
    },
    async () => {
      const s = await inMemoryRepo.findStaffByStaffId(clean);
      return toStaffRecordFromSeed(s);
    }
  );
}

/**
 * Create a new staff account (registration path).
 * Returns a StaffRecord so auth.ts needs zero changes.
 */
export async function createStaff(data: {
  id?: string;
  staffId: string;
  fullName: string;
  email: string;
  phone: string;
  passwordHash: string;
  systemRole: SystemRole;
  homeDepartmentId?: string;
  designation: string;
  qualification: string;
}): Promise<StaffRecord> {
  return runWithFallback(
    async () => {
      const created = await prisma.staffAccount.create({
        data: {
          ...(data.id ? { id: data.id as any } : {}),
          staffId:          data.staffId,
          fullName:         data.fullName,
          email:            data.email,
          phone:            data.phone,
          passwordHash:     data.passwordHash,
          systemRole:       data.systemRole,
          homeDepartmentId: data.homeDepartmentId ?? null,
          designation:      data.designation,
          qualification:    data.qualification,
          isActive:         true,
        },
        include: {
          memberships: { orderBy: { createdAt: 'desc' }, take: 1 },
          ccAssignments: { where: { isActive: true }, take: 1 },
        },
      });

      // Auto-create a PENDING DepartmentMembership when a dept is given
      if (data.homeDepartmentId) {
        await prisma.departmentMembership.create({
          data: {
            staffId:      created.id,
            departmentId: data.homeDepartmentId,
            status:       MembershipStatus.PENDING,
          },
        });
      }

      return toStaffRecord({ ...created, memberships: [], ccAssignments: [] })!;
    },
    async () => {
      const created = await inMemoryRepo.createStaff({
        id: data.id || `staff-${Date.now()}`,
        staffId: data.staffId,
        fullName: data.fullName,
        email: data.email,
        phone: data.phone,
        passwordHash: data.passwordHash,
        systemRole: data.systemRole as any,
        homeDepartmentId: data.homeDepartmentId,
        designation: data.designation,
        qualification: data.qualification,
        isCC: false,
        membershipStatus: 'PENDING',
      });
      return toStaffRecordFromSeed(created)!;
    }
  );
}
