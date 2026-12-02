import {
  BadRequestException,
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateVisitorDto } from './dto/create-visitor.dto';
import { UpdateVisitorDto } from './dto/update-visitor.dto';

function parseDateSafe(value?: string | null, keepCurrentTimeIfToday = false): Date | null {
  const raw = (value || '').trim();
  if (!raw) return null;

  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    if (keepCurrentTimeIfToday) {
      const todayIst = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Kolkata',
      }).format(new Date());
      if (raw === todayIst) {
        return new Date();
      }
    }
    return new Date(`${raw}T12:00:00.000Z`);
  }

  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    throw new BadRequestException(`Invalid date format: ${value}`);
  }
  return parsed;
}

@Injectable()
export class VisitorService implements OnModuleInit {
  constructor(private prisma: PrismaService) {}

  async onModuleInit() {
    try {
      if (typeof this.prisma?.$executeRawUnsafe === 'function') {
        await this.prisma.$executeRawUnsafe(`
          ALTER TABLE "VisitorEntry"
            ADD COLUMN IF NOT EXISTS "preferredDate" TIMESTAMP(3),
            ADD COLUMN IF NOT EXISTS "callStatus" TEXT NOT NULL DEFAULT 'PENDING',
            ADD COLUMN IF NOT EXISTS "callNotes" TEXT,
            ADD COLUMN IF NOT EXISTS "lastCalledAt" TIMESTAMP(3);
        `);
      }
    } catch (err) {
      console.error('VisitorEntry schema check failed:', err);
    }
  }

  create(dto: CreateVisitorDto, employeeId?: string) {
    const checkIn = parseDateSafe(dto.entryDate, true) || new Date();
    const preferredDate = parseDateSafe(dto.preferredDate, false);
    const callStatus = dto.callStatus || 'PENDING';
    const callNotes = dto.callNotes?.trim() || null;
    const hasCallActivity = callStatus !== 'PENDING' || Boolean(callNotes);

    return this.prisma.visitorEntry.create({
      data: {
        name: dto.name.trim(),
        phone: dto.phone.trim(),
        purpose: dto.purpose?.trim() || null,
        checkIn,
        preferredDate,
        callStatus,
        callNotes,
        lastCalledAt: hasCallActivity ? new Date() : null,
        handledBy: employeeId,
      },
    });
  }

  findAll(filters?: { status?: string; purpose?: string; search?: string }) {
    const where: any = {};

    if (filters?.status && filters.status !== 'ALL') {
      where.callStatus = filters.status;
    }

    if (filters?.purpose && filters.purpose !== 'ALL') {
      if (filters.purpose === 'Others') {
        where.AND = [
          { purpose: { not: null } },
          { NOT: { purpose: { equals: 'Fat Loss', mode: 'insensitive' } } },
          { NOT: { purpose: { equals: 'Strength Training', mode: 'insensitive' } } },
        ];
      } else {
        where.purpose = { equals: filters.purpose, mode: 'insensitive' };
      }
    }

    const q = filters?.search?.trim();
    if (q) {
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { phone: { contains: q, mode: 'insensitive' } },
        { purpose: { contains: q, mode: 'insensitive' } },
        { callNotes: { contains: q, mode: 'insensitive' } },
      ];
    }

    return this.prisma.visitorEntry.findMany({
      where,
      orderBy: { checkIn: 'desc' },
    });
  }

  findToday() {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date();
    end.setHours(23, 59, 59, 999);
    return this.prisma.visitorEntry.findMany({
      where: {
        checkIn: {
          gte: start,
          lte: end,
        },
      },
      orderBy: { checkIn: 'desc' },
    });
  }

  async update(id: string, dto: UpdateVisitorDto) {
    const existing = await this.prisma.visitorEntry.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Enquiry not found');
    }

    const data: any = {};
    if (dto.name !== undefined) data.name = dto.name.trim();
    if (dto.phone !== undefined) data.phone = dto.phone.trim();
    if (dto.purpose !== undefined) data.purpose = dto.purpose ? dto.purpose.trim() : null;
    if (dto.entryDate !== undefined) {
      const parsedEntry = parseDateSafe(dto.entryDate, true);
      if (parsedEntry) data.checkIn = parsedEntry;
    }
    if (dto.preferredDate !== undefined) {
      data.preferredDate = dto.preferredDate ? parseDateSafe(dto.preferredDate, false) : null;
    }
    if (dto.callStatus !== undefined) {
      data.callStatus = dto.callStatus;
      data.lastCalledAt = new Date();
    }
    if (dto.callNotes !== undefined) {
      data.callNotes = dto.callNotes ? dto.callNotes.trim() : null;
      data.lastCalledAt = new Date();
    }

    return this.prisma.visitorEntry.update({
      where: { id },
      data,
    });
  }

  checkout(id: string) {
    return this.prisma.visitorEntry.update({
      where: { id },
      data: { checkOut: new Date() },
    });
  }

  async remove(id: string) {
    const existing = await this.prisma.visitorEntry.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Enquiry not found');
    }
    return this.prisma.visitorEntry.delete({ where: { id } });
  }
}
