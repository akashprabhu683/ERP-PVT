/**
 * =============================================================================
 * ATTENDANCE LIFECYCLE & STATE TRANSITIONS DOMAIN ENGINE
 * =============================================================================
 */

export type AcademicStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'REJECTED'
  | 'RESUBMITTED'
  | 'ACCEPTED'
  | 'FINAL';

export const VALID_LIFECYCLE_TRANSITIONS: Record<AcademicStatus, AcademicStatus[]> = {
  DRAFT: ['SUBMITTED'],
  SUBMITTED: ['ACCEPTED', 'REJECTED'],
  REJECTED: ['RESUBMITTED'],
  RESUBMITTED: ['ACCEPTED', 'REJECTED'],
  ACCEPTED: ['FINAL'],
  FINAL: [], // Immutable terminal state
};

export const canTransitionLifecycle = (
  fromStatus: AcademicStatus,
  toStatus: AcademicStatus
): boolean => {
  const allowed = VALID_LIFECYCLE_TRANSITIONS[fromStatus] || [];
  return allowed.includes(toStatus);
};

export const assertCanTransitionLifecycle = (
  fromStatus: AcademicStatus,
  toStatus: AcademicStatus
): void => {
  if (fromStatus === 'FINAL') {
    throw new Error('Action Denied: Session is in FINAL status and is permanently immutable.');
  }

  if (!canTransitionLifecycle(fromStatus, toStatus)) {
    throw new Error(`Invalid lifecycle transition from ${fromStatus} to ${toStatus}.`);
  }
};

export const validateRejectionReason = (reason?: string): string => {
  if (!reason || !reason.trim()) {
    throw new Error('A non-empty rejection reason must be provided when rejecting an attendance submission.');
  }
  return reason.trim();
};
