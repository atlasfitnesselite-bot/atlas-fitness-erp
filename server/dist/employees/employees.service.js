"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.EmployeesService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../prisma/prisma.service");
const bcrypt = __importStar(require("bcrypt"));
let EmployeesService = class EmployeesService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async getEmployees(query) {
        const fetchAll = String(query.limit).toLowerCase() === 'all' || Number(query.limit) === 0;
        const skipPhotos = (fetchAll && query.includePhoto !== 'true') || query.compact === 'true';
        const page = fetchAll ? 1 : Math.max(1, Number(query.page) || 1);
        const parsedLimit = Number(query.limit);
        const limit = fetchAll ? undefined : parsedLimit > 0 ? parsedLimit : 10;
        const skip = limit ? (page - 1) * limit : undefined;
        const where = {};
        if (query.status) {
            where.status = query.status;
        }
        if (query.departmentId) {
            where.departmentId = query.departmentId;
        }
        if (query.designationId) {
            where.designationId = query.designationId;
        }
        if (query.employmentTypeId) {
            where.employmentTypeId = query.employmentTypeId;
        }
        if (query.managerId) {
            where.managerId = query.managerId;
        }
        if (query.search) {
            where.OR = [
                { firstName: { contains: query.search } },
                { lastName: { contains: query.search } },
                { employeeId: { contains: query.search } },
                { email: { contains: query.search } },
                { mobile: { contains: query.search } },
            ];
        }
        const sortBy = query.sortBy || 'createdAt';
        const sortOrder = query.sortOrder || 'desc';
        const relationInclude = {
            department: true,
            designation: true,
            employmentType: true,
            manager: {
                select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                    employeeId: true,
                },
            },
        };
        const [total, items] = await Promise.all([
            this.prisma.employee.count({ where }),
            this.prisma.employee.findMany({
                where,
                skip,
                take: limit,
                orderBy: { [sortBy]: sortOrder },
                select: skipPhotos
                    ? {
                        id: true,
                        employeeId: true,
                        userId: true,
                        firstName: true,
                        lastName: true,
                        email: true,
                        mobile: true,
                        gender: true,
                        departmentId: true,
                        designationId: true,
                        employmentTypeId: true,
                        joiningDate: true,
                        workLocation: true,
                        status: true,
                        createdAt: true,
                        updatedAt: true,
                        ...relationInclude,
                    }
                    : {
                        id: true,
                        employeeId: true,
                        userId: true,
                        firstName: true,
                        lastName: true,
                        profilePicture: true,
                        gender: true,
                        dateOfBirth: true,
                        bloodGroup: true,
                        maritalStatus: true,
                        nationality: true,
                        mobile: true,
                        email: true,
                        departmentId: true,
                        designationId: true,
                        employmentTypeId: true,
                        joiningDate: true,
                        probationEnd: true,
                        confirmationDate: true,
                        managerId: true,
                        workLocation: true,
                        status: true,
                        createdAt: true,
                        updatedAt: true,
                        ...relationInclude,
                    },
            }),
        ]);
        return {
            total,
            page,
            limit: limit ?? total,
            totalPages: limit ? Math.ceil(total / limit) : 1,
            items,
        };
    }
    async getEmployeeById(id) {
        const employee = await this.prisma.employee.findUnique({
            where: { id },
            include: {
                department: true,
                designation: true,
                employmentType: true,
                manager: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        employeeId: true,
                    },
                },
                addresses: true,
                emergencyContacts: true,
                salaryInfo: true,
                payrollStructure: true,
                govDocs: true,
                documents: true,
                notes: true,
                timeline: { orderBy: { createdAt: 'desc' } },
                statusHistory: { orderBy: { createdAt: 'desc' } },
            },
        });
        if (!employee)
            throw new common_1.NotFoundException('Employee not found');
        return employee;
    }
    async createEmployee(data) {
        const roleName = (data.roleName || 'RECEPTION').toUpperCase();
        const needsUserLookup = !data.userId && Boolean(data.email);
        const [existing, existingUser, existingRole, hashedPassword, hashedPin] = await Promise.all([
            this.prisma.employee.findFirst({
                where: {
                    OR: [{ employeeId: data.employeeId }, { email: data.email }],
                },
                select: { employeeId: true, email: true },
            }),
            needsUserLookup
                ? this.prisma.user.findUnique({
                    where: { email: data.email },
                    select: { id: true },
                })
                : Promise.resolve(null),
            needsUserLookup
                ? this.prisma.role.findUnique({
                    where: { name: roleName },
                    select: { id: true },
                })
                : Promise.resolve(null),
            needsUserLookup
                ? bcrypt.hash(data.password || 'Password123', 10)
                : Promise.resolve(''),
            bcrypt.hash(data.pin || '1234', 10),
        ]);
        if (existing) {
            if (existing.employeeId === data.employeeId)
                throw new common_1.ConflictException('Employee ID already exists');
            if (existing.email === data.email)
                throw new common_1.ConflictException('Email already exists');
        }
        let resolvedUserId = data.userId || null;
        if (needsUserLookup) {
            if (existingUser) {
                resolvedUserId = existingUser.id;
            }
            else {
                const role = existingRole ||
                    (await this.prisma.role.create({
                        data: { name: roleName, description: `${roleName} role` },
                        select: { id: true },
                    }));
                const createdUser = await this.prisma.user.create({
                    data: {
                        name: `${data.firstName} ${data.lastName || ''}`.trim(),
                        email: data.email,
                        password: hashedPassword,
                        userRoles: { create: { roleId: role.id } },
                    },
                    select: { id: true },
                });
                resolvedUserId = createdUser.id;
            }
        }
        const baseSalaryVal = Number(data.baseSalary || data.salaryInfo?.basicSalary || 0);
        const employee = await this.prisma.employee.create({
            data: {
                employeeId: data.employeeId,
                userId: resolvedUserId,
                hashedPin,
                firstName: data.firstName,
                lastName: data.lastName,
                profilePicture: data.profilePicture || null,
                gender: data.gender || null,
                dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : null,
                bloodGroup: data.bloodGroup || null,
                maritalStatus: data.maritalStatus || null,
                nationality: data.nationality || null,
                mobile: data.mobile || null,
                email: data.email,
                departmentId: data.departmentId || null,
                designationId: data.designationId || null,
                employmentTypeId: data.employmentTypeId || null,
                joiningDate: new Date(data.joiningDate),
                probationEnd: data.probationEnd ? new Date(data.probationEnd) : null,
                confirmationDate: data.confirmationDate
                    ? new Date(data.confirmationDate)
                    : null,
                managerId: data.managerId || null,
                workLocation: data.workLocation || null,
                status: data.status || 'ACTIVE',
                addresses: {
                    create: data.addresses || [],
                },
                emergencyContacts: {
                    create: data.emergencyContacts || [],
                },
                salaryInfo: data.salaryInfo
                    ? {
                        create: {
                            structure: data.salaryInfo.structure,
                            basicSalary: data.salaryInfo.basicSalary,
                            allowances: data.salaryInfo.allowances || 0,
                            bankName: data.salaryInfo.bankName || null,
                            accountNumber: data.salaryInfo.accountNumber || null,
                            ifscCode: data.salaryInfo.ifscCode || null,
                            upi: data.salaryInfo.upi || null,
                        },
                    }
                    : undefined,
                govDocs: data.govDocs
                    ? {
                        create: {
                            aadhaarNumber: data.govDocs.aadhaarNumber || null,
                            panNumber: data.govDocs.panNumber || null,
                            passport: data.govDocs.passport || null,
                            drivingLicense: data.govDocs.drivingLicense || null,
                        },
                    }
                    : undefined,
            },
        });
        const sideWrites = [
            this.prisma.employeeTimeline.create({
                data: {
                    employeeId: employee.id,
                    event: 'Joined Company',
                    description: `Employee profile created for ${employee.firstName} ${employee.lastName} with ID ${employee.employeeId}.`,
                },
            }),
            this.prisma.employeeStatusHistory.create({
                data: {
                    employeeId: employee.id,
                    newStatus: employee.status,
                    reason: 'Initial Employee Onboarding',
                },
            }),
        ];
        if (baseSalaryVal > 0) {
            sideWrites.push(this.prisma.payrollStructure.upsert({
                where: { employeeId: employee.id },
                update: {
                    baseSalary: baseSalaryVal,
                    ptCommissionPercentage: Number(data.ptCommissionPercentage || 0),
                },
                create: {
                    employeeId: employee.id,
                    baseSalary: baseSalaryVal,
                    ptCommissionPercentage: Number(data.ptCommissionPercentage || 0),
                },
            }));
        }
        await Promise.all(sideWrites);
        void this.prisma.auditLog
            .create({
            data: {
                action: 'Employee Created',
                resource: 'Employee',
                details: JSON.stringify({
                    employeeId: employee.employeeId,
                    name: `${employee.firstName} ${employee.lastName}`,
                }),
            },
        })
            .catch(() => { });
        return employee;
    }
    async updateEmployee(id, data) {
        const employee = await this.prisma.employee.findUnique({
            where: { id },
            select: {
                id: true,
                employeeId: true,
                status: true,
                departmentId: true,
                designationId: true,
                joiningDate: true,
            },
        });
        if (!employee)
            throw new common_1.NotFoundException('Employee not found');
        const timelineEvents = [];
        const followUps = [];
        if (data.status && data.status !== employee.status) {
            timelineEvents.push({
                event: 'Status Change',
                description: `Status changed from ${employee.status} to ${data.status}.`,
            });
            followUps.push(this.prisma.employeeStatusHistory.create({
                data: {
                    employeeId: id,
                    oldStatus: employee.status,
                    newStatus: data.status,
                    reason: 'Manager update',
                },
            }));
        }
        if (data.departmentId && data.departmentId !== employee.departmentId) {
            timelineEvents.push({
                event: 'Department Change',
                description: 'Department changed.',
            });
        }
        if (data.designationId && data.designationId !== employee.designationId) {
            timelineEvents.push({
                event: 'Designation Change',
                description: 'Designation changed.',
            });
        }
        const hashedPinUpdate = data.pin && /^\d{4,6}$/.test(String(data.pin).trim())
            ? await bcrypt.hash(String(data.pin).trim(), 10)
            : undefined;
        const updatedEmployee = await this.prisma.employee.update({
            where: { id },
            data: {
                ...(hashedPinUpdate ? { hashedPin: hashedPinUpdate } : {}),
                firstName: data.firstName,
                lastName: data.lastName,
                profilePicture: data.profilePicture || null,
                gender: data.gender || null,
                dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : null,
                bloodGroup: data.bloodGroup || null,
                maritalStatus: data.maritalStatus || null,
                nationality: data.nationality || null,
                mobile: data.mobile || null,
                email: data.email,
                departmentId: data.departmentId || null,
                designationId: data.designationId || null,
                employmentTypeId: data.employmentTypeId || null,
                joiningDate: data.joiningDate
                    ? new Date(data.joiningDate)
                    : employee.joiningDate,
                probationEnd: data.probationEnd ? new Date(data.probationEnd) : null,
                confirmationDate: data.confirmationDate
                    ? new Date(data.confirmationDate)
                    : null,
                managerId: data.managerId || null,
                workLocation: data.workLocation || null,
                status: data.status || employee.status,
            },
        });
        if (data.salaryInfo) {
            followUps.push(this.prisma.salaryInformation.upsert({
                where: { employeeId: id },
                create: {
                    employeeId: id,
                    structure: data.salaryInfo.structure,
                    basicSalary: data.salaryInfo.basicSalary,
                    allowances: data.salaryInfo.allowances || 0,
                    bankName: data.salaryInfo.bankName || null,
                    accountNumber: data.salaryInfo.accountNumber || null,
                    ifscCode: data.salaryInfo.ifscCode || null,
                    upi: data.salaryInfo.upi || null,
                },
                update: {
                    structure: data.salaryInfo.structure,
                    basicSalary: data.salaryInfo.basicSalary,
                    allowances: data.salaryInfo.allowances || 0,
                    bankName: data.salaryInfo.bankName || null,
                    accountNumber: data.salaryInfo.accountNumber || null,
                    ifscCode: data.salaryInfo.ifscCode || null,
                    upi: data.salaryInfo.upi || null,
                },
            }));
        }
        if (data.govDocs) {
            followUps.push(this.prisma.governmentDocument.upsert({
                where: { employeeId: id },
                create: {
                    employeeId: id,
                    aadhaarNumber: data.govDocs.aadhaarNumber || null,
                    panNumber: data.govDocs.panNumber || null,
                    passport: data.govDocs.passport || null,
                    drivingLicense: data.govDocs.drivingLicense || null,
                },
                update: {
                    aadhaarNumber: data.govDocs.aadhaarNumber || null,
                    panNumber: data.govDocs.panNumber || null,
                    passport: data.govDocs.passport || null,
                    drivingLicense: data.govDocs.drivingLicense || null,
                },
            }));
        }
        if (data.addresses) {
            followUps.push(this.prisma.employeeAddress
                .deleteMany({ where: { employeeId: id } })
                .then(() => this.prisma.employeeAddress.createMany({
                data: data.addresses.map((a) => ({ ...a, employeeId: id })),
            })));
        }
        if (data.emergencyContacts) {
            followUps.push(this.prisma.emergencyContact
                .deleteMany({ where: { employeeId: id } })
                .then(() => this.prisma.emergencyContact.createMany({
                data: data.emergencyContacts.map((c) => ({ ...c, employeeId: id })),
            })));
        }
        const timelineRows = timelineEvents.length > 0
            ? timelineEvents
            : [{ event: 'Profile Update', description: 'Employee details updated.' }];
        followUps.push(this.prisma.employeeTimeline.createMany({
            data: timelineRows.map((t) => ({
                employeeId: id,
                event: t.event,
                description: t.description,
            })),
        }));
        if (followUps.length > 0) {
            await Promise.all(followUps);
        }
        void this.prisma.auditLog
            .create({
            data: {
                action: 'Employee Updated',
                resource: 'Employee',
                details: JSON.stringify({ id, employeeId: updatedEmployee.employeeId }),
            },
        })
            .catch(() => { });
        return updatedEmployee;
    }
    async deleteEmployee(id) {
        const employee = await this.prisma.employee.findUnique({
            where: { id },
            select: { id: true, employeeId: true, firstName: true, lastName: true },
        });
        if (!employee)
            throw new common_1.NotFoundException('Employee not found');
        const result = await this.prisma.employee.delete({ where: { id } });
        void this.prisma.auditLog
            .create({
            data: {
                action: 'Employee Deleted',
                resource: 'Employee',
                details: JSON.stringify({
                    employeeId: employee.employeeId,
                    name: `${employee.firstName} ${employee.lastName}`,
                }),
            },
        })
            .catch(() => { });
        return result;
    }
    async bulkDelete(ids) {
        return this.prisma.employee.deleteMany({
            where: { id: { in: ids } },
        });
    }
    async bulkUpdateStatus(ids, status) {
        return this.prisma.employee.updateMany({
            where: { id: { in: ids } },
            data: { status },
        });
    }
    async getEmployeeNotes(employeeId) {
        return this.prisma.employeeNote.findMany({
            where: { employeeId },
            orderBy: { createdAt: 'desc' },
        });
    }
    async createEmployeeNote(employeeId, authorId, content, type) {
        const note = await this.prisma.employeeNote.create({
            data: { employeeId, authorId, content, type },
        });
        await this.prisma.employeeTimeline.create({
            data: {
                employeeId,
                event: 'Notes',
                description: `A new note of type ${type} was added.`,
            },
        });
        return note;
    }
    async getEmployeeDocuments(employeeId) {
        return this.prisma.employeeDocument.findMany({
            where: { employeeId },
            orderBy: { createdAt: 'desc' },
        });
    }
    async addEmployeeDocument(employeeId, name, fileName, fileUrl, fileSize, mimeType) {
        const doc = await this.prisma.employeeDocument.create({
            data: {
                employeeId,
                name,
                fileName,
                fileUrl,
                fileSize,
                mimeType,
            },
        });
        await this.prisma.employeeTimeline.create({
            data: {
                employeeId,
                event: 'Document Upload',
                description: `Document '${name}' (${fileName}) uploaded successfully.`,
            },
        });
        await this.prisma.auditLog.create({
            data: {
                action: 'Document Uploaded',
                resource: 'Employee',
                details: JSON.stringify({ employeeId, documentId: doc.id, documentName: name }),
            },
        });
        return doc;
    }
    async deleteEmployeeDocument(employeeId, documentId) {
        const doc = await this.prisma.employeeDocument.findUnique({
            where: { id: documentId },
        });
        if (!doc)
            throw new common_1.NotFoundException('Document not found');
        await this.prisma.employeeDocument.delete({ where: { id: documentId } });
        await this.prisma.employeeTimeline.create({
            data: {
                employeeId,
                event: 'Document Delete',
                description: `Document '${doc.name}' was deleted.`,
            },
        });
        return { success: true };
    }
    async getOrgStructure() {
        const employees = await this.prisma.employee.findMany({
            where: { status: 'ACTIVE' },
            select: {
                id: true,
                firstName: true,
                lastName: true,
                profilePicture: true,
                employeeId: true,
                managerId: true,
                designation: { select: { name: true } },
                department: { select: { name: true } },
            },
        });
        return employees;
    }
    async getEmployeeAttendance(id, month, year) {
        const startDate = new Date(year, month - 1, 1);
        const endDate = new Date(year, month, 0, 23, 59, 59, 999);
        const records = await this.prisma.attendance.findMany({
            where: {
                employeeId: id,
                date: { gte: startDate, lte: endDate },
            },
            orderBy: { date: 'asc' },
        });
        const totalPresent = records.filter((r) => r.status === 'PRESENT' || r.clockIn).length;
        const totalAbsent = records.filter((r) => r.status === 'ABSENT').length;
        const totalLate = records.filter((r) => r.lateMinutes > 0).length;
        const totalWorkingHours = records.reduce((sum, r) => sum + (r.workingHours || 0), 0);
        const totalOvertime = records.reduce((sum, r) => sum + (r.overtime || 0), 0);
        return {
            records,
            summary: {
                totalPresent,
                totalAbsent,
                totalLate,
                totalWorkingHours: Math.round(totalWorkingHours * 100) / 100,
                totalOvertime: Math.round(totalOvertime * 100) / 100,
                avgWorkingHours: totalPresent > 0
                    ? Math.round((totalWorkingHours / totalPresent) * 100) / 100
                    : 0,
            },
        };
    }
    async getEmployeeLeaveBalance(id) {
        return this.prisma.leaveBalance.findMany({
            where: { employeeId: id },
            include: { leaveType: true },
            orderBy: { year: 'desc' },
        });
    }
    async getEmployeeShifts(id) {
        const now = new Date();
        return this.prisma.shiftAssignment.findMany({
            where: {
                employeeId: id,
                OR: [{ endDate: null }, { endDate: { gte: now } }],
            },
            include: { shift: true },
            orderBy: { startDate: 'desc' },
        });
    }
};
exports.EmployeesService = EmployeesService;
exports.EmployeesService = EmployeesService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], EmployeesService);
//# sourceMappingURL=employees.service.js.map