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
exports.SearchService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../prisma/prisma.service");
let SearchService = class SearchService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async globalSearch(query) {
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
                        { firstName: { contains: searchTerm, mode: 'insensitive' } },
                        { lastName: { contains: searchTerm, mode: 'insensitive' } },
                        { memberId: { contains: searchTerm, mode: 'insensitive' } },
                        { mobile: { contains: searchTerm, mode: 'insensitive' } },
                        { altMobile: { contains: searchTerm, mode: 'insensitive' } },
                        { email: { contains: searchTerm, mode: 'insensitive' } },
                    ],
                };
            }
            return {
                AND: tokens.map((token) => ({
                    OR: [
                        { firstName: { contains: token, mode: 'insensitive' } },
                        { lastName: { contains: token, mode: 'insensitive' } },
                        { memberId: { contains: token, mode: 'insensitive' } },
                        { mobile: { contains: token, mode: 'insensitive' } },
                        { altMobile: { contains: token, mode: 'insensitive' } },
                        { email: { contains: token, mode: 'insensitive' } },
                    ],
                })),
            };
        };
        const buildEmployeeWhere = () => {
            if (tokens.length <= 1) {
                return {
                    OR: [
                        { firstName: { contains: searchTerm, mode: 'insensitive' } },
                        { lastName: { contains: searchTerm, mode: 'insensitive' } },
                        { employeeId: { contains: searchTerm, mode: 'insensitive' } },
                        { mobile: { contains: searchTerm, mode: 'insensitive' } },
                        { email: { contains: searchTerm, mode: 'insensitive' } },
                    ],
                };
            }
            return {
                AND: tokens.map((token) => ({
                    OR: [
                        { firstName: { contains: token, mode: 'insensitive' } },
                        { lastName: { contains: token, mode: 'insensitive' } },
                        { employeeId: { contains: token, mode: 'insensitive' } },
                        { mobile: { contains: token, mode: 'insensitive' } },
                        { email: { contains: token, mode: 'insensitive' } },
                    ],
                })),
            };
        };
        const [members, employees, invoices, equipment, tasks, companyDocs, employeeDocs, memberDocs] = await Promise.all([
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
            this.prisma.equipment.findMany({
                where: {
                    OR: [
                        { name: { contains: searchTerm, mode: 'insensitive' } },
                        { category: { contains: searchTerm, mode: 'insensitive' } },
                    ],
                },
                take: 5,
            }),
            this.prisma.task.findMany({
                where: {
                    OR: [
                        { title: { contains: searchTerm, mode: 'insensitive' } },
                        { description: { contains: searchTerm, mode: 'insensitive' } },
                    ],
                },
                take: 5,
            }),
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
        const documents = [
            ...companyDocs.map(d => ({ ...d, docType: 'COMPANY' })),
            ...employeeDocs.map(d => ({ ...d, docType: 'EMPLOYEE', title: d.name })),
            ...memberDocs.map(d => ({ ...d, docType: 'MEMBER' }))
        ].slice(0, 5);
        return {
            members,
            employees,
            invoices,
            equipment,
            tasks,
            documents
        };
    }
};
exports.SearchService = SearchService;
exports.SearchService = SearchService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], SearchService);
//# sourceMappingURL=search.service.js.map