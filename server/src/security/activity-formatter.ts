import { PrismaService } from '../prisma/prisma.service';

export interface ActivityEntityLookup {
  membersById?: Map<string, { id: string; memberId?: string | null; firstName?: string | null; lastName?: string | null; mobile?: string | null }>;
  plansById?: Map<string, { id: string; name: string; durationInMonths?: number | null }>;
}

export interface FormattedAuditActivity {
  action: string;
  actionLabel: string;
  module: string;
  title: string;
  summary: string;
  description: string;
  actorName: string;
  actorEmail?: string | null;
  resource: string;
  details: string;
  createdAt: Date | string;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function safeParseJsonObject(raw?: string | null): Record<string, any> | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('{')) return null;

  try {
    const parsed = JSON.parse(trimmed);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
  } catch {
    // Handle truncated JSON strings stored when details hit 1000 chars
    const extracted: Record<string, any> = {};
    const strMatches = trimmed.matchAll(/"([a-zA-Z0-9_]+)"\s*:\s*"([^"]*)"/g);
    for (const m of strMatches) {
      if (!Object.prototype.hasOwnProperty.call(extracted, m[1])) {
        extracted[m[1]] = m[2];
      }
    }
    const numBoolMatches = trimmed.matchAll(/"([a-zA-Z0-9_]+)"\s*:\s*(true|false|-?\d+(?:\.\d+)?)\b/g);
    for (const m of numBoolMatches) {
      if (Object.prototype.hasOwnProperty.call(extracted, m[1])) continue;
      if (m[2] === 'true') extracted[m[1]] = true;
      else if (m[2] === 'false') extracted[m[1]] = false;
      else extracted[m[1]] = Number(m[2]);
    }
    return Object.keys(extracted).length > 0 ? extracted : null;
  }
}

function cleanName(first?: string | null, last?: string | null): string {
  const f = (first || '').trim();
  const l = (last && last !== '-' ? last : '').trim();
  return `${f} ${l}`.trim();
}

function formatInr(val: unknown): string | null {
  const n = Number(val);
  if (!Number.isFinite(n) || n <= 0) return null;
  return `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

function actionVerb(action: string): { label: string; past: string } {
  const act = String(action || '').toUpperCase();
  if (act === 'CREATE') return { label: 'Added', past: 'Added' };
  if (act === 'UPDATE') return { label: 'Updated', past: 'Updated' };
  if (act === 'DELETE') return { label: 'Deleted', past: 'Deleted' };
  return { label: act || 'Changed', past: act || 'Changed' };
}

function resolveRouteInfo(action: string, resource: string): { module: string; title: string; targetUuid?: string } {
  const cleanUrl = String(resource || '').split('?')[0];
  const segments = cleanUrl.replace(/^\/?api\/?/i, '').split('/').filter(Boolean);
  const targetUuid = segments.find((s) => UUID_REGEX.test(s));
  const verb = actionVerb(action).past;
  const act = String(action || '').toUpperCase();

  const p = `/${segments.join('/').toLowerCase()}`;

  if (segments[0] === 'members') {
    if (p.includes('/documents')) return { module: 'Members', title: act === 'DELETE' ? 'Deleted Member Document' : 'Uploaded Member Document', targetUuid };
    if (p.includes('/freeze')) return { module: 'Members', title: 'Froze Member Subscription', targetUuid };
    if (p.includes('/unfreeze')) return { module: 'Members', title: 'Unfroze Member Subscription', targetUuid };
    if (act === 'CREATE') return { module: 'Members', title: 'Registered New Member', targetUuid };
    if (act === 'UPDATE') return { module: 'Members', title: 'Updated Member Profile', targetUuid };
    if (act === 'DELETE') return { module: 'Members', title: 'Removed Member', targetUuid };
    return { module: 'Members', title: `${verb} Member`, targetUuid };
  }

  if (segments[0] === 'subscriptions') {
    if (p.includes('/renew')) return { module: 'Membership', title: 'Renewed / Changed Membership Plan', targetUuid };
    if (p.includes('/assign')) return { module: 'Membership', title: 'Assigned Membership Plan', targetUuid };
    if (p.includes('/plans')) return { module: 'Membership', title: `${verb} Membership Plan`, targetUuid };
    return { module: 'Membership', title: `${verb} Subscription`, targetUuid };
  }

  if (segments[0] === 'billing') {
    if (p.includes('/pay')) return { module: 'Billing', title: 'Collected Invoice Payment', targetUuid };
    if (p.includes('/email')) return { module: 'Billing', title: 'Sent Invoice Email', targetUuid };
    if (p.includes('/sync-old-db')) return { module: 'Billing', title: 'Synced Legacy Database Records', targetUuid };
    if (p.includes('/invoices')) return { module: 'Billing', title: act === 'CREATE' ? 'Generated Tax Invoice' : `${verb} Tax Invoice`, targetUuid };
    return { module: 'Billing', title: `${verb} Billing Record`, targetUuid };
  }

  if (segments[0] === 'pt') {
    if (p.includes('/fitness')) return { module: 'Training', title: p.includes('/email') ? 'Sent Workout / Diet Plan Email' : `${verb} Workout / Diet Plan`, targetUuid };
    if (p.includes('/sessions')) return { module: 'Training', title: `${verb} PT Session`, targetUuid };
    if (p.includes('/notes')) return { module: 'Training', title: `${verb} Workout Note`, targetUuid };
    if (p.includes('/measurements')) return { module: 'Training', title: `${verb} Body Measurements`, targetUuid };
    if (p.includes('/photos')) return { module: 'Training', title: `${verb} Client Progress Photo`, targetUuid };
    if (p.includes('/commission')) return { module: 'Training', title: 'Updated Trainer Commission / Payout', targetUuid };
    if (p.includes('/assign')) return { module: 'Training', title: 'Assigned Personal Trainer', targetUuid };
    return { module: 'Training', title: `${verb} Personal Training Record`, targetUuid };
  }

  if (segments[0] === 'equipment') {
    if (p.includes('/faults')) return { module: 'Equipment', title: p.includes('/resolve') ? 'Resolved Equipment Repair' : 'Reported Equipment Issue', targetUuid };
    return { module: 'Equipment', title: `${verb} Gym Equipment`, targetUuid };
  }

  if (segments[0] === 'enquiries') {
    return { module: 'Enquiries', title: `${verb} Member Enquiry`, targetUuid };
  }

  if (segments[0] === 'cafe') {
    if (p.includes('/orders')) return { module: 'Cafeteria', title: `${verb} Cafe Order`, targetUuid };
    if (p.includes('/menu') || p.includes('/items')) return { module: 'Cafeteria', title: `${verb} Cafe Menu Item`, targetUuid };
    if (p.includes('/expenses')) return { module: 'Cafeteria', title: `${verb} Cafe Expense`, targetUuid };
    return { module: 'Cafeteria', title: `${verb} Cafeteria Record`, targetUuid };
  }

  if (segments[0] === 'employees') {
    return { module: 'Employees', title: `${verb} Staff Employee`, targetUuid };
  }

  if (segments[0] === 'attendance') {
    return { module: 'Attendance', title: `${verb} Attendance Record`, targetUuid };
  }

  if (segments[0] === 'leave') {
    return { module: 'Leaves', title: `${verb} Leave Record`, targetUuid };
  }

  if (segments[0] === 'shifts') {
    return { module: 'Shifts', title: `${verb} Shift Schedule`, targetUuid };
  }

  if (segments[0] === 'payroll') {
    return { module: 'Payroll', title: `${verb} Payroll / Salary Slip`, targetUuid };
  }

  if (segments[0] === 'expenses') {
    return { module: 'Expenses', title: `${verb} Expense`, targetUuid };
  }

  if (segments[0] === 'assets') {
    return { module: 'Assets', title: `${verb} Facility Asset`, targetUuid };
  }

  if (segments[0] === 'tasks') {
    return { module: 'Tasks', title: `${verb} Task`, targetUuid };
  }

  if (segments[0] === 'cleaning') {
    return { module: 'Cleaning', title: `${verb} Cleaning Schedule`, targetUuid };
  }

  if (segments[0] === 'documents') {
    return { module: 'Documents', title: act === 'DELETE' ? 'Deleted Document' : 'Uploaded Document', targetUuid };
  }

  if (segments[0] === 'settings') {
    return { module: 'Settings', title: 'Updated System Settings', targetUuid };
  }

  const label = (segments[0] || 'System')
    .replace(/[-_]/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
  return { module: label, title: `${verb} ${label}`, targetUuid };
}

function buildReadableSummary(
  detailsRaw: string | null | undefined,
  routeInfo: { module: string; targetUuid?: string },
  lookup?: ActivityEntityLookup,
): string {
  const parsed = safeParseJsonObject(detailsRaw);
  if (!parsed) {
    const raw = (detailsRaw || '').trim();
    if (!raw || raw.startsWith('{') || raw.startsWith('[')) {
      const m = routeInfo.targetUuid ? lookup?.membersById?.get(routeInfo.targetUuid) : null;
      if (m) {
        const nm = cleanName(m.firstName, m.lastName);
        return `${nm}${m.memberId ? ` (${m.memberId})` : ''}`;
      }
      return `${routeInfo.module} record updated`;
    }
    return raw;
  }

  const chips: string[] = [];

  // 1. Person / Entity Name
  const payloadName = cleanName(parsed.firstName, parsed.lastName) || (typeof parsed.name === 'string' ? parsed.name.trim() : '');
  const lookupMember =
    (typeof parsed.memberId === 'string' && UUID_REGEX.test(parsed.memberId) ? lookup?.membersById?.get(parsed.memberId) : null) ||
    (routeInfo.targetUuid ? lookup?.membersById?.get(routeInfo.targetUuid) : null);

  if (payloadName) {
    const code =
      (typeof parsed.memberId === 'string' && !UUID_REGEX.test(parsed.memberId) ? parsed.memberId : null) ||
      lookupMember?.memberId;
    chips.push(code ? `${payloadName} (${code})` : payloadName);
  } else if (lookupMember) {
    const nm = cleanName(lookupMember.firstName, lookupMember.lastName);
    if (nm) chips.push(lookupMember.memberId ? `${nm} (${lookupMember.memberId})` : nm);
  }

  // 2. Plan / Title / Item / Asset
  const planName =
    (typeof parsed.planName === 'string' && parsed.planName.trim()) ||
    (typeof parsed.planId === 'string' && UUID_REGEX.test(parsed.planId) ? lookup?.plansById?.get(parsed.planId)?.name : '');
  if (planName) chips.push(`Plan: ${planName}`);

  if (typeof parsed.title === 'string' && parsed.title.trim()) {
    chips.push(parsed.title.trim());
  }

  // 3. Renewal / Plan Mode & Duration
  if (typeof parsed.mode === 'string') {
    const modeMap: Record<string, string> = {
      IMMEDIATE_CHANGE: 'Plan Change',
      EXTEND_EXPIRY: 'Renewal Extension',
      CUSTOM_DATE: 'Custom Start Date',
    };
    chips.push(modeMap[parsed.mode] || parsed.mode.replace(/_/g, ' '));
  }

  if (parsed.customDurationMonths) {
    const mo = Number(parsed.customDurationMonths);
    if (mo > 0) chips.push(`${mo} ${mo === 1 ? 'Month' : 'Months'}`);
  }

  // 4. Financial Amount & Method
  const moneyStr = formatInr(parsed.totalAmount ?? parsed.amount ?? parsed.paidAmount ?? parsed.price ?? parsed.purchasePrice);
  if (moneyStr) chips.push(moneyStr);

  if (typeof parsed.paymentMethod === 'string' && parsed.paymentMethod.trim()) {
    chips.push(parsed.paymentMethod.trim());
  }

  // 5. Contact / Location / Status
  const phone = parsed.mobile || parsed.phone || lookupMember?.mobile;
  if (typeof phone === 'string' && phone.trim() && !phone.startsWith('LEGACY-')) {
    chips.push(`Ph: ${phone.trim()}`);
  }
  if (typeof parsed.branch === 'string' && parsed.branch.trim()) {
    chips.push(parsed.branch.trim());
  }
  if (typeof parsed.category === 'string' && parsed.category.trim()) {
    chips.push(parsed.category.trim());
  }
  if (typeof parsed.status === 'string' && parsed.status.trim() && chips.length < 4) {
    chips.push(`Status: ${parsed.status.trim()}`);
  }
  if (parsed.createInvoice === true) {
    chips.push('Invoice generated');
  }

  // If photo/media was the main update without other fields
  if (chips.length === 0 && parsed.profilePicture === '[MEDIA]') {
    chips.push('Updated profile photo');
  }
  if (chips.length === 0 && parsed.photo === '[MEDIA]') {
    chips.push('Updated photo');
  }

  if (chips.length === 0) {
    const cleanEntries = Object.entries(parsed)
      .filter(([k, v]) => {
        if (v === null || v === undefined || v === '' || v === '[MEDIA]' || v === '***') return false;
        if (/(id|Id|password|pin|createdAt|updatedAt|addresses|emergencyContacts|documents|notes|subscriptions)$/i.test(k)) return false;
        return typeof v !== 'object';
      })
      .slice(0, 4)
      .map(([k, v]) => `${k.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase())}: ${v}`);
    chips.push(...cleanEntries);
  }

  const joined = chips.join(' • ');
  return joined.length > 160 ? `${joined.slice(0, 157)}...` : joined || `${routeInfo.module} updated`;
}

export function formatAuditLogEntry(
  log: {
    id?: string;
    action: string;
    resource: string;
    details?: string | null;
    createdAt: Date | string;
    user?: { name?: string | null; email?: string | null } | null;
  },
  lookup?: ActivityEntityLookup,
): FormattedAuditActivity {
  const routeInfo = resolveRouteInfo(log.action, log.resource);
  const summary = buildReadableSummary(log.details, routeInfo, lookup);
  const verb = actionVerb(log.action);
  const actorName = log.user?.name || log.user?.email || 'Admin Staff';

  return {
    action: log.action,
    actionLabel: verb.label,
    module: routeInfo.module,
    title: routeInfo.title,
    summary,
    description: summary ? `${routeInfo.title} — ${summary}` : routeInfo.title,
    actorName,
    actorEmail: log.user?.email || null,
    resource: log.resource,
    details: summary,
    createdAt: log.createdAt,
  };
}

/**
 * Resolves Member and Plan UUIDs referenced inside recent audit logs in a single
 * parallel batch so Dashboard and Security pages show real member/plan names instead of IDs.
 */
export async function enrichAndFormatAuditLogs(
  prisma: PrismaService,
  logs: Array<{
    id?: string;
    action: string;
    resource: string;
    details?: string | null;
    createdAt: Date | string;
    user?: { name?: string | null; email?: string | null } | null;
  }>,
): Promise<FormattedAuditActivity[]> {
  if (!Array.isArray(logs) || logs.length === 0) return [];

  const memberIds = new Set<string>();
  const planIds = new Set<string>();

  for (const log of logs) {
    const cleanUrl = String(log.resource || '').split('?')[0];
    const parts = cleanUrl.split('/').filter(Boolean);
    if (parts.includes('members')) {
      const uuid = parts.find((p) => UUID_REGEX.test(p));
      if (uuid) memberIds.add(uuid);
    }
    const parsed = safeParseJsonObject(log.details);
    if (parsed) {
      if (typeof parsed.memberId === 'string' && UUID_REGEX.test(parsed.memberId)) {
        memberIds.add(parsed.memberId);
      }
      if (typeof parsed.planId === 'string' && UUID_REGEX.test(parsed.planId)) {
        planIds.add(parsed.planId);
      }
    }
  }

  const [members, plans] = await Promise.all([
    memberIds.size > 0 && typeof prisma?.member?.findMany === 'function'
      ? prisma.member
          .findMany({
            where: { id: { in: Array.from(memberIds) } },
            select: { id: true, memberId: true, firstName: true, lastName: true, mobile: true },
          })
          .catch(() => [])
      : Promise.resolve([]),
    planIds.size > 0 && typeof prisma?.membershipPlan?.findMany === 'function'
      ? prisma.membershipPlan
          .findMany({
            where: { id: { in: Array.from(planIds) } },
            select: { id: true, name: true, durationInMonths: true },
          })
          .catch(() => [])
      : Promise.resolve([]),
  ]);

  const lookup: ActivityEntityLookup = {
    membersById: new Map((members as any[]).map((m) => [m.id, m])),
    plansById: new Map((plans as any[]).map((p) => [p.id, p])),
  };

  return logs.map((log) => formatAuditLogEntry(log, lookup));
}
