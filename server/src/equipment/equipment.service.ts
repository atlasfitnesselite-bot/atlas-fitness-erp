import { Injectable, Logger, NotFoundException, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class EquipmentService implements OnModuleInit {
  private readonly logger = new Logger(EquipmentService.name);
  private schemaEnsured = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async onModuleInit() {
    await this.ensureSchemaColumns();
  }

  private async ensureSchemaColumns() {
    if (this.schemaEnsured) return;
    if (typeof (this.prisma as any).$executeRawUnsafe !== 'function') {
      this.schemaEnsured = true;
      return;
    }
    try {
      await this.prisma.$executeRawUnsafe(
        `ALTER TABLE "Equipment" ADD COLUMN IF NOT EXISTS "photoUrl" TEXT;`,
      );
      await this.prisma.$executeRawUnsafe(
        `ALTER TABLE "FaultReport" ADD COLUMN IF NOT EXISTS "photoUrl" TEXT;`,
      );
      await this.prisma.$executeRawUnsafe(
        `ALTER TABLE "FaultReport" ADD COLUMN IF NOT EXISTS "resolvedPhotoUrl" TEXT;`,
      );
      this.schemaEnsured = true;
    } catch (err: any) {
      this.logger.warn(`Could not auto-ensure Equipment photo columns: ${err?.message || err}`);
    }
  }

  private parseOptionalDate(val?: string | Date | null): Date | null | undefined {
    if (val === undefined) return undefined;
    if (val === null || val === '') return null;
    const d = new Date(val);
    return Number.isNaN(d.getTime()) ? undefined : d;
  }

  private pickEquipmentPayload(data: any, isCreate = false) {
    const out: any = {};
    const scalarFields = [
      'name',
      'category',
      'brand',
      'model',
      'location',
      'status',
      'notes',
      'photoUrl',
      'qrCode',
    ];
    for (const key of scalarFields) {
      if (data[key] !== undefined) out[key] = data[key];
    }
    if (data.equipmentId !== undefined && (data.equipmentId || !isCreate)) {
      out.equipmentId = data.equipmentId;
    }
    if (data.purchasePrice !== undefined) {
      out.purchasePrice =
        data.purchasePrice === '' || data.purchasePrice === null
          ? null
          : Number(data.purchasePrice);
    }
    for (const dKey of [
      'purchaseDate',
      'warrantyExpiry',
      'lastServiceDate',
      'nextServiceDate',
    ]) {
      const parsed = this.parseOptionalDate(data[dKey]);
      if (parsed !== undefined) out[dKey] = parsed;
    }
    return out;
  }

  async getEquipment(filters: { category?: string; status?: string; location?: string }) {
    await this.ensureSchemaColumns();
    const where: any = {};
    if (filters.category) where.category = filters.category;
    if (filters.status) where.status = filters.status;
    if (filters.location) where.location = filters.location;

    return this.prisma.equipment.findMany({
      where,
      include: {
        _count: {
          select: { faultReports: true },
        },
        faultReports: {
          take: 1,
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            status: true,
            severity: true,
            description: true,
            photoUrl: true,
            createdAt: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createEquipment(data: any) {
    await this.ensureSchemaColumns();
    const existingCount = await this.prisma.equipment.count();
    let seq = existingCount + 1;
    let equipmentCode = (data.equipmentId || '').trim();
    if (!equipmentCode) {
      equipmentCode = `EQ-${String(seq).padStart(4, '0')}`;
      while (await this.prisma.equipment.findUnique({ where: { equipmentId: equipmentCode } })) {
        seq++;
        equipmentCode = `EQ-${String(seq).padStart(4, '0')}`;
      }
    }

    const cleanData = this.pickEquipmentPayload(data, true);
    return this.prisma.equipment.create({
      data: {
        ...cleanData,
        equipmentId: equipmentCode,
      },
    });
  }

  async updateEquipment(id: string, data: any) {
    await this.ensureSchemaColumns();
    const existing = await this.prisma.equipment.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Equipment not found');
    const cleanData = this.pickEquipmentPayload(data, false);
    return this.prisma.equipment.update({
      where: { id },
      data: cleanData,
    });
  }

  async getFaultReports(equipmentId: string) {
    await this.ensureSchemaColumns();
    return this.prisma.faultReport.findMany({
      where: { equipmentId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async reportFault(equipmentId: string, data: any, reportedBy?: string) {
    await this.ensureSchemaColumns();
    const equipment = await this.prisma.equipment.findUnique({ where: { id: equipmentId } });
    if (!equipment) throw new NotFoundException('Equipment not found');

    let reporterLabel = reportedBy || 'Staff';
    if (reportedBy && typeof (this.prisma as any).employee?.findFirst === 'function') {
      const emp = await this.prisma.employee.findFirst({
        where: { OR: [{ userId: reportedBy }, { email: reportedBy }] },
        select: { firstName: true, lastName: true, email: true },
      });
      if (emp) {
        reporterLabel = [emp.firstName, emp.lastName && emp.lastName !== '-' ? emp.lastName : '']
          .filter(Boolean)
          .join(' ') || emp.email || reporterLabel;
      }
    }

    const fault = await this.prisma.faultReport.create({
      data: {
        equipmentId,
        reportedBy: reporterLabel,
        description: data.description,
        severity: data.severity || 'MEDIUM',
        photoUrl: data.photoUrl || null,
        status: 'OPEN',
      },
    });

    if (equipment.status === 'ACTIVE') {
      await this.prisma.equipment.update({
        where: { id: equipmentId },
        data: { status: 'FAULTY' },
      });
    }

    if (typeof this.notificationsService?.broadcastToRole === 'function') {
      this.notificationsService.broadcastToRole({
        title: 'Equipment Fault',
        message: `${equipment.name} (${equipment.model || equipment.equipmentId}) has been reported faulty.`,
        type: 'DANGER',
        targetRole: 'MANAGER',
      }).catch(console.error);
    }

    return fault;
  }

  async resolveFault(
    faultId: string,
    payload?:
      | string
      | {
          technicianNotes?: string;
          resolvedPhotoUrl?: string;
          nextServiceDate?: string;
        },
  ) {
    await this.ensureSchemaColumns();
    const fault = await this.prisma.faultReport.findUnique({ where: { id: faultId } });
    if (!fault) throw new NotFoundException('Fault report not found');

    const opts =
      typeof payload === 'string'
        ? { technicianNotes: payload }
        : payload || {};

    const now = new Date();
    const nextSvc = this.parseOptionalDate(opts.nextServiceDate);

    await this.prisma.equipment.update({
      where: { id: fault.equipmentId },
      data: {
        status: 'ACTIVE',
        lastServiceDate: now,
        ...(nextSvc !== undefined ? { nextServiceDate: nextSvc } : {}),
      },
    });

    return this.prisma.faultReport.update({
      where: { id: faultId },
      data: {
        status: 'RESOLVED',
        resolvedAt: now,
        technicianNotes: opts.technicianNotes ?? undefined,
        resolvedPhotoUrl: opts.resolvedPhotoUrl ?? undefined,
      },
    });
  }
}
