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
exports.MembersService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../prisma/prisma.service");
const email_service_1 = require("../billing/email.service");
const client_1 = require("@prisma/client");
const membership_renewal_helper_1 = require("../common/membership-renewal.helper");
let MembersService = class MembersService {
    prisma;
    emailService;
    constructor(prisma, emailService) {
        this.prisma = prisma;
        this.emailService = emailService;
    }
    async create(createMemberDto, userId) {
        const { addresses, emergencyContacts, references, reference, medical, fitnessAssessment, measurements, documents, notes, planId, planStartDate, ...rawMemberData } = createMemberDto;
        const memberData = {
            ...rawMemberData,
            lastName: (rawMemberData.lastName || '').trim() || '-',
        };
        const cleanedEmail = memberData.email && String(memberData.email).trim()
            ? String(memberData.email).trim()
            : undefined;
        memberData.email = cleanedEmail;
        const [existingMobile, existingEmail, allMemberIds, selectedPlan] = await Promise.all([
            this.prisma.member.findUnique({
                where: { mobile: createMemberDto.mobile },
                select: { id: true },
            }),
            cleanedEmail
                ? this.prisma.member.findUnique({
                    where: { email: cleanedEmail },
                    select: { id: true },
                })
                : Promise.resolve(null),
            this.prisma.member.findMany({
                select: { memberId: true },
            }),
            planId
                ? this.prisma.membershipPlan.findUnique({ where: { id: planId } })
                : Promise.resolve(null),
        ]);
        if (existingMobile) {
            throw new common_1.ConflictException('A member with this mobile number already exists');
        }
        if (existingEmail) {
            throw new common_1.ConflictException('A member with this email already exists');
        }
        let maxNum = 0;
        for (const m of allMemberIds) {
            const code = String(m.memberId || '').trim().toUpperCase();
            if (!code.startsWith('AF'))
                continue;
            const match = code.match(/(\d+)$/);
            if (match) {
                const num = parseInt(match[1], 10);
                if (!Number.isNaN(num) && num > maxNum) {
                    maxNum = num;
                }
            }
        }
        const memberId = `AFE-${(maxNum + 1).toString().padStart(3, '0')}`;
        const refs = references || reference;
        const normalizedAddresses = Array.isArray(addresses)
            ? addresses
                .filter((a) => a &&
                (a.addressLine || a.city || a.state || a.country || a.postalCode))
                .map((a) => ({
                type: a.type || 'HOME',
                addressLine: a.addressLine || '',
                city: a.city || '',
                state: a.state || '',
                country: a.country || '',
                postalCode: a.postalCode || '',
            }))
            : [];
        const normalizedEmergencyContacts = Array.isArray(emergencyContacts)
            ? emergencyContacts
                .filter((c) => c && (c.name || c.relationship || c.mobile))
                .map((c) => ({
                name: c.name || '',
                relationship: c.relationship || '',
                mobile: c.mobile || '',
                altMobile: c.altMobile || undefined,
                email: c.email || undefined,
                address: c.address || undefined,
                priority: c.priority ?? 1,
                notes: c.notes || undefined,
            }))
            : [];
        let subscriptionCreate = undefined;
        let planSummaryForEmail;
        if (selectedPlan) {
            const start = (0, membership_renewal_helper_1.parseCalendarDate)(planStartDate, 5) || new Date();
            const end = (0, membership_renewal_helper_1.addCalendarMonths)(start, selectedPlan.durationInMonths || 1);
            planSummaryForEmail = {
                name: selectedPlan.name,
                startDate: start,
                endDate: end,
            };
            subscriptionCreate = {
                create: [
                    {
                        planId: selectedPlan.id,
                        startDate: start,
                        endDate: end,
                        status: 'ACTIVE',
                    },
                ],
            };
        }
        const member = await this.prisma.member.create({
            data: {
                ...memberData,
                memberId,
                addresses: normalizedAddresses.length > 0
                    ? {
                        create: normalizedAddresses,
                    }
                    : undefined,
                emergencyContacts: normalizedEmergencyContacts.length > 0
                    ? {
                        create: normalizedEmergencyContacts,
                    }
                    : undefined,
                references: refs && (Array.isArray(refs) ? refs.length > 0 : true)
                    ? {
                        create: Array.isArray(refs) ? refs[0] : refs,
                    }
                    : undefined,
                medical: medical && (Array.isArray(medical) ? medical.length > 0 : true)
                    ? {
                        create: Array.isArray(medical) ? medical[0] : medical,
                    }
                    : undefined,
                fitnessAssessment: fitnessAssessment && (Array.isArray(fitnessAssessment) ? fitnessAssessment.length > 0 : true)
                    ? {
                        create: Array.isArray(fitnessAssessment) ? fitnessAssessment[0] : fitnessAssessment,
                    }
                    : undefined,
                measurements: measurements && measurements.length > 0
                    ? {
                        create: measurements,
                    }
                    : undefined,
                documents: documents && documents.length > 0
                    ? {
                        create: documents,
                    }
                    : undefined,
                notes: notes && notes.length > 0
                    ? {
                        create: notes.map((n) => ({ ...n, authorId: userId })),
                    }
                    : undefined,
                subscriptions: subscriptionCreate,
                timeline: {
                    create: [
                        {
                            event: 'Profile Created',
                            description: `Member profile was created manually.`,
                        },
                    ],
                },
                statusHistory: {
                    create: [
                        {
                            newStatus: memberData.status || 'ACTIVE',
                            reason: 'Initial Registration',
                            changedById: userId,
                        },
                    ],
                },
            },
            include: {
                addresses: true,
                emergencyContacts: true,
                references: true,
                medical: true,
                fitnessAssessment: true,
                measurements: true,
                documents: true,
                notes: true,
                subscriptions: { include: { plan: true } },
            },
        });
        void this.emailService.sendWelcomeEmail(member, planSummaryForEmail);
        return member;
    }
    async findAll(query = {}) {
        const { search, status, gender, branch, planId, page = 1, limit = 50, sortBy = 'memberId', sortOrder = 'asc', } = query;
        const allowedSortFields = new Set(['memberId', 'firstName', 'joiningDate', 'createdAt', 'status']);
        const safeSortBy = allowedSortFields.has(sortBy) ? sortBy : 'memberId';
        const safeSortOrder = sortOrder === 'desc' ? 'desc' : 'asc';
        const fetchAll = String(limit).toLowerCase() === 'all' || Number(limit) === 0;
        const numericPage = Math.max(1, Number(page) || 1);
        const numericLimit = fetchAll ? undefined : Math.max(1, Number(limit) || 50);
        const skip = numericLimit ? (numericPage - 1) * numericLimit : undefined;
        const take = numericLimit;
        const where = {};
        const trimmedSearch = typeof search === 'string' ? search.trim() : '';
        const andConditions = [];
        if (trimmedSearch) {
            const tokens = trimmedSearch.split(/\s+/).filter(Boolean);
            const tokenConditions = tokens.map((token) => ({
                OR: [
                    { firstName: { contains: token, mode: 'insensitive' } },
                    { lastName: { contains: token, mode: 'insensitive' } },
                    { memberId: { contains: token, mode: 'insensitive' } },
                    { mobile: { contains: token, mode: 'insensitive' } },
                    { altMobile: { contains: token, mode: 'insensitive' } },
                    { email: { contains: token, mode: 'insensitive' } },
                ],
            }));
            andConditions.push(...tokenConditions);
        }
        const normalizedStatus = typeof status === 'string' ? status.trim().toUpperCase() : '';
        if (normalizedStatus === 'PENDING') {
            andConditions.push({
                OR: [
                    { status: 'PENDING' },
                    { subscriptions: { some: { status: 'PENDING' } } },
                    {
                        invoices: {
                            some: { status: { in: ['PENDING', 'PARTIAL', 'OVERDUE'] } },
                        },
                    },
                ],
            });
        }
        else if (normalizedStatus && normalizedStatus !== 'ALL') {
            where.status = normalizedStatus;
        }
        if (typeof gender === 'string' && gender.trim() && gender.trim().toUpperCase() !== 'ALL') {
            where.gender = { equals: gender.trim(), mode: 'insensitive' };
        }
        if (typeof branch === 'string' && branch.trim() && branch.trim().toUpperCase() !== 'ALL') {
            where.branch = { equals: branch.trim(), mode: 'insensitive' };
        }
        if (typeof planId === 'string' && planId.trim() && planId.trim().toUpperCase() !== 'ALL') {
            where.subscriptions = {
                some: { planId: planId.trim() },
            };
        }
        if (andConditions.length > 0) {
            where.AND = andConditions;
        }
        const skipPhotos = (fetchAll && query.includePhoto !== 'true') || query.compact === 'true';
        const latestSubscriptionSelect = {
            where: { status: { not: 'CANCELLED' } },
            take: 1,
            orderBy: { endDate: 'desc' },
            select: {
                id: true,
                status: true,
                startDate: true,
                endDate: true,
                plan: {
                    select: {
                        id: true,
                        name: true,
                        durationInMonths: true,
                    },
                },
            },
        };
        const pendingInvoicesQuery = {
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
        };
        const [members, total] = await Promise.all([
            this.prisma.member.findMany({
                where,
                skip,
                take,
                orderBy: { [safeSortBy]: safeSortOrder },
                select: {
                    id: true,
                    memberId: true,
                    accessCardId: true,
                    firstName: true,
                    lastName: true,
                    mobile: true,
                    altMobile: true,
                    email: true,
                    gender: true,
                    branch: true,
                    status: true,
                    joiningDate: true,
                    gstNumber: true,
                    panNumber: true,
                    createdAt: true,
                    updatedAt: true,
                    subscriptions: latestSubscriptionSelect,
                    ...(!fetchAll ? { invoices: pendingInvoicesQuery } : {}),
                },
            }),
            this.prisma.member.count({ where }),
        ]);
        let enrichedMembers = members;
        if (!skipPhotos && members.length > 0) {
            const ids = members.map((m) => m.id);
            const photoRows = await this.prisma.$queryRaw `
        SELECT id,
               CASE WHEN "profilePicture" LIKE 'data:%' THEN NULL ELSE "profilePicture" END AS external_url,
               ("profilePicture" IS NOT NULL AND "profilePicture" <> '') AS has_photo
        FROM "Member"
        WHERE id IN (${client_1.Prisma.join(ids)})
      `;
            const photoMap = new Map(photoRows.map((r) => [r.id, r]));
            enrichedMembers = members.map((m) => {
                const info = photoMap.get(m.id);
                const version = m.updatedAt ? new Date(m.updatedAt).getTime() : 1;
                return {
                    ...m,
                    profilePicture: info?.external_url
                        ? info.external_url
                        : info?.has_photo
                            ? `/api/members/${m.id}/photo?v=${version}`
                            : null,
                };
            });
        }
        return {
            data: enrichedMembers,
            meta: {
                total,
                page: fetchAll ? 1 : numericPage,
                limit: numericLimit ?? total,
                totalPages: numericLimit ? Math.ceil(total / numericLimit) : 1,
            },
        };
    }
    async getMemberPhoto(id) {
        const member = await this.prisma.member.findUnique({
            where: { id },
            select: { profilePicture: true },
        });
        return member?.profilePicture || null;
    }
    async findOne(id) {
        const member = await this.prisma.member.findUnique({
            where: { id },
            include: {
                addresses: true,
                emergencyContacts: true,
                references: true,
                medical: true,
                fitnessAssessment: true,
                measurements: {
                    orderBy: { date: 'desc' },
                },
                documents: true,
                notes: {
                    orderBy: { createdAt: 'desc' },
                },
                subscriptions: {
                    include: { plan: true },
                    orderBy: [{ endDate: 'desc' }, { startDate: 'desc' }],
                },
                ptPackages: true,
            },
        });
        if (!member) {
            throw new common_1.NotFoundException(`Member with ID ${id} not found`);
        }
        return member;
    }
    async update(id, updateMemberDto, userId) {
        const member = await this.findOne(id);
        const { addresses, emergencyContacts, references, medical, fitnessAssessment, measurements, documents, notes, ...memberData } = updateMemberDto;
        const statusChanged = memberData.status && memberData.status !== member.status;
        const oldStatus = member.status;
        let timelineEvent = 'Profile Updated';
        let timelineDesc = 'Member profile was updated.';
        if (statusChanged) {
            timelineEvent = 'Status Changed';
            timelineDesc = `Status changed from ${oldStatus} to ${memberData.status}`;
        }
        const updated = await this.prisma.member.update({
            where: { id },
            data: {
                ...memberData,
                timeline: {
                    create: {
                        event: timelineEvent,
                        description: timelineDesc,
                    },
                },
                statusHistory: statusChanged && memberData.status
                    ? {
                        create: {
                            oldStatus,
                            newStatus: memberData.status,
                            reason: 'Manual Update',
                            changedById: userId,
                        },
                    }
                    : undefined,
            },
        });
        return updated;
    }
    async remove(id, _userId) {
        await this.findOne(id);
        return this.prisma.member.delete({
            where: { id },
        });
    }
    async getTimeline(id) {
        return this.prisma.memberTimeline.findMany({
            where: { memberId: id },
            orderBy: { createdAt: 'desc' },
        });
    }
    async addDocument(memberId, data) {
        return this.prisma.memberDocument.create({
            data: {
                memberId,
                ...data,
            },
        });
    }
    async deleteDocument(memberId, docId) {
        return this.prisma.memberDocument.delete({
            where: { id: docId, memberId },
        });
    }
    async addNote(memberId, data) {
        return this.prisma.memberNote.create({
            data: {
                memberId,
                ...data,
            },
        });
    }
    async deleteNote(memberId, noteId) {
        return this.prisma.memberNote.delete({
            where: { id: noteId, memberId },
        });
    }
    async getNotes(memberId) {
        return this.prisma.memberNote.findMany({
            where: { memberId },
            orderBy: { createdAt: 'desc' },
        });
    }
    async getMeasurements(memberId) {
        return this.prisma.memberMeasurement.findMany({
            where: { memberId },
            orderBy: { date: 'desc' },
        });
    }
    async addMeasurement(memberId, data) {
        return this.prisma.memberMeasurement.create({
            data: {
                memberId,
                ...data,
            },
        });
    }
    async issueAccessCard(id, accessCardId) {
        const existing = await this.prisma.member.findUnique({ where: { accessCardId } });
        if (existing && existing.id !== id) {
            throw new common_1.ConflictException('Access card already assigned to another member');
        }
        return this.prisma.member.update({
            where: { id },
            data: { accessCardId },
        });
    }
    async freezeSubscription(memberId, subId, frozenUntil) {
        const subscription = await this.prisma.memberSubscription.findUnique({
            where: { id: subId, memberId },
        });
        if (!subscription)
            throw new common_1.NotFoundException('Subscription not found');
        const now = new Date();
        const diffTime = Math.abs(frozenUntil.getTime() - now.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        const newEndDate = new Date(subscription.endDate);
        newEndDate.setDate(newEndDate.getDate() + diffDays);
        return this.prisma.memberSubscription.update({
            where: { id: subId },
            data: {
                isFrozen: true,
                status: 'FROZEN',
                frozenDate: now,
                frozenUntil: frozenUntil,
                endDate: newEndDate,
            },
        });
    }
    async transferSubscription(memberId, subId, targetMemberId) {
        const subscription = await this.prisma.memberSubscription.findUnique({
            where: { id: subId, memberId },
        });
        if (!subscription)
            throw new common_1.NotFoundException('Subscription not found');
        const targetMember = await this.prisma.member.findUnique({ where: { id: targetMemberId } });
        if (!targetMember)
            throw new common_1.NotFoundException('Target member not found');
        return this.prisma.memberSubscription.update({
            where: { id: subId },
            data: {
                memberId: targetMemberId,
            },
        });
    }
    async updateSubscriptionAgreement(memberId, subId, agreementUrl) {
        const subscription = await this.prisma.memberSubscription.findUnique({
            where: { id: subId, memberId },
        });
        if (!subscription)
            throw new common_1.NotFoundException('Subscription not found');
        return this.prisma.memberSubscription.update({
            where: { id: subId },
            data: {
                agreementUrl,
            },
        });
    }
    async getInvoices(memberId) {
        return this.prisma.invoice.findMany({
            where: { memberId },
            include: {
                member: true,
                plan: true,
                subscription: { include: { plan: true } },
            },
            orderBy: { createdAt: 'desc' },
        });
    }
    async getAttendance(memberId) {
        return this.prisma.memberCheckIn.findMany({
            where: { memberId },
            orderBy: { timestamp: 'desc' },
        });
    }
};
exports.MembersService = MembersService;
exports.MembersService = MembersService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        email_service_1.EmailService])
], MembersService);
//# sourceMappingURL=members.service.js.map