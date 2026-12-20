import { BadRequestException } from '@nestjs/common';
import { FeeStatus, PermitStatus } from '@prisma/client';
import { PermitService } from '../src/permit.service';

describe('PermitService Unit Tests', () => {
  it('blocks approval when fee is UNPAID or checklist documents are missing', async () => {
    const prisma = {
      permitApplication: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'p1',
          status: PermitStatus.UNDER_REVIEW,
          feeStatus: FeeStatus.UNPAID,
          documents: [{ id: 'd1' }],
        }),
      },
    };
    const service = new PermitService(prisma as never, {} as never);
    await expect(service.transitionStatus('p1', PermitStatus.APPROVED, 'rev@permitflow.local', 'ok')).rejects.toThrow(BadRequestException);

    prisma.permitApplication.findUnique.mockResolvedValue({
      id: 'p1',
      status: PermitStatus.UNDER_REVIEW,
      feeStatus: FeeStatus.PAID,
      documents: [],
    });
    await expect(service.transitionStatus('p1', PermitStatus.APPROVED, 'rev@permitflow.local', 'ok')).rejects.toThrow(BadRequestException);
  });
});
