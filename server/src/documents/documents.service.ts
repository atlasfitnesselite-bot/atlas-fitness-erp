import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { SLIM_EMPLOYEE_SELECT, SLIM_MEMBER_SELECT } from '../common/prisma-selects';

@Injectable()
export class DocumentsService {
  constructor(private prisma: PrismaService) {}

  async getAllDocuments(userId: string, role: string) {
    if (role === 'OWNER' || role === 'MANAGER' || role === 'ADMIN') {
      const [companyDocs, employeeDocs, memberDocs] = await Promise.all([
        this.prisma.companyDocument.findMany({
          orderBy: { createdAt: 'desc' },
        }),
        this.prisma.employeeDocument.findMany({
          include: { employee: { select: SLIM_EMPLOYEE_SELECT } },
          orderBy: { createdAt: 'desc' },
        }),
        this.prisma.memberDocument.findMany({
          include: { member: { select: SLIM_MEMBER_SELECT } },
          orderBy: { createdAt: 'desc' },
        }),
      ]);

      return { companyDocs, employeeDocs, memberDocs };
    } else {
      const [employee, companyDocs] = await Promise.all([
        this.prisma.employee.findFirst({
          where: { userId },
          select: { id: true },
        }),
        this.prisma.companyDocument.findMany({
          orderBy: { createdAt: 'desc' },
        }),
      ]);

      const employeeDocs = employee
        ? await this.prisma.employeeDocument.findMany({
            where: { employeeId: employee.id },
            include: { employee: { select: SLIM_EMPLOYEE_SELECT } },
            orderBy: { createdAt: 'desc' },
          })
        : [];

      return { companyDocs, employeeDocs, memberDocs: [] };
    }
  }

  async uploadDocument(
    file: Express.Multer.File, 
    userId: string,
    data: { 
      type: 'COMPANY' | 'EMPLOYEE' | 'MEMBER', 
      ownerId?: string, 
      title: string, 
      category: string,
      description?: string
    }
  ) {
    const fileUrl = `/uploads/documents/${file.filename}`;
    const fileSize = file.size;
    const mimeType = file.mimetype;

    if (data.type === 'COMPANY') {
      return this.prisma.companyDocument.create({
        data: {
          title: data.title,
          description: data.description,
          category: data.category,
          fileName: file.originalname,
          fileUrl,
          fileSize,
          mimeType,
          uploadedBy: userId
        }
      });
    } else if (data.type === 'EMPLOYEE') {
      if (!data.ownerId) throw new BadRequestException('Employee ID is required');
      return this.prisma.employeeDocument.create({
        data: {
          employeeId: data.ownerId,
          name: data.title,
          category: data.category,
          fileName: file.originalname,
          fileUrl,
          fileSize,
          mimeType
        }
      });
    } else if (data.type === 'MEMBER') {
      if (!data.ownerId) throw new BadRequestException('Member ID is required');
      return this.prisma.memberDocument.create({
        data: {
          memberId: data.ownerId,
          title: data.title,
          type: 'DOCUMENT',
          category: data.category,
          fileUrl,
          fileSize,
          mimeType,
          uploadedById: userId
        }
      });
    }
    
    throw new BadRequestException('Invalid document type');
  }

  async deleteDocument(id: string, type: 'COMPANY' | 'EMPLOYEE' | 'MEMBER') {
    if (type === 'COMPANY') {
      return this.prisma.companyDocument.delete({ where: { id } });
    } else if (type === 'EMPLOYEE') {
      return this.prisma.employeeDocument.delete({ where: { id } });
    } else if (type === 'MEMBER') {
      return this.prisma.memberDocument.delete({ where: { id } });
    }
    throw new BadRequestException('Invalid document type');
  }
}
