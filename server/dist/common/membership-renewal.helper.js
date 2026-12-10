"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.addCalendarMonths = addCalendarMonths;
exports.subtractCalendarMonths = subtractCalendarMonths;
exports.parseCalendarDate = parseCalendarDate;
exports.resolveInvoiceDates = resolveInvoiceDates;
exports.normalizeGstRateValue = normalizeGstRateValue;
exports.resolveEffectiveGstRate = resolveEffectiveGstRate;
exports.calculateInvoiceTotals = calculateInvoiceTotals;
exports.generateInvoiceNumber = generateInvoiceNumber;
exports.computeRemainingProration = computeRemainingProration;
exports.activateOrRenewMembershipInTx = activateOrRenewMembershipInTx;
exports.syncExpiredSubscriptionsInDb = syncExpiredSubscriptionsInDb;
const common_1 = require("@nestjs/common");
function addCalendarMonths(baseDate, months = 1) {
    const src = new Date(baseDate);
    const safeMonths = Math.max(1, Math.round(Number(months || 1)));
    const targetDay = src.getUTCDate();
    const targetYear = src.getUTCFullYear();
    const targetMonth = src.getUTCMonth() + safeMonths;
    const firstOfTargetMonth = new Date(Date.UTC(targetYear, targetMonth, 1, src.getUTCHours(), src.getUTCMinutes(), src.getUTCSeconds(), src.getUTCMilliseconds()));
    const daysInTargetMonth = new Date(Date.UTC(firstOfTargetMonth.getUTCFullYear(), firstOfTargetMonth.getUTCMonth() + 1, 0)).getUTCDate();
    firstOfTargetMonth.setUTCDate(Math.min(targetDay, daysInTargetMonth));
    return firstOfTargetMonth;
}
function subtractCalendarMonths(baseDate, months = 1) {
    const src = new Date(baseDate);
    const safeMonths = Math.max(1, Math.round(Number(months || 1)));
    const targetDay = src.getUTCDate();
    const targetYear = src.getUTCFullYear();
    const targetMonth = src.getUTCMonth() - safeMonths;
    const firstOfTargetMonth = new Date(Date.UTC(targetYear, targetMonth, 1, src.getUTCHours(), src.getUTCMinutes(), src.getUTCSeconds(), src.getUTCMilliseconds()));
    const daysInTargetMonth = new Date(Date.UTC(firstOfTargetMonth.getUTCFullYear(), firstOfTargetMonth.getUTCMonth() + 1, 0)).getUTCDate();
    firstOfTargetMonth.setUTCDate(Math.min(targetDay, daysInTargetMonth));
    return firstOfTargetMonth;
}
function parseCalendarDate(input, utcHour = 12) {
    if (!input)
        return undefined;
    if (input instanceof Date) {
        return Number.isNaN(input.getTime()) ? undefined : new Date(input);
    }
    const trimmed = String(input).trim();
    if (!trimmed)
        return undefined;
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
        const hourStr = String(utcHour).padStart(2, '0');
        return new Date(`${trimmed}T${hourStr}:00:00.000Z`);
    }
    const parsed = new Date(trimmed);
    return Number.isNaN(parsed.getTime()) ? undefined : parsed;
}
function resolveInvoiceDates(invoice) {
    const invoiceDate = invoice?.createdAt ? new Date(invoice.createdAt) : new Date();
    const dueDate = invoice?.dueDate ? new Date(invoice.dueDate) : invoiceDate;
    const activePlan = invoice?.plan || invoice?.subscription?.plan || null;
    const planDuration = activePlan?.durationInMonths || activePlan?.duration || null;
    const status = String(invoice?.status || invoice?.paymentStatus || '').toUpperCase();
    const startSrc = invoice?.subscription?.startDate || invoice?.planStartDate;
    let periodStart = startSrc ? new Date(startSrc) : null;
    if (!periodStart) {
        if (planDuration && dueDate) {
            periodStart = subtractCalendarMonths(dueDate, planDuration);
        }
        else {
            periodStart = invoiceDate;
        }
    }
    const periodEnd = invoice?.subscription?.endDate
        ? new Date(invoice.subscription.endDate)
        : dueDate;
    const validUpto = invoice?.subscription?.endDate && status === 'PAID'
        ? new Date(invoice.subscription.endDate)
        : dueDate;
    return {
        invoiceDate,
        dueDate,
        validUpto,
        periodStart,
        periodEnd,
        planDuration,
        hasPlanPeriod: Boolean(activePlan || invoice?.subscription?.startDate),
    };
}
function normalizeGstRateValue(rate) {
    const safe = Math.max(0, Number(rate) || 0);
    const nearestInt = Math.round(safe);
    if (Math.abs(safe - nearestInt) <= 0.25)
        return nearestInt;
    return Number(safe.toFixed(1));
}
function resolveEffectiveGstRate(params) {
    const gstAmt = Number(params.gstAmount || 0);
    const taxable = Number(params.taxableAmount || 0);
    const hasStored = params.gstRate !== undefined &&
        params.gstRate !== null &&
        !Number.isNaN(Number(params.gstRate));
    const stored = hasStored ? Number(params.gstRate) : null;
    if (gstAmt > 0 && taxable > 0) {
        const implied = (gstAmt / taxable) * 100;
        const normalizedImplied = normalizeGstRateValue(implied);
        if (stored === null || Math.abs(stored - implied) > 0.6) {
            return normalizedImplied;
        }
        return normalizeGstRateValue(stored);
    }
    if (hasStored && stored !== null) {
        if (gstAmt === 0 && stored === 0)
            return 0;
        return normalizeGstRateValue(stored);
    }
    return params.fallbackRate ?? 5;
}
function calculateInvoiceTotals(params) {
    const amount = Math.max(0, Number(params.amount || 0));
    const rawGst = params.gstRate;
    const resolvedGst = rawGst === undefined || rawGst === null || rawGst === '' || Number.isNaN(Number(rawGst))
        ? 5
        : Number(rawGst);
    const gstRate = Math.max(0, resolvedGst);
    const discount = Math.max(0, Number(params.discount || 0));
    const lateFee = Math.max(0, Number(params.lateFee || 0));
    let discountVal = 0;
    if (discount > 0) {
        discountVal =
            params.discountType === 'PERCENTAGE'
                ? (amount * discount) / 100
                : discount;
    }
    const taxableAmount = Math.max(0, amount - discountVal);
    const gstAmount = (taxableAmount * gstRate) / 100;
    const cgst = gstAmount / 2;
    const sgst = gstAmount / 2;
    const totalAmount = taxableAmount + gstAmount + lateFee;
    return { gstRate, gstAmount, cgst, sgst, totalAmount, discountVal, taxableAmount };
}
async function generateInvoiceNumber(tx) {
    const year = new Date().getFullYear();
    const prefix = `INV-${year}-`;
    const last = await tx.invoice.findFirst({
        where: { invoiceNumber: { startsWith: prefix } },
        orderBy: { invoiceNumber: 'desc' },
        select: { invoiceNumber: true },
    });
    const lastSeq = last?.invoiceNumber
        ? parseInt(last.invoiceNumber.split('-')[2] || '0', 10)
        : 0;
    const nextSeq = (Number.isNaN(lastSeq) ? 0 : lastSeq) + 1;
    return `${prefix}${String(nextSeq).padStart(4, '0')}`;
}
function computeRemainingProration(sub, now = new Date()) {
    if (!sub || new Date(sub.endDate) <= now) {
        return { remainingDays: 0, totalDays: 0, remainingValue: 0 };
    }
    const startMs = new Date(sub.startDate).getTime();
    const endMs = new Date(sub.endDate).getTime();
    const nowMs = now.getTime();
    const dayMs = 1000 * 60 * 60 * 24;
    const totalDays = Math.max(1, Math.round((endMs - startMs) / dayMs));
    const remainingDays = Math.max(0, Math.ceil((endMs - nowMs) / dayMs));
    const planPrice = Number(sub.plan?.price || 0);
    const remainingValue = Math.round((planPrice * remainingDays) / totalDays);
    return { remainingDays, totalDays, remainingValue };
}
function parseStartDateInput(input) {
    if (!input)
        return new Date();
    if (input instanceof Date)
        return new Date(input);
    const trimmed = String(input).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
        return new Date(`${trimmed}T05:00:00.000Z`);
    }
    const parsed = new Date(trimmed);
    return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}
async function activateOrRenewMembershipInTx(tx, params) {
    const [member, plan, existingSubs] = await Promise.all([
        tx.member.findUnique({ where: { id: params.memberId } }),
        tx.membershipPlan.findUnique({ where: { id: params.planId } }),
        tx.memberSubscription.findMany({
            where: { memberId: params.memberId },
            include: { plan: true },
            orderBy: [{ endDate: 'desc' }, { startDate: 'desc' }],
        }),
    ]);
    if (!member) {
        throw new common_1.NotFoundException(`Member with ID ${params.memberId} not found`);
    }
    if (!plan) {
        throw new common_1.NotFoundException(`Membership Plan with ID ${params.planId} not found`);
    }
    const now = new Date();
    const startOfToday = new Date(now);
    startOfToday.setUTCHours(0, 0, 0, 0);
    const pastDueActiveIds = existingSubs
        .filter((s) => s.status === 'ACTIVE' && new Date(s.endDate) < startOfToday)
        .map((s) => s.id);
    if (pastDueActiveIds.length > 0) {
        await tx.memberSubscription.updateMany({
            where: { id: { in: pastDueActiveIds } },
            data: { status: 'EXPIRED', isFrozen: false },
        });
    }
    const currentUnexpired = existingSubs.find((s) => (s.status === 'ACTIVE' || s.status === 'FROZEN') &&
        new Date(s.endDate) >= startOfToday);
    const mode = params.mode || 'EXTEND_EXPIRY';
    let resolvedStartDate;
    if (mode === 'CUSTOM_DATE' && params.startDate) {
        resolvedStartDate = parseStartDateInput(params.startDate);
    }
    else if (mode === 'EXTEND_EXPIRY' && currentUnexpired) {
        resolvedStartDate = new Date(currentUnexpired.endDate);
    }
    else {
        resolvedStartDate = params.startDate
            ? parseStartDateInput(params.startDate)
            : now;
    }
    const durationMonths = Math.max(1, Number(params.customDurationMonths || plan.durationInMonths || 1));
    const resolvedEndDate = addCalendarMonths(resolvedStartDate, durationMonths);
    const supersededIds = existingSubs
        .filter((s) => (s.status === 'ACTIVE' || s.status === 'FROZEN') &&
        !pastDueActiveIds.includes(s.id))
        .map((s) => s.id);
    if (supersededIds.length > 0) {
        await tx.memberSubscription.updateMany({
            where: { id: { in: supersededIds } },
            data: { status: 'CANCELLED', isFrozen: false },
        });
    }
    const newSubscription = await tx.memberSubscription.create({
        data: {
            memberId: member.id,
            planId: plan.id,
            startDate: resolvedStartDate,
            endDate: resolvedEndDate,
            status: 'ACTIVE',
            isFrozen: false,
            frozenDate: null,
            frozenUntil: null,
        },
        include: { plan: true },
    });
    const previousPlan = currentUnexpired?.plan || existingSubs[0]?.plan || null;
    const isPlanChange = Boolean(previousPlan && previousPlan.id !== plan.id);
    const eventTitle = params.actionLabel ||
        (isPlanChange
            ? 'Membership Plan Changed'
            : currentUnexpired
                ? 'Membership Renewed'
                : 'Membership Activated');
    const formatShort = (d) => d.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
    const modeNote = mode === 'EXTEND_EXPIRY' && currentUnexpired
        ? 'Extended from previous expiry'
        : mode === 'IMMEDIATE_CHANGE'
            ? 'Switched immediately'
            : mode === 'CUSTOM_DATE'
                ? 'Custom start date'
                : 'New cycle';
    const descParts = [
        isPlanChange && previousPlan
            ? `${previousPlan.name} -> ${plan.name} (${durationMonths} mo)`
            : `${plan.name} (${durationMonths} mo)`,
        `${formatShort(resolvedStartDate)} to ${formatShort(resolvedEndDate)}`,
        modeNote,
        params.extraNotes ? params.extraNotes : null,
    ].filter(Boolean);
    await tx.memberTimeline.create({
        data: {
            memberId: member.id,
            event: eventTitle,
            description: descParts.join(' • '),
        },
    });
    if (member.status !== 'ACTIVE') {
        await tx.member.update({
            where: { id: member.id },
            data: { status: 'ACTIVE' },
        });
        if (params.performedByUserId) {
            await tx.memberStatusHistory.create({
                data: {
                    memberId: member.id,
                    oldStatus: member.status,
                    newStatus: 'ACTIVE',
                    reason: eventTitle,
                    changedById: params.performedByUserId,
                },
            });
        }
    }
    return {
        subscription: newSubscription,
        previousSubscription: currentUnexpired || existingSubs[0] || null,
        memberStatusUpdated: member.status !== 'ACTIVE',
        isPlanChange,
    };
}
async function syncExpiredSubscriptionsInDb(tx, now = new Date()) {
    const startOfToday = new Date(now);
    startOfToday.setUTCHours(0, 0, 0, 0);
    const expiredSubs = await tx.memberSubscription.updateMany({
        where: {
            endDate: { lt: startOfToday },
            status: 'ACTIVE',
        },
        data: { status: 'EXPIRED', isFrozen: false },
    });
    const expiredMembers = await tx.member.updateMany({
        where: {
            status: 'ACTIVE',
            subscriptions: {
                some: { status: 'EXPIRED' },
                none: { status: { in: ['ACTIVE', 'FROZEN'] } },
            },
        },
        data: { status: 'EXPIRED' },
    });
    const reactivatedMembers = await tx.member.updateMany({
        where: {
            status: { in: ['EXPIRED', 'INACTIVE'] },
            subscriptions: {
                some: {
                    status: 'ACTIVE',
                    endDate: { gte: startOfToday },
                },
            },
        },
        data: { status: 'ACTIVE' },
    });
    return {
        expiredSubscriptionsCount: expiredSubs.count,
        expiredMembersCount: expiredMembers.count,
        reactivatedMembersCount: reactivatedMembers.count,
    };
}
//# sourceMappingURL=membership-renewal.helper.js.map