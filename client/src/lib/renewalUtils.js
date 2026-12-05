export const RENEWAL_WINDOW_DAYS = 7;

const DAY_MS = 24 * 60 * 60 * 1000;

export function getUtcDayStartMs(date = new Date()) {
  const d = new Date(date);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

/**
 * Evaluates a single subscription against the 7-day pre-expiry renewal window.
 */
export function evaluateSubscriptionRenewal(sub, now = new Date()) {
  if (!sub) {
    return { state: 'NONE', daysLeft: null, isEligible: false };
  }

  const status = String(sub.status || '').toUpperCase();
  if (status === 'CANCELLED') {
    return { state: 'CANCELLED', daysLeft: null, isEligible: false };
  }
  if (status === 'EXPIRED') {
    return { state: 'EXPIRED', daysLeft: 0, isEligible: true };
  }
  if (!sub.endDate) {
    return {
      state: status === 'ACTIVE' ? 'ACTIVE_OK' : 'EXPIRED',
      daysLeft: null,
      isEligible: status !== 'ACTIVE',
    };
  }

  const endDateObj = new Date(sub.endDate);
  if (Number.isNaN(endDateObj.getTime())) {
    return { state: 'NONE', daysLeft: null, isEligible: false };
  }

  const todayMs = getUtcDayStartMs(now);
  const endDayMs = Date.UTC(
    endDateObj.getUTCFullYear(),
    endDateObj.getUTCMonth(),
    endDateObj.getUTCDate(),
  );
  const daysLeft = Math.round((endDayMs - todayMs) / DAY_MS);

  if (daysLeft < 0) {
    return { state: 'EXPIRED', daysLeft, isEligible: true };
  }
  if (daysLeft <= RENEWAL_WINDOW_DAYS) {
    return {
      state: 'EXPIRING_SOON',
      daysLeft,
      isEligible: status === 'ACTIVE' || status === 'FROZEN',
    };
  }
  return { state: 'ACTIVE_OK', daysLeft, isEligible: false };
}

/**
 * Member Directory rule:
 * Show Renew when the member is expired, has no active subscription,
 * or their active plan is within 7 days (1 week) of completing.
 */
export function isMemberRenewalDue(member, now = new Date()) {
  if (!member) return false;
  const latestSub = member.subscriptions?.[0] || null;
  if (!latestSub) {
    return true;
  }
  if (String(member.status || '').toUpperCase() === 'EXPIRED') {
    const subEval = evaluateSubscriptionRenewal(latestSub, now);
    return subEval.state !== 'ACTIVE_OK';
  }
  const subEval = evaluateSubscriptionRenewal(latestSub, now);
  return subEval.isEligible || subEval.state === 'CANCELLED';
}

/**
 * Billing Invoice table rule:
 * Show inline Renew only on the member's latest invoice when that member's current
 * plan is expired or within 7 days of completion (and hide when active > 7 days away).
 */
export function shouldShowInvoiceRenewButton(
  invoice,
  latestInvoiceIdForMember,
  now = new Date(),
) {
  if (!invoice?.member) return false;

  // Only show Renew on a member's latest invoice row so historical invoices stay clean
  if (latestInvoiceIdForMember && invoice.id !== latestInvoiceIdForMember) {
    return false;
  }

  const latestMemberSub = invoice.member?.subscriptions?.[0] || null;
  if (latestMemberSub) {
    const evalRes = evaluateSubscriptionRenewal(latestMemberSub, now);
    if (evalRes.state === 'ACTIVE_OK') return false;
    if (evalRes.isEligible) return true;
  }

  if (invoice.subscription) {
    const subEval = evaluateSubscriptionRenewal(invoice.subscription, now);
    return subEval.isEligible;
  }

  // Fallback for standalone legacy plan invoices without a linked subscription row
  const hasPlanContext = Boolean(invoice.planId || invoice.plan || invoice.subscriptionId);
  if (!hasPlanContext || !invoice.dueDate) return false;

  const dueDateObj = new Date(invoice.dueDate);
  if (Number.isNaN(dueDateObj.getTime())) return false;
  const daysLeft = Math.round((getUtcDayStartMs(dueDateObj) - getUtcDayStartMs(now)) / DAY_MS);
  return daysLeft <= RENEWAL_WINDOW_DAYS;
}

/**
 * Builds a Map<memberId, bestSubscription> picking each member's furthest-ending
 * unexpired ACTIVE/FROZEN plan, or else their latest non-cancelled plan.
 */
export function buildMemberPrimarySubscriptionMap(subscriptions = [], now = new Date()) {
  const map = new Map();
  const todayMs = getUtcDayStartMs(now);

  for (const sub of subscriptions) {
    const mid = sub?.memberId || sub?.member?.id;
    if (!mid || String(sub?.status || '').toUpperCase() === 'CANCELLED') continue;

    const existing = map.get(mid);
    if (!existing) {
      map.set(mid, sub);
      continue;
    }

    const subActive =
      (sub.status === 'ACTIVE' || sub.status === 'FROZEN') &&
      sub.endDate &&
      getUtcDayStartMs(sub.endDate) >= todayMs;
    const exActive =
      (existing.status === 'ACTIVE' || existing.status === 'FROZEN') &&
      existing.endDate &&
      getUtcDayStartMs(existing.endDate) >= todayMs;

    if (subActive && !exActive) {
      map.set(mid, sub);
    } else if (subActive === exActive) {
      const subEnd = new Date(sub.endDate || 0).getTime();
      const exEnd = new Date(existing.endDate || 0).getTime();
      if (subEnd > exEnd) {
        map.set(mid, sub);
      }
    }
  }
  return map;
}

/**
 * Subscriptions table row rule:
 * Only show inline Renew on the active plan within 7 days of expiry or on the member's
 * latest expired row when they don't already have an unexpired plan with >7 days left.
 */
export function shouldShowSubscriptionRenewButton(
  sub,
  memberPrimarySub,
  now = new Date(),
) {
  if (!sub?.member) return false;
  if (String(sub.status || '').toUpperCase() === 'CANCELLED') return false;

  if (memberPrimarySub) {
    const primaryEval = evaluateSubscriptionRenewal(memberPrimarySub, now);
    if (primaryEval.state === 'ACTIVE_OK') return false;
  }

  const subEval = evaluateSubscriptionRenewal(sub, now);
  if (subEval.state === 'EXPIRING_SOON') return true;
  if (subEval.state === 'EXPIRED') {
    return !memberPrimarySub || memberPrimarySub.id === sub.id;
  }
  return false;
}
