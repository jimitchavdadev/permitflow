import { PrismaClient, PermitStatus, PermitType, FeeStatus, UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  if ((await prisma.user.count()) > 0) {
    console.log('PermitFlow seed skipped: records already exist.');
    return;
  }

  const hash = await bcrypt.hash('PermitFlow!2026', 10);
  await prisma.user.createMany({
    data: [
      { email: 'reviewer@permitflow.local', passwordHash: hash, fullName: 'Elena Rostova (Permit Reviewer)', role: UserRole.REVIEWER },
      { email: 'inspector@permitflow.local', passwordHash: hash, fullName: 'Marcus Vance (Field Inspector)', role: UserRole.INSPECTOR },
      { email: 'applicant@permitflow.local', passwordHash: hash, fullName: 'Aria Chen (Applicant)', role: UserRole.APPLICANT },
    ],
  });

  const p1 = await prisma.permitApplication.create({
    data: {
      permitNumber: 'PRM-2026-1001',
      permitType: PermitType.BUILDING,
      applicantName: 'Aria Chen',
      applicantEmail: 'applicant@permitflow.local',
      siteAddress: '742 Evergreen Terrace',
      description: 'Solar rooftop array structural permit',
      feeAmountCents: 25000,
      feeStatus: FeeStatus.PAID,
      feeReceiptRef: 'RCPT-88412',
      status: PermitStatus.UNDER_REVIEW,
      documents: {
        create: [
          { docType: 'SITE_PLAN', fileName: 'rooftop-site-plan.pdf', verified: true },
          { docType: 'STRUCTURAL_CERT', fileName: 'pe-stamp.pdf', verified: true },
        ],
      },
      decisions: {
        create: [
          { fromStatus: null, toStatus: PermitStatus.SUBMITTED, actorEmail: 'applicant@permitflow.local', rationale: 'Initial application submitted' },
          { fromStatus: PermitStatus.SUBMITTED, toStatus: PermitStatus.UNDER_REVIEW, actorEmail: 'reviewer@permitflow.local', rationale: 'Checklist complete, assigned for review' },
        ],
      },
      notifications: {
        create: [
          { recipient: 'applicant@permitflow.local', subject: 'Permit PRM-2026-1001 Under Review', message: 'Your building permit is now under review.' },
        ],
      },
    },
  });

  void p1;
  console.log('PermitFlow seed complete.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
