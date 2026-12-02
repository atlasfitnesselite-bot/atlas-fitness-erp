"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TasksService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../prisma/prisma.service");
const crypto_1 = require("crypto");
function parseSafeDate(value) {
    const raw = (value || '').trim();
    if (!raw)
        return null;
    if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
        return new Date(`${raw}T12:00:00.000Z`);
    }
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) {
        throw new common_1.BadRequestException(`Invalid date: ${value}`);
    }
    return d;
}
function getWeekBounds(anchorDate) {
    const base = new Date(anchorDate);
    base.setUTCHours(12, 0, 0, 0);
    const day = base.getUTCDay();
    const diffToMonday = day === 0 ? -6 : 1 - day;
    const weekStart = new Date(base);
    weekStart.setUTCDate(base.getUTCDate() + diffToMonday);
    const weekEnd = new Date(weekStart);
    weekEnd.setUTCDate(weekStart.getUTCDate() + 6);
    return { weekStart, weekEnd };
}
let TasksService = class TasksService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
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
        }
        catch (err) {
            console.error('WaterCanOrder schema init check failed:', err);
        }
    }
    async getEmployeeByUserId(userId) {
        return this.prisma.employee.findUnique({
            where: { userId }
        });
    }
    async getTasks(filters) {
        const where = {};
        if (filters.status)
            where.status = filters.status;
        if (filters.priority)
            where.priority = filters.priority;
        if (filters.assignedTo)
            where.assignedTo = filters.assignedTo;
        if (filters.category)
            where.category = filters.category;
        return this.prisma.task.findMany({
            where,
            orderBy: { createdAt: 'desc' },
            include: {
                assignee: { select: { id: true, userId: true, firstName: true, lastName: true, employeeId: true } },
                assigner: { select: { id: true, name: true, email: true } }
            }
        });
    }
    async createTask(data, userId) {
        const payload = { ...data, assignedBy: userId };
        if (!payload.assignedTo)
            delete payload.assignedTo;
        if (!payload.description)
            delete payload.description;
        if (payload.dueDate) {
            payload.dueDate = new Date(payload.dueDate);
        }
        else {
            delete payload.dueDate;
        }
        return this.prisma.task.create({
            data: payload,
        });
    }
    async updateTask(id, data) {
        const updateData = { ...data };
        if (updateData.status === 'COMPLETED' && !updateData.completedAt) {
            updateData.completedAt = new Date();
        }
        return this.prisma.task.update({
            where: { id },
            data: updateData,
        });
    }
    async completeTask(id, data) {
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
    async deleteTask(id) {
        return this.prisma.task.delete({
            where: { id },
        });
    }
    async getWaterCanOrders() {
        return this.prisma.waterCanOrder.findMany({
            orderBy: [{ orderDate: 'desc' }, { createdAt: 'desc' }],
        });
    }
    async createWaterCanOrder(data, user) {
        const cansOrdered = Number(data?.cansOrdered);
        if (!Number.isFinite(cansOrdered) || cansOrdered < 1) {
            throw new common_1.BadRequestException('Please specify at least 1 water can ordered');
        }
        const orderDate = parseSafeDate(data?.orderDate) || new Date();
        const bounds = getWeekBounds(orderDate);
        const weekStart = parseSafeDate(data?.weekStart) || bounds.weekStart;
        const weekEnd = parseSafeDate(data?.weekEnd) || bounds.weekEnd;
        const isCompleted = Boolean(data?.isCompleted);
        const cansDelivered = data?.cansDelivered !== undefined && data?.cansDelivered !== ''
            ? Math.max(0, Number(data.cansDelivered) || 0)
            : isCompleted
                ? Math.round(cansOrdered)
                : 0;
        return this.prisma.waterCanOrder.create({
            data: {
                id: (0, crypto_1.randomUUID)(),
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
    async updateWaterCanOrder(id, data, user) {
        const existing = await this.prisma.waterCanOrder.findUnique({ where: { id } });
        if (!existing) {
            throw new common_1.NotFoundException('Water can order not found');
        }
        const updateData = {};
        if (data?.cansOrdered !== undefined) {
            const qty = Number(data.cansOrdered);
            if (!Number.isFinite(qty) || qty < 1) {
                throw new common_1.BadRequestException('Cans ordered must be at least 1');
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
                if (data?.cansDelivered === undefined &&
                    (!existing.cansDelivered || existing.cansDelivered === 0)) {
                    updateData.cansDelivered = updateData.cansOrdered ?? existing.cansOrdered;
                }
            }
            else {
                updateData.completedAt = null;
                updateData.completedByName = null;
            }
        }
        else if (data?.completedDate && existing.isCompleted) {
            updateData.completedAt = parseSafeDate(data.completedDate) || existing.completedAt;
        }
        return this.prisma.waterCanOrder.update({
            where: { id },
            data: updateData,
        });
    }
    async deleteWaterCanOrder(id) {
        const existing = await this.prisma.waterCanOrder.findUnique({ where: { id } });
        if (!existing) {
            throw new common_1.NotFoundException('Water can order not found');
        }
        return this.prisma.waterCanOrder.delete({ where: { id } });
    }
};
exports.TasksService = TasksService;
exports.TasksService = TasksService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], TasksService);
//# sourceMappingURL=tasks.service.js.map