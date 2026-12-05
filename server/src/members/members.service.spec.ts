import { Test, TestingModule } from '@nestjs/testing';
import { MembersService } from './members.service';
import { PrismaService } from '../prisma/prisma.service';
import { EmailService } from '../billing/email.service';

describe('MembersService - Directory Filtering & Pending Dues', () => {
  let service: MembersService;
  let prismaMock: {
    member: {
      findMany: jest.Mock;
      count: jest.Mock;
    };
  };

  beforeEach(async () => {
    prismaMock = {
      member: {
        findMany: jest.fn().mockResolvedValue([]),
        count: jest.fn().mockResolvedValue(0),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MembersService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: EmailService, useValue: {} },
      ],
    }).compile();

    service = module.get<MembersService>(MembersService);
  });

  it('matches members with PENDING status, PENDING subscription, or unpaid/pending/overdue invoices', async () => {
    prismaMock.member.findMany.mockResolvedValue([
      {
        id: 'm1',
        memberId: 'AFE-156',
        firstName: 'Vivek',
        status: 'ACTIVE',
        invoices: [
          {
            id: 'inv-1',
            invoiceNumber: 'INV-2026-0321',
            status: 'PENDING',
            totalAmount: 10500,
            paidAmount: 0,
          },
        ],
      },
    ]);
    prismaMock.member.count.mockResolvedValue(1);

    const res = await service.findAll({ status: ' pending ', search: 'Vivek', limit: '50', page: '1' });

    expect(res.data).toHaveLength(1);
    expect(res.meta.total).toBe(1);

    const findManyArg = prismaMock.member.findMany.mock.calls[0][0];
    expect(findManyArg.where.OR).toBeUndefined();
    expect(findManyArg.where.AND).toEqual([
      {
        OR: [
          { firstName: { contains: 'Vivek', mode: 'insensitive' } },
          { lastName: { contains: 'Vivek', mode: 'insensitive' } },
          { memberId: { contains: 'Vivek', mode: 'insensitive' } },
          { mobile: { contains: 'Vivek', mode: 'insensitive' } },
          { altMobile: { contains: 'Vivek', mode: 'insensitive' } },
          { email: { contains: 'Vivek', mode: 'insensitive' } },
        ],
      },
      {
        OR: [
          { status: 'PENDING' },
          { subscriptions: { some: { status: 'PENDING' } } },
          {
            invoices: {
              some: { status: { in: ['PENDING', 'PARTIAL', 'OVERDUE'] } },
            },
          },
        ],
      },
    ]);
    expect(findManyArg.include.invoices).toEqual({
      where: { status: { in: ['PENDING', 'PARTIAL', 'OVERDUE'] } },
      orderBy: { dueDate: 'asc' },
      select: {
        id: true,
        invoiceNumber: true,
        status: true,
        totalAmount: true,
        paidAmount: true,
        dueDate: true,
      },
    });
  });

  it('filters standard status, gender, branch, and planId and ignores ALL sentinel values', async () => {
    await service.findAll({
      status: 'active',
      gender: 'female',
      branch: 'Main Branch',
      planId: 'plan-12m',
    });

    const where = prismaMock.member.findMany.mock.calls[0][0].where;
    expect(where).toEqual({
      status: 'ACTIVE',
      gender: { equals: 'female', mode: 'insensitive' },
      branch: { equals: 'Main Branch', mode: 'insensitive' },
      subscriptions: { some: { planId: 'plan-12m' } },
    });

    prismaMock.member.findMany.mockClear();
    await service.findAll({ status: 'ALL', gender: 'ALL', branch: 'ALL', planId: 'ALL' });
    expect(prismaMock.member.findMany.mock.calls[0][0].where).toEqual({});
  });

  it('omits unpaid invoice selection when limit=all is requested', async () => {
    await service.findAll({ limit: 'all' });

    const findManyArg = prismaMock.member.findMany.mock.calls[0][0];
    expect(findManyArg.select).toBeDefined();
    expect(findManyArg.select.invoices).toBeUndefined();
  });

  it('trims and splits multi-word search queries into AND token filters including altMobile', async () => {
    await service.findAll({ search: '  Sundarneedi   Charan  ' });

    const where = prismaMock.member.findMany.mock.calls[0][0].where;
    expect(where.AND).toEqual([
      {
        OR: [
          { firstName: { contains: 'Sundarneedi', mode: 'insensitive' } },
          { lastName: { contains: 'Sundarneedi', mode: 'insensitive' } },
          { memberId: { contains: 'Sundarneedi', mode: 'insensitive' } },
          { mobile: { contains: 'Sundarneedi', mode: 'insensitive' } },
          { altMobile: { contains: 'Sundarneedi', mode: 'insensitive' } },
          { email: { contains: 'Sundarneedi', mode: 'insensitive' } },
        ],
      },
      {
        OR: [
          { firstName: { contains: 'Charan', mode: 'insensitive' } },
          { lastName: { contains: 'Charan', mode: 'insensitive' } },
          { memberId: { contains: 'Charan', mode: 'insensitive' } },
          { mobile: { contains: 'Charan', mode: 'insensitive' } },
          { altMobile: { contains: 'Charan', mode: 'insensitive' } },
          { email: { contains: 'Charan', mode: 'insensitive' } },
        ],
      },
    ]);
  });
});
