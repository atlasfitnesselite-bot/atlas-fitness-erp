import {
  BadRequestException,
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { randomUUID } from 'crypto';

function parseSafeDate(value?: string | null): Date | null {
  const raw = (value || '').trim();
  if (!raw) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return new Date(`${raw}T12:00:00.000Z`);
  }
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) {
    throw new BadRequestException(`Invalid date: ${value}`);
  }
  return d;
}

function getWeekBounds(anchorDate: Date) {
  const base = new Date(anchorDate);
  base.setUTCHours(12, 0, 0, 0);
  const day = base.getUTCDay(); // 0=Sun..6=Sat
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const weekStart = new Date(base);
  weekStart.setUTCDate(base.getUTCDate() + diffToMonday);
  const weekEnd = new Date(weekStart);
  weekEnd.setUTCDate(weekStart.getUTCDate() + 6);
  return { weekStart, weekEnd };
}

@Injectable()
export class TasksService implements OnModuleInit {
  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    try {
      if (typeof this.prisma?.$executeRawUnsafe === 'function') {
        await this.prisma.$executeRawUnsafe(`
          CREATE TABLE IF NOT EXISTS "WaterCanOrder" (
            "id" TEXT NOT NULL,
            "weekStart" TIMESTAMP(3) NOT NULL,
            "weekEnd" TIMESTAMP(3),
            "cansOrdered" INTEGER NOT NULL DEFAULT 7,
            "cansDelivered" INTEGER NOT NULL DEFAULT 0,
            "orderDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            "isCompleted" BOOLEAN NOT NULL DEFAULT false,
            "completedAt" TIMESTAMP(3),
            "completedByName" TEXT,
            "notes" TEXT,
            "createdById" TEXT,
            "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            CONSTRAINT "WaterCanOrder_pkey" PRIMARY KEY ("id")
          );
        `);
      }
    } catch (err) {
      console.error('WaterCanOrder schema init check failed:', err);
    }
  }

  async getEmployeeByUserId(userId: string) {
    return this.prisma.employee.findUnique({
      where: { userId }
    });
  }

  async getTasks(filters: { status?: string; priority?: string; assignedTo?: string; category?: string }) {
    const where: any = {};
    if (filters.status) where.status = filters.status;
    if (filters.priority) where.priority = filters.priority;
    if (filters.assignedTo) where.assignedTo = filters.assignedTo;
    if (filters.category) where.category = filters.category;

    return this.prisma.task.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        assignee: { select: { id: true, userId: true, firstName: true, lastName: true, employeeId: true } },
        assigner: { select: { id: true, name: true, email: true } }
      }
    });
  }

  async createTask(data: any, userId?: string) {
    const payload = { ...data, assignedBy: userId };
    
    if (!payload.assignedTo) delete payload.assignedTo;
    if (!payload.description) delete payload.description;
    
    if (payload.dueDate) {
      payload.dueDate = new Date(payload.dueDate);
    } else {
      delete payload.dueDate;
    }

    return this.prisma.task.create({
      data: payload,
    });
  }

  async updateTask(id: string, data: any) {
    const updateData = { ...data };
    if (updateData.status === 'COMPLETED' && !updateData.completedAt) {
      updateData.completedAt = new Date();
    }
    return this.prisma.task.update({
      where: { id },
      data: updateData,
    });
  }

  async completeTask(id: string, data: { photoProof?: string; remarks?: string }) {
    return this.prisma.task.update({
      where: { id },
      data: {
        status: 'COMPLETED',
        completedAt: new Date(),
        photoProof: data.photoProof,
        remarks: data.remarks,
      },
    });
  }

  async deleteTask(id: string) {
    return this.prisma.task.delete({
      where: { id },
    });
  }

  // ── Drinking Water Cans Weekly Order & Delivery Tracker ─────────────────

  async getWaterCanOrders() {
    return this.prisma.waterCanOrder.findMany({
      orderBy: [{ orderDate: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async createWaterCanOrder(data: any, user?: { id?: string; name?: string; email?: string }) {
    const cansOrdered = Number(data?.cansOrdered);
    if (!Number.isFinite(cansOrdered) || cansOrdered < 1) {
      throw new BadRequestException('Please specify at least 1 water can ordered');
    }

    const orderDate = parseSafeDate(data?.orderDate) || new Date();
    const bounds = getWeekBounds(orderDate);
    const weekStart = parseSafeDate(data?.weekStart) || bounds.weekStart;
    const weekEnd = parseSafeDate(data?.weekEnd) || bounds.weekEnd;
    const isCompleted = Boolean(data?.isCompleted);
    const cansDelivered =
      data?.cansDelivered !== undefined && data?.cansDelivered !== ''
        ? Math.max(0, Number(data.cansDelivered) || 0)
        : isCompleted
          ? Math.round(cansOrdered)
          : 0;

    return this.prisma.waterCanOrder.create({
      data: {
        id: randomUUID(),
        weekStart,
        weekEnd,
        cansOrdered: Math.round(cansOrdered),
        cansDelivered,
        orderDate,
        isCompleted,
        completedAt: isCompleted ? parseSafeDate(data?.completedDate) || new Date() : null,
        completedByName: isCompleted ? user?.name || user?.email || 'Staff' : null,
        notes: data?.notes?.trim() || null,
        createdById: user?.id || null,
      },
    });
  }

  async updateWaterCanOrder(
    id: string,
    data: any,
    user?: { id?: string; name?: string; email?: string },
  ) {
    const existing = await this.prisma.waterCanOrder.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Water can order not found');
    }

    const updateData: any = {};

    if (data?.cansOrdered !== undefined) {
      const qty = Number(data.cansOrdered);
      if (!Number.isFinite(qty) || qty < 1) {
        throw new BadRequestException('Cans ordered must be at least 1');
      }
      updateData.cansOrdered = Math.round(qty);
    }

    if (data?.cansDelivered !== undefined) {
      updateData.cansDelivered = Math.max(0, Math.round(Number(data.cansDelivered) || 0));
    }

    if (data?.orderDate !== undefined) {
      const parsedOrder = parseSafeDate(data.orderDate);
      if (parsedOrder) {
        updateData.orderDate = parsedOrder;
        const bounds = getWeekBounds(parsedOrder);
        updateData.weekStart = bounds.weekStart;
        updateData.weekEnd = bounds.weekEnd;
      }
    }

    if (data?.notes !== undefined) {
      updateData.notes = data.notes ? String(data.notes).trim() : null;
    }

    if (data?.isCompleted !== undefined) {
      const completed = Boolean(data.isCompleted);
      updateData.isCompleted = completed;
      if (completed) {
        updateData.completedAt = parseSafeDate(data?.completedDate) || new Date();
        updateData.completedByName =
          user?.name || user?.email || existing.completedByName || 'Manager';
        if (
          data?.cansDelivered === undefined &&
          (!existing.cansDelivered || existing.cansDelivered === 0)
        ) {
          updateData.cansDelivered = updateData.cansOrdered ?? existing.cansOrdered;
        }
      } else {
        updateData.completedAt = null;
        updateData.completedByName = null;
      }
    } else if (data?.completedDate && existing.isCompleted) {
      updateData.completedAt = parseSafeDate(data.completedDate) || existing.completedAt;
    }

    return this.prisma.waterCanOrder.update({
      where: { id },
      data: updateData,
    });
  }

  async deleteWaterCanOrder(id: string) {
    const existing = await this.prisma.waterCanOrder.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Water can order not found');
    }
    return this.prisma.waterCanOrder.delete({ where: { id } });
  }
}
