import { prisma } from '../server/db/prisma';

async function check() {
  const d = await prisma.department.count();
  const s = await prisma.staffAccount.count();
  const c = await prisma.academicClass.count();
  const sub = await prisma.subject.count();
  const asg = await prisma.facultyTeachingAssignment.count();
  const st = await prisma.student.count();
  const sess = await prisma.attendanceSession.count();
  console.log('DB Counts:', { departments: d, staff: s, classes: c, subjects: sub, assignments: asg, students: st, sessions: sess });
}

check()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
