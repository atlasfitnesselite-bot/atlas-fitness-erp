const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function safeParsePartialJson(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('{')) return null;
  try {
    const parsed = JSON.parse(trimmed);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
  } catch {
    const extracted = {};
    for (const m of trimmed.matchAll(/"([a-zA-Z0-9_]+)"\s*:\s*"([^"]*)"/g)) {
      if (!Object.prototype.hasOwnProperty.call(extracted, m[1])) {
        extracted[m[1]] = m[2];
      }
    }
    for (const m of trimmed.matchAll(/"([a-zA-Z0-9_]+)"\s*:\s*(true|false|-?\d+(?:\.\d+)?)\b/g)) {
      if (Object.prototype.hasOwnProperty.call(extracted, m[1])) continue;
      extracted[m[1]] = m[2] === 'true' ? true : m[2] === 'false' ? false : Number(m[2]);
    }
    return Object.keys(extracted).length > 0 ? extracted : null;
  }
}

export function formatActivityDisplay(activity) {
  if (!activity) {
    return { title: 'System Update', summary: '', module: 'System', actorName: '', actionLabel: 'Updated' };
  }

  // Prefer backend-enriched fields whenever present and non-JSON
  const hasRichTitle = Boolean(activity.title && !activity.title.includes('/api/'));
  const rawSummary = activity.summary || activity.details || '';
  const summaryLooksRawJson = typeof rawSummary === 'string' && rawSummary.trim().startsWith('{');

  if (hasRichTitle && !summaryLooksRawJson) {
    return {
      title: activity.title,
      summary: rawSummary,
      module: activity.module || 'System',
      actorName: activity.actorName || '',
      actionLabel: activity.actionLabel || activity.action || 'Updated',
    };
  }

  const rawAction = String(activity.action || '').toUpperCase();
  const verb = rawAction === 'CREATE' ? 'Added' : rawAction === 'UPDATE' ? 'Updated' : rawAction === 'DELETE' ? 'Deleted' : rawAction || 'Updated';
  const url = String(activity.resource || activity.description || '').split('?')[0];
  const segments = url.replace(/^\/?api\/?/i, '').split('/').filter(Boolean);
  const seg = (segments[0] || 'System').replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

  const title = hasRichTitle ? activity.title : `${verb} ${seg}`;
  if (!summaryLooksRawJson) {
    return { title, summary: rawSummary, module: activity.module || seg, actorName: activity.actorName || '', actionLabel: verb };
  }

  const parsed = safeParsePartialJson(rawSummary);
  if (!parsed) {
    return { title, summary: `${seg} details updated`, module: activity.module || seg, actorName: activity.actorName || '', actionLabel: verb };
  }

  const chips = [];
  const fullName = `${parsed.firstName || ''} ${parsed.lastName && parsed.lastName !== '-' ? parsed.lastName : ''}`.trim() || parsed.name;
  if (fullName) {
    const code = parsed.memberId && !UUID_RE.test(String(parsed.memberId)) ? ` (${parsed.memberId})` : '';
    chips.push(`${fullName}${code}`);
  }
  if (parsed.title) chips.push(parsed.title);
  if (parsed.mode) chips.push(String(parsed.mode).replace(/_/g, ' '));
  if (parsed.customDurationMonths) chips.push(`${parsed.customDurationMonths} Month(s)`);
  const amt = Number(parsed.totalAmount ?? parsed.amount ?? parsed.paidAmount ?? parsed.price);
  if (amt > 0) chips.push(`₹${amt.toLocaleString('en-IN')}`);
  if (parsed.mobile) chips.push(`Ph: ${parsed.mobile}`);

  return {
    title,
    summary: chips.join(' • ') || `${seg} updated`,
    module: activity.module || seg,
    actorName: activity.actorName || '',
    actionLabel: verb,
  };
}
