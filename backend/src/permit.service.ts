import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { FeeStatus, PermitStatus, PermitType } from '@prisma/client';
import { randomBytes } from 'crypto';
import { MinioService } from './minio.service';
import { PrismaService } from './prisma.module';

const FEE_SCHEDULE_CENTS: Record<PermitType, number> = {
  BUILDING: 25000,
  ZONING: 15000,
  EVENT: 10000,
  UTILITY_CUT: 35000,
};

@Injectable()
export class PermitService {
  constructor(private readonly prisma: PrismaService, private readonly minio: MinioService) {}

  async listPermits() {
    return this.prisma.permitApplication.findMany({
      include: {
        documents: true,
        inspections: true,
        decisions: { orderBy: { createdAt: 'desc' } },
        notifications: { orderBy: { createdAt: 'desc' } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async apply(input: {
    permitType: PermitType;
    applicantName: string;
    applicantEmail: string;
    siteAddress: string;
    description: string;
  }) {
    const permitNumber = `PRM-2026-${randomBytes(2).toString('hex').toUpperCase()}`;
    return this.prisma.permitApplication.create({
      data: {
        permitNumber,
        permitType: input.permitType,
        applicantName: input.applicantName.trim(),
        applicantEmail: input.applicantEmail.trim(),
        siteAddress: input.siteAddress.trim(),
        description: input.description.trim(),
        feeAmountCents: FEE_SCHEDULE_CENTS[input.permitType],
        status: PermitStatus.SUBMITTED,
        decisions: {
          create: {
            fromStatus: null,
            toStatus: PermitStatus.SUBMITTED,
            actorEmail: input.applicantEmail.trim(),
            rationale: 'Permit application submitted',
          },
        },
        notifications: {
          create: {
            recipient: input.applicantEmail.trim(),
            subject: `Permit ${permitNumber} Received`,
            message: `Your ${input.permitType} permit application has been received.`,
          },
        },
      },
      include: { documents: true, inspections: true, decisions: true, notifications: true },
    });
  }

  async uploadDocument(permitId: string, docType: string, fileName: string, data: Buffer, contentType: string) {
    const permit = await this.prisma.permitApplication.findUnique({ where: { id: permitId } });
    if (!permit) throw new NotFoundException('Permit application not found');
    const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const objectKey = `${permit.permitNumber}/${Date.now()}-${safeName}`;
    await this.minio.uploadBuffer(objectKey, data, contentType);
    return this.prisma.checklistDocument.create({
      data: { permitId, docType, fileName: safeName, objectKey, verified: true },
    });
  }

  async payFee(permitId: string) {
    const permit = await this.prisma.permitApplication.findUnique({ where: { id: permitId } });
    if (!permit) throw new NotFoundException('Permit application not found');
    if (permit.feeStatus === FeeStatus.PAID) {
      throw new ConflictException('Permit fee is already paid');
    }
    const receiptRef = `RCPT-${randomBytes(3).toString('hex').toUpperCase()}`;
    return this.prisma.permitApplication.update({
      where: { id: permitId },
      data: {
        feeStatus: FeeStatus.PAID,
        feeReceiptRef: receiptRef,
        notifications: {
          create: {
            recipient: permit.applicantEmail,
            subject: `Fee Paid for ${permit.permitNumber}`,
            message: `Payment confirmed (${receiptRef}).`,
          },
        },
      },
      include: { documents: true, inspections: true, decisions: true, notifications: true },
    });
  }

  async scheduleInspection(permitId: string, inspectorName: string, scheduledFor: string, actorEmail: string) {
    const permit = await this.prisma.permitApplication.findUnique({ where: { id: permitId } });
    if (!permit) throw new NotFoundException('Permit application not found');
    if (permit.status === PermitStatus.APPROVED || permit.status === PermitStatus.REJECTED) {
      throw new ConflictException(`Cannot schedule inspection for ${permit.status} permit`);
    }
    await this.prisma.inspection.create({
      data: { permitId, inspectorName: inspectorName.trim(), scheduledFor: new Date(scheduledFor), outcome: 'PENDING' },
    });
    return this.transitionStatus(permitId, PermitStatus.INSPECTION_SCHEDULED, actorEmail, `Inspection scheduled with ${inspectorName.trim()}`);
  }

  async transitionStatus(permitId: string, toStatus: PermitStatus, actorEmail: string, rationale: string) {
    const permit = await this.prisma.permitApplication.findUnique({
      where: { id: permitId },
      include: { documents: true },
    });
    if (!permit) throw new NotFoundException('Permit application not found');
    if (permit.status === PermitStatus.APPROVED || permit.status === PermitStatus.REJECTED) {
      throw new ConflictException(`Permit is already ${permit.status}`);
    }

    if (toStatus === PermitStatus.APPROVED) {
      if (permit.feeStatus !== FeeStatus.PAID) {
        throw new BadRequestException('Permit fee must be PAID before approval');
      }
      if (permit.documents.length === 0) {
        throw new BadRequestException('At least one checklist document is required before approval');
      }
    }

    return this.prisma.permitApplication.update({
      where: { id: permitId },
      data: {
        status: toStatus,
        decisions: {
          create: {
            fromStatus: permit.status,
            toStatus,
            actorEmail,
            rationale: rationale || `Transitioned to ${toStatus}`,
          },
        },
        notifications: {
          create: {
            recipient: permit.applicantEmail,
            subject: `Permit ${permit.permitNumber} Status: ${toStatus}`,
            message: rationale || `Your permit status is now ${toStatus}.`,
          },
        },
      },
      include: { documents: true, inspections: true, decisions: { orderBy: { createdAt: 'desc' } }, notifications: { orderBy: { createdAt: 'desc' } } },
    });
  }
}
