import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SearchService {
  constructor(private prisma: PrismaService) {}

  async globalSearch(query: string) {
    if (!query || query.trim().length === 0) {
      return {
        members: [],
        employees: [],
        invoices: [],
        equipment: [],
        tasks: [],
        documents: [],
      };
    }

    const searchTerm = query.trim();
    const tokens = searchTerm.split(/\s+/).filter(Boolean);

    const buildMemberWhere = () => {
      if (tokens.length <= 1) {
        return {
          OR: [
            { firstName: { contains: searchTerm, mode: 'insensitive' as const } },
            { lastName: { contains: searchTerm, mode: 'insensitive' as const } },
            { memberId: { contains: searchTerm, mode: 'insensitive' as const } },
            { mobile: { contains: searchTerm, mode: 'insensitive' as const } },
            { altMobile: { contains: searchTerm, mode: 'insensitive' as const } },
            { email: { contains: searchTerm, mode: 'insensitive' as const } },
          ],
        };
      }
      return {
        AND: tokens.map((token) => ({
          OR: [
            { firstName: { contains: token, mode: 'insensitive' as const } },
            { lastName: { contains: token, mode: 'insensitive' as const } },
            { memberId: { contains: token, mode: 'insensitive' as const } },
            { mobile: { contains: token, mode: 'insensitive' as const } },
            { altMobile: { contains: token, mode: 'insensitive' as const } },
            { email: { contains: token, mode: 'insensitive' as const } },
          ],
        })),
      };
    };

    const buildEmployeeWhere = () => {
      if (tokens.length <= 1) {
        return {
          OR: [
            { firstName: { contains: searchTerm, mode: 'insensitive' as const } },
            { lastName: { contains: searchTerm, mode: 'insensitive' as const } },
            { employeeId: { contains: searchTerm, mode: 'insensitive' as const } },
            { mobile: { contains: searchTerm, mode: 'insensitive' as const } },
            { email: { contains: searchTerm, mode: 'insensitive' as const } },
          ],
        };
      }
      return {
        AND: tokens.map((token) => ({
          OR: [
            { firstName: { contains: token, mode: 'insensitive' as const } },
            { lastName: { contains: token, mode: 'insensitive' as const } },
            { employeeId: { contains: token, mode: 'insensitive' as const } },
            { mobile: { contains: token, mode: 'insensitive' as const } },
            { email: { contains: token, mode: 'insensitive' as const } },
          ],
        })),
      };
    };

    // Run searches in parallel
    const [
      members,
      employees,
      invoices,
      equipment,
      tasks,
      companyDocs,
      employeeDocs,
      memberDocs
    ] = await Promise.all([
      // 1. Members
      this.prisma.member.findMany({
        where: buildMemberWhere(),
        select: {
          id: true,
          memberId: true,
          firstName: true,
          lastName: true,
          mobile: true,
          altMobile: true,
          email: true,
          status: true,
        },
        take: 8,
      }),

      // 2. Employees
      this.prisma.employee.findMany({
        where: buildEmployeeWhere(),
        select: {
          id: true,
          employeeId: true,
          firstName: true,
          lastName: true,
          mobile: true,
          email: true,
          status: true,
        },
        take: 6,
      }),

      // 3. Invoices
      this.prisma.invoice.findMany({
        where: {
          OR: [
            { invoiceNumber: { contains: searchTerm, mode: 'insensitive' } },
            { transactionReference: { contains: searchTerm, mode: 'insensitive' } },
            { member: buildMemberWhere() },
          ],
        },
        include: {
          member: {
            select: {
              id: true,
              memberId: true,
              firstName: true,
              lastName: true,
              mobile: true,
            },
          },
        },
        take: 6,
      }),

      // 4. Equipment
      this.prisma.equipment.findMany({
        where: {
          OR: [
            { name: { contains: searchTerm, mode: 'insensitive' } },
            { category: { contains: searchTerm, mode: 'insensitive' } },
          ],
        },
        take: 5,
      }),

      // 5. Tasks
      this.prisma.task.findMany({
        where: {
          OR: [
            { title: { contains: searchTerm, mode: 'insensitive' } },
            { description: { contains: searchTerm, mode: 'insensitive' } },
          ],
        },
        take: 5,
      }),

      // 6. Documents (Company, Employee, Member)
      this.prisma.companyDocument.findMany({
        where: { title: { contains: searchTerm, mode: 'insensitive' } },
        take: 5,
      }),
      this.prisma.employeeDocument.findMany({
        where: { name: { contains: searchTerm, mode: 'insensitive' } },
        take: 5,
      }),
      this.prisma.memberDocument.findMany({
        where: { title: { contains: searchTerm, mode: 'insensitive' } },
        take: 5,
      }),
    ]);

    // Standardize documents array
    const documents = [
      ...companyDocs.map(d => ({ ...d, docType: 'COMPANY' })),
      ...employeeDocs.map(d => ({ ...d, docType: 'EMPLOYEE', title: d.name })),
      ...memberDocs.map(d => ({ ...d, docType: 'MEMBER' }))
    ].slice(0, 5); // Limit combined docs to 5

    return {
      members,
      employees,
      invoices,
      equipment,
      tasks,
      documents
    };
  }
}
