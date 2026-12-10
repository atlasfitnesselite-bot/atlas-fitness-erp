import React from 'react';
import {
  FULL_REGULATIONS_HEADER,
  PAGE_1_GYM_RULES,
  PAGE_2_GYM_RULES,
  IMPORTANT_NOTICE,
  MEMBER_ACKNOWLEDGEMENT,
} from '../lib/atlasRegulations';

const DEFAULT_BRANDING = {
  companyName: 'Atlas Fitness',
  addressLine1: '3-4-98/4/204, New Narsina Nagar, Mallapur,',
  addressLine2: 'Hyderabad, Telangana – 500076',
  address: '3-4-98/4/204, New Narsina Nagar, Mallapur, Hyderabad, Telangana – 500076',
  companyContact: '+91 99882 29441 | +91 83175 29757',
  email: 'atlasfitnesselite@gmail.com',
  gstNumber: '36BNEPV0615C1ZA',
  hsnCode: '999723',
};

const PLACEHOLDERS = new Set([
  '123 fitness ave, gym city',
  '29abcde1234f1z5',
  'info@atlasfitness.com',
  '9876543210',
]);

const pickReal = (val, fallback) => {
  const s = (val || '').trim();
  if (!s || PLACEHOLDERS.has(s.toLowerCase())) return fallback;
  return s;
};

export function formatInr(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);
}

export function formatDisplayDate(dateStr) {
  if (!dateStr) return '—';
  const trimmed = typeof dateStr === 'string' ? dateStr.trim() : '';
  const parsed =
    /^\d{4}-\d{2}-\d{2}$/.test(trimmed)
      ? new Date(`${trimmed}T12:00:00.000Z`)
      : new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return String(dateStr);
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });
}

function subtractCalendarMonthsUtc(baseDate, months = 1) {
  const src = new Date(baseDate);
  const safeMonths = Math.max(1, Math.round(Number(months || 1)));
  const targetDay = src.getUTCDate();
  const res = new Date(
    Date.UTC(src.getUTCFullYear(), src.getUTCMonth() - safeMonths, 1),
  );
  const daysInTarget = new Date(
    Date.UTC(res.getUTCFullYear(), res.getUTCMonth() + 1, 0),
  ).getUTCDate();
  res.setUTCDate(Math.min(targetDay, daysInTarget));
  return res;
}

export function numberToWords(rawNum) {
  const num = Math.max(0, Number(rawNum) || 0);
  if (num === 0) return 'Zero Rupees Only';

  const a = [
    '', 'One ', 'Two ', 'Three ', 'Four ', 'Five ', 'Six ', 'Seven ', 'Eight ', 'Nine ', 'Ten ',
    'Eleven ', 'Twelve ', 'Thirteen ', 'Fourteen ', 'Fifteen ', 'Sixteen ', 'Seventeen ', 'Eighteen ', 'Nineteen ',
  ];
  const b = ['', '', 'Twenty ', 'Thirty ', 'Forty ', 'Fifty ', 'Sixty ', 'Seventy ', 'Eighty ', 'Ninety '];

  const twoDigits = (d) => {
    const n = Number(d);
    if (n === 0) return '';
    return n < 20 ? a[n] : b[Number(d[0])] + a[Number(d[1])];
  };

  const inWords = (nVal) => {
    const strVal = Math.floor(nVal).toString();
    if (strVal.length > 9) return strVal;
    const nArray = ('000000000' + strVal).slice(-9).match(/^(\d{2})(\d{2})(\d{2})(\d{1})(\d{2})$/);
    if (!nArray) return '';
    let str = '';
    if (Number(nArray[1]) !== 0) str += `${twoDigits(nArray[1])}Crore `;
    if (Number(nArray[2]) !== 0) str += `${twoDigits(nArray[2])}Lakh `;
    if (Number(nArray[3]) !== 0) str += `${twoDigits(nArray[3])}Thousand `;
    if (Number(nArray[4]) !== 0) str += `${a[Number(nArray[4])]}Hundred `;
    if (Number(nArray[5]) !== 0) str += `${str !== '' ? 'and ' : ''}${twoDigits(nArray[5])}`;
    return str.trim();
  };

  const [whole, dec] = num.toString().split('.');
  const rupees = inWords(parseInt(whole || '0', 10)) || 'Zero';
  let paise = '';
  if (dec && parseInt(dec, 10) > 0) {
    const twoDec = dec.padEnd(2, '0').substring(0, 2);
    const paiseWords = inWords(parseInt(twoDec, 10));
    if (paiseWords) paise = ` and ${paiseWords} Paise`;
  }
  return `${rupees} Rupees${paise} Only`;
}

export function printInvoiceElement(elementId = 'atlas-invoice-paper') {
  const source = document.getElementById(elementId);
  if (!source) {
    window.print();
    return;
  }
  const printWindow = window.open('', '_blank', 'width=920,height=1160');
  if (!printWindow) {
    window.print();
    return;
  }
  const origin = window.location.origin;
  const htmlContent = source.outerHTML.replace(/src="\/(?!\/)/g, `src="${origin}/`);
  printWindow.document.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <title>Atlas Fitness Invoice (2-Page A4)</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 7mm 9mm;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    html, body {
      width: 100%;
      font-family: 'Segoe UI', Arial, sans-serif;
      background: #ffffff !important;
      color: #1a1a1a;
    }
    #${elementId} {
      width: 100% !important;
      max-width: 100% !important;
      background: #ffffff !important;
      box-shadow: none !important;
      border: none !important;
      border-radius: 0 !important;
      margin: 0 !important;
      padding: 0 !important;
      gap: 0 !important;
    }
    .no-print {
      display: none !important;
    }
    .invoice-sheet {
      width: 100% !important;
      height: 281mm !important;
      max-height: 281mm !important;
      display: flex !important;
      flex-direction: column !important;
      background: #ffffff !important;
      border: 1px solid #e2e8f0 !important;
      border-radius: 4px !important;
      box-shadow: none !important;
      overflow: hidden !important;
      margin: 0 !important;
      break-inside: avoid !important;
      page-break-inside: avoid !important;
    }
    .invoice-sheet-front {
      break-after: page !important;
      page-break-after: always !important;
    }
    .invoice-sheet-back {
      break-before: page !important;
      page-break-before: always !important;
    }
    .invoice-front-body {
      flex: 1 1 auto !important;
      display: flex !important;
      flex-direction: column !important;
      justify-content: space-between !important;
      padding: 9mm 12mm !important;
    }
    .invoice-front-bottom-rules {
      margin-top: 8px !important;
      padding-top: 10px !important;
      margin-bottom: 6px !important;
    }
    .invoice-back-body {
      flex: 1 1 auto !important;
      display: flex !important;
      flex-direction: column !important;
      justify-content: space-between !important;
      padding: 10mm 12mm !important;
    }
    .invoice-front-rules-grid {
      gap: 8px 16px !important;
    }
    .invoice-front-rule-text {
      font-size: 9.5px !important;
      line-height: 1.38 !important;
    }
    .invoice-back-rules-grid {
      gap: 6px 15px !important;
    }
    .invoice-back-rule-text {
      font-size: 8.6px !important;
      line-height: 1.38 !important;
    }
    .invoice-back-notice, .invoice-back-ack {
      padding: 8px 11px !important;
      margin-top: 8px !important;
      font-size: 8.2px !important;
      line-height: 1.36 !important;
    }
    .reg-rule-card {
      break-inside: avoid !important;
      page-break-inside: avoid !important;
    }
  </style>
</head>
<body>${htmlContent}</body>
</html>`);
  printWindow.document.close();
  printWindow.focus();

  const triggerPrint = () => {
    printWindow.print();
    printWindow.close();
  };

  const imgs = Array.from(printWindow.document.images || []);
  if (imgs.length === 0) {
    setTimeout(triggerPrint, 250);
    return;
  }

  let loaded = false;
  const finishOnce = () => {
    if (loaded) return;
    loaded = true;
    setTimeout(triggerPrint, 200);
  };

  Promise.all(
    imgs.map((img) =>
      img.complete
        ? Promise.resolve()
        : new Promise((res) => {
            img.onload = res;
            img.onerror = res;
          }),
    ),
  ).then(finishOnce);
  setTimeout(finishOnce, 1200);
}

export function resolveEffectiveGstRate({
  gstRate,
  gstAmount,
  taxableAmount,
  fallbackRate = 5,
}) {
  const gstAmt = Number(gstAmount || 0);
  const taxable = Number(taxableAmount || 0);
  const hasStored =
    gstRate !== undefined &&
    gstRate !== null &&
    gstRate !== '' &&
    !Number.isNaN(Number(gstRate));
  const stored = hasStored ? Number(gstRate) : null;

  const normalize = (val) => {
    const safe = Math.max(0, Number(val) || 0);
    const nearest = Math.round(safe);
    return Math.abs(safe - nearest) <= 0.25 ? nearest : Number(safe.toFixed(1));
  };

  if (gstAmt > 0 && taxable > 0) {
    const implied = (gstAmt / taxable) * 100;
    const normalizedImplied = normalize(implied);
    if (stored === null || Math.abs(stored - implied) > 0.6) {
      return normalizedImplied;
    }
    return normalize(stored);
  }

  if (hasStored && stored !== null) {
    if (gstAmt === 0 && stored === 0) return 0;
    return normalize(stored);
  }

  return fallbackRate;
}

export default function InvoiceLivePreview({
  invoice = null,
  companySettings = null,
  invoiceNumber = 'INV-PREVIEW',
  billType = 'MEMBERSHIP',
  member = null,
  planName = '',
  planDuration = null,
  ptPackageName = '',
  trainerName = '',
  amount = 0,
  discount = 0,
  discountType = 'AMOUNT',
  gstRate = 5,
  gstAmount: passedGstAmount = null,
  totalAmount: passedTotalAmount = null,
  lateFee = 0,
  paidAmount = 0,
  dueDate = '',
  createdAt = '',
  periodStartDate = '',
  status = 'PENDING',
  paymentMethod = '',
  transactionReference = '',
  memberGstNumber = '',
  memberPanNumber = '',
  memberAddress = '',
  notes = '',
  elementId = 'atlas-invoice-paper',
  compact = false,
}) {
  // Support passing a full `invoice` object directly (View Modal / BillingTab) or individual props (Create Invoice Live Preview)
  const srcMember = invoice?.member ?? member;
  const srcPlan = invoice?.plan ?? invoice?.subscription?.plan ?? null;
  const resolvedInvoiceNumber =
    invoice?.invoiceNumber || (invoice?.id ? invoice.id.slice(0, 8).toUpperCase() : invoiceNumber);
  const resolvedCreatedAt = invoice?.createdAt || createdAt || new Date().toISOString();
  const resolvedDueDate = invoice?.dueDate || dueDate || resolvedCreatedAt;
  const resolvedStatus = String(invoice?.status || invoice?.paymentStatus || status || 'PENDING').toUpperCase();
  const resolvedDiscountType = invoice?.discountType || discountType || 'AMOUNT';
  const resolvedDiscount = parseFloat(invoice?.discount ?? discount) || 0;
  const resolvedLate = parseFloat(invoice?.lateFee ?? lateFee) || 0;
  const rawBase = parseFloat(invoice?.amount ?? amount) || 0;
  const resolvedNotes = invoice?.notes ?? notes ?? '';
  const resolvedPaymentMethod = invoice?.paymentMethod ?? paymentMethod;
  const resolvedTxnRef =
    invoice?.razorpayPaymentId || invoice?.transactionReference || transactionReference;
  const resolvedMemberGst = invoice?.memberGstNumber ?? memberGstNumber;
  const resolvedMemberPan = invoice?.memberPanNumber ?? memberPanNumber;
  const resolvedMemberAddress = invoice?.memberAddress ?? memberAddress;

  const explicitGstAmt = invoice?.gstAmount ?? passedGstAmount;
  const explicitTotalAmt = invoice?.totalAmount ?? passedTotalAmount;

  let planPrice = rawBase;
  let discountVal = 0;
  let rate = parseFloat(invoice?.gstRate ?? gstRate) || 0;

  // Backward compatibility check for synced old-DB invoices where `amount` already subtracted discount
  const isOldNetLogic =
    explicitTotalAmt > 0 &&
    explicitGstAmt !== null &&
    Math.abs(Number(explicitTotalAmt) - (rawBase + Number(explicitGstAmt) + resolvedLate)) < 0.1;

  if (resolvedDiscount > 0) {
    if (isOldNetLogic) {
      if (resolvedDiscountType === 'PERCENTAGE' && resolvedDiscount < 100) {
        planPrice = rawBase / (1 - resolvedDiscount / 100);
        discountVal = planPrice * (resolvedDiscount / 100);
      } else {
        discountVal = resolvedDiscount;
        planPrice = rawBase + resolvedDiscount;
      }
    } else {
      discountVal =
        resolvedDiscountType === 'PERCENTAGE'
          ? (planPrice * resolvedDiscount) / 100
          : resolvedDiscount;
    }
  }

  const taxable = Math.max(0, planPrice - discountVal);
  const gstAmount =
    explicitGstAmt !== null && explicitGstAmt !== undefined
      ? Number(explicitGstAmt)
      : (taxable * rate) / 100;

  if (explicitGstAmt !== null && explicitGstAmt !== undefined) {
    rate = resolveEffectiveGstRate({
      gstRate: invoice?.gstRate,
      gstAmount,
      taxableAmount: taxable,
      fallbackRate: gstAmount > 0 ? 5 : 0,
    });
  } else if (invoice?.gstRate === undefined && gstAmount > 0 && taxable > 0) {
    rate = resolveEffectiveGstRate({
      gstRate: undefined,
      gstAmount,
      taxableAmount: taxable,
      fallbackRate: 5,
    });
  }

  const grandTotal =
    explicitTotalAmt && Number(explicitTotalAmt) > 0
      ? Number(explicitTotalAmt)
      : taxable + gstAmount + resolvedLate;

  const rawPaid = parseFloat(invoice?.paidAmount ?? paidAmount) || 0;
  const paid = resolvedStatus === 'PAID' ? grandTotal : rawPaid;
  const balance = resolvedStatus === 'PAID' ? 0 : Math.max(0, grandTotal - paid);

  const memberFullName = srcMember
    ? `${srcMember.firstName || ''} ${srcMember.lastName && srcMember.lastName !== '-' ? srcMember.lastName : ''}`.trim() ||
      'Select Member'
    : 'Select Member';

  const resolvedPlanName = srcPlan?.name || planName;
  const durationMonths =
    srcPlan?.durationInMonths || srcPlan?.duration || planDuration || null;

  let durationLabel = '-';
  if (durationMonths) {
    durationLabel = `${durationMonths} Month${durationMonths > 1 ? 's' : ''}`;
  } else if (resolvedNotes && /\d+\s*month/i.test(resolvedNotes)) {
    const mMatch = resolvedNotes.match(/(\d+)\s*month/i);
    if (mMatch) {
      const m = parseInt(mMatch[1], 10);
      durationLabel = `${m} Month${m > 1 ? 's' : ''}`;
    }
  } else if (resolvedNotes && /\d+\s*session/i.test(resolvedNotes)) {
    const sMatch = resolvedNotes.match(/(\d+)\s*session/i);
    if (sMatch) durationLabel = `${sMatch[1]} Sessions`;
  } else if (!invoice && billType === 'MEMBERSHIP' && !resolvedPlanName) {
    durationLabel = '1 Month';
  }

  const itemTitle =
    billType === 'PT' && !invoice
      ? ptPackageName
        ? `Personal Training — ${ptPackageName}${trainerName ? ` (${trainerName})` : ''}`
        : resolvedNotes || `Personal Training Fee${trainerName ? ` (${trainerName})` : ''}`
      : resolvedPlanName
        ? `Gym Membership — ${resolvedPlanName}`
        : resolvedNotes || 'Fitness Membership / Services';

  let computedStart =
    invoice?.subscription?.startDate || invoice?.planStartDate || periodStartDate;
  if (!computedStart) {
    if (durationMonths && resolvedDueDate) {
      const dueRaw = String(resolvedDueDate).trim();
      const s = /^\d{4}-\d{2}-\d{2}$/.test(dueRaw)
        ? new Date(`${dueRaw}T12:00:00.000Z`)
        : new Date(resolvedDueDate);
      if (!Number.isNaN(s.getTime())) {
        computedStart = subtractCalendarMonthsUtc(s, durationMonths);
      }
    } else {
      computedStart = resolvedCreatedAt;
    }
  }
  const computedEnd = invoice?.subscription?.endDate || resolvedDueDate;
  const resolvedValidUpto =
    resolvedStatus === 'PAID' && invoice?.subscription?.endDate
      ? invoice.subscription.endDate
      : resolvedDueDate;

  const statusStyles = {
    PAID: { bg: '#dcfce7', color: '#166534' },
    PENDING: { bg: '#fef9c3', color: '#854d0e' },
    PARTIAL: { bg: '#ffedd5', color: '#9a3412' },
    OVERDUE: { bg: '#fee2e2', color: '#991b1b' },
  };
  const sc = statusStyles[resolvedStatus] || statusStyles.PENDING;

  const companyName = pickReal(companySettings?.companyName, DEFAULT_BRANDING.companyName);
  const isAtlasBrand = /^atlas(\s+fitness(\s+elite)?)?$/i.test(companyName.trim());
  const displayBrandName = isAtlasBrand ? 'ATLAS FITNESS ELITE' : companyName;
  const companyAddress = pickReal(companySettings?.address, DEFAULT_BRANDING.address);
  const companyContact = pickReal(companySettings?.companyContact, DEFAULT_BRANDING.companyContact);
  const companyEmail = pickReal(companySettings?.email, DEFAULT_BRANDING.email);
  const companyGst = pickReal(companySettings?.gstNumber, DEFAULT_BRANDING.gstNumber);
  const hsnCode = companySettings?.hsnCode || DEFAULT_BRANDING.hsnCode;

  const logoSrc = '/atlas-billing-logo.png?v=2';

  const padClass = compact ? 'p-4 text-[11px]' : 'invoice-front-body p-6 sm:p-8 text-xs';

  return (
    <div
      id={elementId}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: compact ? '0px' : '18px',
        color: '#1a1a1a',
        fontFamily: "'Segoe UI', Arial, sans-serif",
      }}
    >
      {!compact && (
        <div
          className="no-print"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: '11px',
            fontWeight: '600',
            color: '#64748b',
            padding: '0 2px',
          }}
        >
          <span>Page 1 of 2 — Front Side (Invoice &amp; Payment Summary)</span>
          <span>A4 Portrait • Duplex Ready</span>
        </div>
      )}

      {/* PAGE 1 (FRONT SIDE) */}
      <div
        className={compact ? 'invoice-sheet' : 'invoice-sheet invoice-sheet-front'}
        style={{
          background: '#fff',
          borderRadius: '8px',
          overflow: 'hidden',
          border: '1px solid #e2e8f0',
          boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
          ...(compact
            ? {}
            : {
                display: 'flex',
                flexDirection: 'column',
              }),
        }}
      >
        {/* Top Crimson Accent Bar */}
        <div style={{ height: '6px', background: 'linear-gradient(90deg, #c0001a, #e8002a)' }} />

        <div
          className={padClass}
          style={
            compact
              ? undefined
              : {
                  flex: '1 1 auto',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }
          }
        >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '16px', marginBottom: compact ? '10px' : '14px' }}>
          <div>
            <img
              src={logoSrc}
              alt={displayBrandName}
              style={{
                width: 'auto',
                height: compact ? '62px' : '86px',
                maxWidth: compact ? '160px' : '215px',
                objectFit: 'contain',
                objectPosition: 'left center',
                display: 'block',
                marginBottom: '6px',
              }}
              onError={(e) => {
                if (!e.currentTarget.dataset.fallbackApplied) {
                  e.currentTarget.dataset.fallbackApplied = '1';
                  e.currentTarget.src = '/atlas-logo.png?v=3';
                } else {
                  e.currentTarget.style.display = 'none';
                }
              }}
            />
            <div style={{ fontSize: compact ? '16px' : '20px', fontWeight: '900', letterSpacing: '0.6px', lineHeight: 1.15 }}>
              {isAtlasBrand ? (
                <>
                  <span style={{ color: '#c0001a' }}>ATLAS</span>{' '}
                  <span style={{ color: '#111111' }}>FITNESS ELITE</span>
                </>
              ) : (
                <span style={{ color: '#c0001a' }}>{displayBrandName}</span>
              )}
            </div>
            <div style={{ fontSize: compact ? '9px' : '10px', color: '#777', marginTop: '4px', lineHeight: 1.55 }}>
              {companyAddress === DEFAULT_BRANDING.address ? (
                <>
                  <div>{DEFAULT_BRANDING.addressLine1}</div>
                  <div>{DEFAULT_BRANDING.addressLine2}</div>
                </>
              ) : (
                <div>{companyAddress}</div>
              )}
              <div>Phone: {companyContact}</div>
              <div>Email: {companyEmail}</div>
              <div style={{ fontWeight: '700', color: '#444', marginTop: '3px' }}>
                GSTIN: {companyGst} &nbsp;|&nbsp; HSN: {hsnCode}
              </div>
            </div>
          </div>

          <div style={{ textAlign: 'right', flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', justifyContent: 'flex-start', paddingTop: compact ? '2px' : '4px' }}>
            <div style={{ fontSize: compact ? '22px' : '28px', fontWeight: '900', color: '#c0001a', letterSpacing: '1.5px', lineHeight: 1 }}>
              INVOICE
            </div>
            <div style={{ fontSize: compact ? '11px' : '13px', color: '#555', fontWeight: '700', marginTop: '4px' }}>
              # {resolvedInvoiceNumber}
            </div>
            <table style={{ marginLeft: 'auto', marginTop: '10px', fontSize: compact ? '10px' : '11.5px', borderCollapse: 'collapse' }}>
              <tbody>
                <tr>
                  <td style={{ padding: '2px 10px 2px 0', color: '#888' }}>Invoice Date</td>
                  <td style={{ fontWeight: '700', color: '#222', textAlign: 'right' }}>{formatDisplayDate(resolvedCreatedAt)}</td>
                </tr>
                <tr>
                  <td style={{ padding: '2px 10px 2px 0', color: '#888' }}>Valid Upto</td>
                  <td style={{ fontWeight: '700', color: '#222', textAlign: 'right' }}>{formatDisplayDate(resolvedValidUpto)}</td>
                </tr>
                <tr>
                  <td style={{ padding: '3px 10px 0 0', color: '#888' }}>Status</td>
                  <td style={{ paddingTop: '3px', textAlign: 'right' }}>
                    <span
                      style={{
                        background: sc.bg,
                        color: sc.color,
                        padding: '2px 9px',
                        borderRadius: '20px',
                        fontWeight: '700',
                        fontSize: '9.5px',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                        display: 'inline-block',
                      }}
                    >
                      {resolvedStatus}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Divider */}
        <div style={{ borderTop: '2px solid #f0f0f0', marginBottom: compact ? '10px' : '14px' }} />

        {/* Bill To Card */}
        <div style={{ marginBottom: compact ? '12px' : '16px' }}>
          <div style={{ fontSize: '9px', fontWeight: '800', color: '#c0001a', letterSpacing: '2px', textTransform: 'uppercase', marginBottom: '6px' }}>
            BILL TO
          </div>
          <div style={{ background: '#fafafa', border: '1px solid #f0f0f0', borderLeft: '4px solid #c0001a', borderRadius: '6px', padding: compact ? '9px 12px' : '12px 16px' }}>
            <div style={{ fontSize: compact ? '14px' : '16px', fontWeight: '800', color: '#111', marginBottom: '4px' }}>
              {memberFullName}
            </div>
            <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', fontSize: compact ? '10px' : '11.5px', color: '#555' }}>
              <span><b style={{ color: '#333' }}>Member ID:</b> {srcMember?.memberId || '—'}</span>
              <span>
                <b style={{ color: '#333' }}>Phone:</b>{' '}
                {(srcMember?.mobile && !String(srcMember.mobile).startsWith('LEGACY-')
                  ? srcMember.mobile
                  : srcMember?.altMobile || srcMember?.phone) || 'N/A'}
              </span>
              {srcMember?.email && <span><b style={{ color: '#333' }}>Email:</b> {srcMember.email}</span>}
            </div>
            {(resolvedMemberGst || resolvedMemberPan) && (
              <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', fontSize: compact ? '10px' : '11.5px', color: '#555', marginTop: '4px' }}>
                {resolvedMemberGst && <span><b style={{ color: '#333' }}>GSTIN:</b> {resolvedMemberGst}</span>}
                {resolvedMemberPan && <span><b style={{ color: '#333' }}>PAN:</b> {resolvedMemberPan}</span>}
              </div>
            )}
            {resolvedMemberAddress && (
              <div style={{ fontSize: compact ? '10px' : '11.5px', color: '#555', marginTop: '4px' }}>
                <b style={{ color: '#333' }}>Address:</b> {resolvedMemberAddress}
              </div>
            )}
          </div>
        </div>

        {/* Line Items Table */}
        <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: compact ? '10px' : '14px', fontSize: compact ? '11px' : '12.5px' }}>
          <thead>
            <tr style={{ background: '#1a1a1a', color: '#fff' }}>
              <th style={{ textAlign: 'left', padding: compact ? '7px 10px' : '10px 14px', fontWeight: '700', borderRadius: '4px 0 0 4px' }}>
                Description
              </th>
              <th style={{ textAlign: 'center', padding: compact ? '7px 8px' : '10px 12px', fontWeight: '700', width: compact ? '80px' : '110px' }}>
                Duration
              </th>
              <th style={{ textAlign: 'right', padding: compact ? '7px 10px' : '10px 14px', fontWeight: '700', width: compact ? '95px' : '130px', borderRadius: '0 4px 4px 0' }}>
                Amount
              </th>
            </tr>
          </thead>
          <tbody>
            <tr style={{ background: '#fff', borderBottom: '1px solid #f0f0f0' }}>
              <td style={{ padding: compact ? '9px 10px' : '12px 14px' }}>
                <div style={{ fontWeight: '700', color: '#111', marginBottom: '2px' }}>{itemTitle}</div>
                <div style={{ fontSize: compact ? '9.5px' : '10.5px', color: '#888' }}>
                  Period: {formatDisplayDate(computedStart)} → {formatDisplayDate(computedEnd)}
                </div>
              </td>
              <td style={{ padding: compact ? '9px 8px' : '12px', textAlign: 'center', color: '#555' }}>
                {durationLabel}
              </td>
              <td style={{ padding: compact ? '9px 10px' : '12px 14px', textAlign: 'right', fontWeight: '700', color: '#111' }}>
                {formatInr(planPrice)}
              </td>
            </tr>
          </tbody>
        </table>

        {/* Totals Section */}
        <div
          style={{
            display: 'flex',
            flexDirection: compact ? 'column-reverse' : 'row',
            justifyContent: 'space-between',
            alignItems: compact ? 'stretch' : 'flex-end',
            gap: '14px',
            marginBottom: compact ? '14px' : '22px',
          }}
        >
          {/* Total Amount in Words */}
          <div
            style={{
              flex: 1,
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderLeft: '4px solid #334155',
              borderRadius: '6px',
              padding: compact ? '9px 12px' : '12px 16px',
            }}
          >
            <div style={{ fontSize: '8.5px', fontWeight: '800', color: '#64748b', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '4px' }}>
              TOTAL AMOUNT (IN WORDS)
            </div>
            <div style={{ fontSize: compact ? '11px' : '13px', fontWeight: '700', color: '#1e293b', textTransform: 'capitalize' }}>
              {numberToWords(Math.round(grandTotal))}
            </div>
          </div>

          {/* Numeric Summary Card */}
          <div
            style={{
              width: compact ? '100%' : '270px',
              background: '#fafafa',
              border: '1px solid #ebebeb',
              borderRadius: '8px',
              padding: compact ? '10px 12px' : '14px 16px',
              fontSize: compact ? '11px' : '12px',
              flexShrink: 0,
            }}
          >
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <tbody>
                <tr>
                  <td style={{ padding: '4px 0', color: '#555' }}>Plan Price</td>
                  <td style={{ padding: '4px 0', color: '#222', textAlign: 'right', fontWeight: '600' }}>
                    {formatInr(planPrice)}
                  </td>
                </tr>
                {discountVal > 0 && (
                  <tr>
                    <td style={{ padding: '4px 0', color: '#16a34a' }}>
                      Discount {resolvedDiscountType === 'PERCENTAGE' ? `(${resolvedDiscount}%)` : '(Fixed)'}
                    </td>
                    <td style={{ padding: '4px 0', color: '#16a34a', textAlign: 'right', fontWeight: '600' }}>
                      − {formatInr(discountVal)}
                    </td>
                  </tr>
                )}
                <tr>
                  <td colSpan={2}><div style={{ borderTop: '1px dashed #ddd', margin: '4px 0' }} /></td>
                </tr>
                <tr>
                  <td style={{ padding: '4px 0', color: '#555', fontWeight: '600' }}>Taxable Value</td>
                  <td style={{ padding: '4px 0', color: '#222', textAlign: 'right', fontWeight: '600' }}>
                    {formatInr(taxable)}
                  </td>
                </tr>
                {gstAmount > 0 && (
                  <tr>
                    <td style={{ padding: '4px 0', color: '#555' }}>
                      GST ({Number.isInteger(rate) ? rate : rate.toFixed(1)}%)
                    </td>
                    <td style={{ padding: '4px 0', color: '#222', textAlign: 'right', fontWeight: '600' }}>
                      {formatInr(gstAmount)}
                    </td>
                  </tr>
                )}
                {resolvedLate > 0 && (
                  <tr>
                    <td style={{ padding: '4px 0', color: '#dc2626' }}>Late Fee</td>
                    <td style={{ padding: '4px 0', color: '#dc2626', textAlign: 'right', fontWeight: '600' }}>
                      {formatInr(resolvedLate)}
                    </td>
                  </tr>
                )}
                <tr>
                  <td colSpan={2}><div style={{ borderTop: '2px solid #1a1a1a', margin: '6px 0 4px' }} /></td>
                </tr>
                <tr>
                  <td style={{ padding: '4px 0', fontSize: compact ? '13px' : '14.5px', fontWeight: '800', color: '#111' }}>
                    Total Payable
                  </td>
                  <td style={{ padding: '4px 0', fontSize: compact ? '13px' : '14.5px', fontWeight: '800', color: '#c0001a', textAlign: 'right' }}>
                    {formatInr(grandTotal)}
                  </td>
                </tr>
                {(resolvedStatus === 'PAID' || paid > 0) && (
                  <tr>
                    <td style={{ padding: '4px 0 0', color: '#16a34a', fontWeight: '700' }}>✔ Amount Paid</td>
                    <td style={{ padding: '4px 0 0', color: '#16a34a', textAlign: 'right', fontWeight: '700' }}>
                      {formatInr(paid)}
                    </td>
                  </tr>
                )}
                {balance > 0.01 && resolvedStatus !== 'PAID' && (
                  <tr>
                    <td style={{ padding: '3px 0 0', color: '#b45309', fontWeight: '700' }}>Balance Due</td>
                    <td style={{ padding: '3px 0 0', color: '#b45309', textAlign: 'right', fontWeight: '700' }}>
                      {formatInr(balance)}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Page 1 Gym Rules (1 to 6: 1-3 left, 4-6 right) */}
        {!compact && (
          <div className="invoice-front-bottom-rules" style={{ borderTop: '1px solid #e5e7eb', paddingTop: '12px', marginTop: '12px', marginBottom: '10px' }}>
            <div style={{ textAlign: 'center', marginBottom: '10px' }}>
              <div style={{ fontSize: '11.5px', fontWeight: '800', letterSpacing: '1.4px', color: '#111', textTransform: 'uppercase' }}>
                ATLAS FITNESS ELITE — MEMBERSHIP TERMS &amp; GYM RULES (1–6)
              </div>
            </div>
            <div
              className="invoice-front-rules-grid"
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gridTemplateRows: 'repeat(3, auto)',
                gridAutoFlow: 'column',
                gap: '10px 18px',
              }}
            >
              {PAGE_1_GYM_RULES.map((rule) => (
                <div key={rule.n} className="reg-rule-card" style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
                  <div
                    style={{
                      minWidth: '19px',
                      height: '19px',
                      background: '#c0001a',
                      color: '#fff',
                      borderRadius: '50%',
                      fontSize: '9.5px',
                      fontWeight: '800',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      marginTop: '1px',
                    }}
                  >
                    {rule.n}
                  </div>
                  <div className="invoice-front-rule-text" style={{ fontSize: '10px', color: '#333', lineHeight: 1.44 }}>
                    <b style={{ color: '#111' }}>{rule.label}:</b> {rule.text}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer & Authorized Signatory + Stamp */}
        <div style={{ borderTop: '1px solid #eee', paddingTop: compact ? '10px' : '12px', marginTop: compact ? '10px' : '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '12px' }}>
          <div style={{ fontSize: compact ? '10px' : '11px', color: '#555', maxWidth: '320px' }}>
            <div style={{ fontWeight: '700', color: '#333', marginBottom: '3px' }}>Note:</div>
            <div>
              Thank you for choosing <b>Atlas</b>! Stay strong and keep pushing!
            </div>
            {resolvedPaymentMethod && (
              <div style={{ marginTop: '4px', fontSize: '9.5px', color: '#666' }}>
                Payment Method: <b>{resolvedPaymentMethod}{String(invoice?.notes || '').startsWith('Office QR Online Payment') ? ' (Paid via QR)' : ''}</b>
              </div>
            )}
            {resolvedTxnRef && (
              <div style={{ marginTop: '2px', fontSize: '9.5px', color: '#888' }}>
                Transaction ID: <span style={{ fontFamily: 'monospace' }}>{resolvedTxnRef}</span>
              </div>
            )}
          </div>

          <div style={{ textAlign: 'center', flexShrink: 0 }}>
            <div style={{ height: '64px', width: '130px', borderBottom: '1.5px solid #555', marginBottom: '5px', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <img
                src="/stamp.png"
                alt="Atlas Fitness Stamp"
                style={{
                  width: '62px',
                  height: '62px',
                  opacity: 0.9,
                  objectFit: 'contain',
                }}
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            </div>
            <div style={{ fontSize: '9px', fontWeight: '700', color: '#888', textTransform: 'uppercase', letterSpacing: '1.5px' }}>
              Authorized Signatory
            </div>
          </div>
        </div>
        </div>
        {/* Bottom Crimson Accent Bar (Page 1) */}
        <div style={{ height: '5px', background: 'linear-gradient(90deg, #c0001a, #e8002a)' }} />
      </div>

      {/* PAGE 2 (BACK SIDE): Full Rules, Important Notice & Member Acknowledgement */}
      {!compact && (
        <>
          <div
            className="no-print"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '11px',
              fontWeight: '600',
              color: '#64748b',
              padding: '4px 2px 0',
            }}
          >
            <span>Page 2 of 2 — Back Side (Membership Terms, Rules &amp; Signature)</span>
            <span>Prints on Back of A4 Sheet</span>
          </div>
          <div
            className="invoice-sheet invoice-sheet-back invoice-page-break"
            style={{
              background: '#fff',
              borderRadius: '8px',
              overflow: 'hidden',
              border: '1px solid #e2e8f0',
              boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
            }}
          >
            <div style={{ height: '6px', background: 'linear-gradient(90deg, #c0001a, #e8002a)' }} />
            <div className="invoice-back-body" style={{ padding: '18px 24px' }}>
              <div style={{ textAlign: 'center', marginBottom: '10px', paddingBottom: '7px', borderBottom: '2px solid #c0001a' }}>
                <div style={{ fontSize: '14px', fontWeight: '900', letterSpacing: '2.5px', color: '#111', textTransform: 'uppercase' }}>
                  {FULL_REGULATIONS_HEADER.title}
                </div>
                <div style={{ fontSize: '9.5px', fontWeight: '800', letterSpacing: '1.2px', color: '#c0001a', textTransform: 'uppercase', marginTop: '2px' }}>
                  {FULL_REGULATIONS_HEADER.subtitle}
                </div>
                <div style={{ fontSize: '8.5px', fontWeight: '700', letterSpacing: '1.8px', color: '#666', marginTop: '2px' }}>
                  {FULL_REGULATIONS_HEADER.tagline}
                </div>
              </div>

              <div
                className="invoice-back-rules-grid"
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '6px 16px',
                }}
              >
                {PAGE_2_GYM_RULES.map((rule) => (
                  <div
                    key={rule.n}
                    className="reg-rule-card"
                    style={{
                      display: 'flex',
                      gap: '6px',
                      alignItems: 'flex-start',
                      gridColumn: rule.paragraphs ? '1 / -1' : undefined,
                    }}
                  >
                    <div
                      style={{
                        minWidth: '15px',
                        height: '15px',
                        background: '#c0001a',
                        color: '#fff',
                        borderRadius: '50%',
                        fontSize: '7.5px',
                        fontWeight: '800',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        marginTop: '1px',
                      }}
                    >
                      {rule.n}
                    </div>
                    <div className="invoice-back-rule-text" style={{ fontSize: '8.3px', color: '#444', lineHeight: 1.36 }}>
                      <div style={{ fontWeight: '800', color: '#111', marginBottom: '1px' }}>
                        {rule.label}
                      </div>
                      {rule.paragraphs ? (
                        rule.paragraphs.map((p, idx) => (
                          <div key={idx} style={{ marginTop: idx > 0 ? '2px' : 0, fontWeight: idx === rule.paragraphs.length - 1 ? '700' : '400' }}>
                            {p}
                          </div>
                        ))
                      ) : (
                        <div>{rule.text}</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Important Notice */}
              <div
                className="reg-rule-card invoice-back-notice"
                style={{
                  marginTop: '9px',
                  background: '#fff5f5',
                  border: '1px solid #f5c2c7',
                  borderLeft: '4px solid #c0001a',
                  borderRadius: '6px',
                  padding: '8px 12px',
                }}
              >
                <div style={{ fontSize: '9px', fontWeight: '800', color: '#c0001a', letterSpacing: '1px', marginBottom: '3px' }}>
                  {IMPORTANT_NOTICE.title}
                </div>
                {IMPORTANT_NOTICE.paragraphs.map((p, idx) => (
                  <div key={idx} style={{ fontSize: '8.3px', color: '#444', lineHeight: 1.36, marginTop: idx > 0 ? '2px' : 0 }}>
                    {p}
                  </div>
                ))}
              </div>

              {/* Member Acknowledgement */}
              <div
                className="reg-rule-card invoice-back-ack"
                style={{
                  marginTop: '8px',
                  background: '#fafafa',
                  border: '1px solid #e2e8f0',
                  borderRadius: '6px',
                  padding: '8px 12px',
                }}
              >
                <div style={{ fontSize: '9px', fontWeight: '800', color: '#111', letterSpacing: '1px', marginBottom: '3px' }}>
                  {MEMBER_ACKNOWLEDGEMENT.title}
                </div>
                <div style={{ fontSize: '8.3px', color: '#444', lineHeight: 1.36 }}>
                  {MEMBER_ACKNOWLEDGEMENT.text}
                </div>
                <div
                  style={{
                    marginTop: '14px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-end',
                    gap: '16px',
                    fontSize: '8.8px',
                    color: '#555',
                  }}
                >
                  <div>
                    <b>Member:</b> {memberFullName} ({srcMember?.memberId || '—'})
                  </div>
                  <div style={{ display: 'flex', gap: '20px' }}>
                    <div style={{ textAlign: 'center', minWidth: '130px' }}>
                      <div style={{ borderBottom: '1px solid #666', height: '14px', marginBottom: '2px' }} />
                      <span style={{ fontSize: '8px', color: '#777' }}>Member Signature</span>
                    </div>
                    <div style={{ textAlign: 'center', minWidth: '85px' }}>
                      <div style={{ borderBottom: '1px solid #666', height: '14px', marginBottom: '2px' }} />
                      <span style={{ fontSize: '8px', color: '#777' }}>Date</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div style={{ height: '5px', background: 'linear-gradient(90deg, #c0001a, #e8002a)' }} />
          </div>
        </>
      )}
    </div>
  );
}
