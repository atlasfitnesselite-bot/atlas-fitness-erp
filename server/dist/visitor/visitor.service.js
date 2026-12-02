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
exports.VisitorService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../prisma/prisma.service");
function parseDateSafe(value, keepCurrentTimeIfToday = false) {
    const raw = (value || '').trim();
    if (!raw)
        return null;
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
        throw new common_1.BadRequestException(`Invalid date format: ${value}`);
    }
    return parsed;
}
let VisitorService = class VisitorService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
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
        }
        catch (err) {
            console.error('VisitorEntry schema check failed:', err);
        }
    }
    create(dto, employeeId) {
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
    findAll(filters) {
        const where = {};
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
            }
            else {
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
    async update(id, dto) {
        const existing = await this.prisma.visitorEntry.findUnique({ where: { id } });
        if (!existing) {
            throw new common_1.NotFoundException('Enquiry not found');
        }
        const data = {};
        if (dto.name !== undefined)
            data.name = dto.name.trim();
        if (dto.phone !== undefined)
            data.phone = dto.phone.trim();
        if (dto.purpose !== undefined)
            data.purpose = dto.purpose ? dto.purpose.trim() : null;
        if (dto.entryDate !== undefined) {
            const parsedEntry = parseDateSafe(dto.entryDate, true);
            if (parsedEntry)
                data.checkIn = parsedEntry;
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
    checkout(id) {
        return this.prisma.visitorEntry.update({
            where: { id },
            data: { checkOut: new Date() },
        });
    }
    async remove(id) {
        const existing = await this.prisma.visitorEntry.findUnique({ where: { id } });
        if (!existing) {
            throw new common_1.NotFoundException('Enquiry not found');
        }
        return this.prisma.visitorEntry.delete({ where: { id } });
    }
};
exports.VisitorService = VisitorService;
exports.VisitorService = VisitorService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], VisitorService);
//# sourceMappingURL=visitor.service.js.map