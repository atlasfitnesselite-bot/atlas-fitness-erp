export const ENQUIRY_PURPOSE_OPTIONS = [
  'Fat Loss',
  'Strength Training',
  'Others',
];

export const CALL_STATUS_META = {
  PENDING: {
    label: 'Pending',
    badgeClass: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
  },
  ANSWERING: {
    label: 'Answering',
    badgeClass: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  },
  NOT_ANSWERING: {
    label: 'Not Answering',
    badgeClass: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  },
  NOT_INTERESTED: {
    label: 'Not Interested',
    badgeClass: 'bg-red-500/15 text-red-400 border-red-500/30',
  },
  JOINED: {
    label: 'Joined',
    badgeClass: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
  },
};

export function toTelHref(phone) {
  if (!phone) return '';
  const cleaned = String(phone).replace(/[^+\d]/g, '');
  return cleaned ? `tel:${cleaned}` : '';
}

export function toLocalDateInput(value) {
  if (!value) {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
    }).format(new Date());
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '';
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
  }).format(parsed);
}

export function formatDisplayDate(value, withTime = false) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  });
}
