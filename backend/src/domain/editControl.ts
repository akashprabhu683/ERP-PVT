/**
 * =============================================================================
 * CLASS COORDINATOR (CC) ATTENDANCE EDIT ALLOWANCE DOMAIN ENGINE
 * =============================================================================
 */

import { RollCallStatus } from './calculations';

export interface ProposedStudentEdit {
  studentId: string;
  fromStatus: RollCallStatus;
  toStatus: RollCallStatus;
}

export interface EditAllowanceEvaluation {
  hasRealChange: boolean;
  consumedRound: boolean;
  newUsedEdits: number;
  editsToRecord: Array<{
    studentId: string;
    fromStatus: RollCallStatus;
    toStatus: RollCallStatus;
    isSameValue: boolean;
  }>;
}

export const MAX_CC_EDITS = 2;

export const evaluateCCBatchEdits = (
  currentUsedEdits: number,
  proposedEdits: ProposedStudentEdit[],
  maxEdits: number = MAX_CC_EDITS
): EditAllowanceEvaluation => {
  const editsToRecord = proposedEdits.map((edit) => ({
    ...edit,
    isSameValue: edit.fromStatus === edit.toStatus,
  }));

  const hasRealChange = editsToRecord.some((e) => !e.isSameValue);

  if (hasRealChange && currentUsedEdits >= maxEdits) {
    throw new Error(`Class Coordinator edit limit exceeded (${currentUsedEdits}/${maxEdits} rounds consumed). Session is locked against further CC modifications.`);
  }

  const newUsedEdits = hasRealChange ? currentUsedEdits + 1 : currentUsedEdits;

  return {
    hasRealChange,
    consumedRound: hasRealChange,
    newUsedEdits,
    editsToRecord,
  };
};
