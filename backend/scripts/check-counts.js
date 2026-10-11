const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();
Promise.all([
  p.academicClass.count(),
  p.subject.count(),
  p.facultyTeachingAssignment.count(),
  p.student.count(),
  p.studentClassMembership.count(),
  p.department.count(),
  p.staffAccount.count(),
  p.attendanceSession.count(),
  p.auditEvent.count(),
]).then(([cls, subj, asg, stud, mem, dept, staff, sess, audit]) =>
  console.log(JSON.stringify({ classes: cls, subjects: subj, assignments: asg, students: stud, memberships: mem, departments: dept, staff: staff, sessions: sess, audit: audit }, null, 2))
).finally(() => p.$disconnect());
