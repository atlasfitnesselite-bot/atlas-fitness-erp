import * as fs from 'fs';
import * as path from 'path';

export const ATLAS_DEFAULT_BRANDING = {
  companyName: 'Atlas Fitness',
  address: '3-4-98/4/204, New Narsina Nagar, Mallapur, Hyderabad, Telangana – 500076',
  addressLine1: '3-4-98/4/204, New Narsina Nagar, Mallapur,',
  addressLine2: 'Hyderabad, Telangana – 500076',
  companyContact: '+91 99882 29441 | +91 83175 29757',
  email: 'atlasfitnesselite@gmail.com',
  gstNumber: '36BNEPV0615C1ZA',
  hsnCode: '999723',
};

export const ATLAS_GYM_RULES = [
  {
    n: '1',
    label: 'General',
    text: 'Members must follow all gym policies, maintain discipline, and use equipment responsibly at all times. Entry is allowed only with a valid membership. Proper gym attire and shoes are mandatory.',
  },
  {
    n: '2',
    label: 'Equipment',
    text: 'All members are required to re-rack weights, dumbbells, and plates after use and avoid dropping equipment. Machines must be used correctly, and any damage must be reported immediately. Sharing equipment during peak hours is expected.',
  },
  {
    n: '3',
    label: 'Hygiene',
    text: 'Maintain strict hygiene. Carry a personal towel, wipe machines after use, and keep the gym clean. Dispose of waste properly and avoid leaving sweat on benches or machines.',
  },
  {
    n: '4',
    label: 'Safety',
    text: 'Always warm up and cool down. Use proper techniques and seek trainer guidance when needed. Avoid lifting beyond your capacity without assistance. The gym is not responsible for injuries caused by negligence.',
  },
  {
    n: '5',
    label: 'Conduct',
    text: 'Respect all members and staff. No fighting, arguments, abusive language, or misconduct will be tolerated. Any violation may result in immediate termination of membership without refund.',
  },
  {
    n: '6',
    label: 'Belongings & Fees',
    text: 'Personal belongings must be stored in lockers. Management is not responsible for any loss or damage. Lockers must be cleared after each session. Membership fees are non-refundable and non-transferable. No extensions or pauses unless approved by management.',
  },
];

const PLACEHOLDER_VALUES = new Set([
  '123 fitness ave, gym city',
  '29abcde1234f1z5',
  'info@atlasfitness.com',
  '9876543210',
]);

function pickRealValue(val: string | null | undefined, fallback: string): string {
  const trimmed = (val || '').trim();
  if (!trimmed || PLACEHOLDER_VALUES.has(trimmed.toLowerCase())) {
    return fallback;
  }
  return trimmed;
}

export function resolveCompanyBranding(companySettings?: any) {
  return {
    companyName: pickRealValue(
      companySettings?.companyName,
      ATLAS_DEFAULT_BRANDING.companyName,
    ),
    address: pickRealValue(
      companySettings?.address,
      ATLAS_DEFAULT_BRANDING.address,
    ),
    companyContact: pickRealValue(
      companySettings?.companyContact,
      ATLAS_DEFAULT_BRANDING.companyContact,
    ),
    email: pickRealValue(
      companySettings?.email,
      ATLAS_DEFAULT_BRANDING.email,
    ),
    gstNumber: pickRealValue(
      companySettings?.gstNumber,
      ATLAS_DEFAULT_BRANDING.gstNumber,
    ),
    hsnCode: ATLAS_DEFAULT_BRANDING.hsnCode,
  };
}

export function resolveAssetFile(filename: string, uploadedRelativePath?: string | null): string | undefined {
  const candidates = [
    uploadedRelativePath
      ? path.join(process.cwd(), uploadedRelativePath.replace(/^\//, ''))
      : null,
    uploadedRelativePath
      ? path.join(__dirname, '..', '..', uploadedRelativePath.replace(/^\//, ''))
      : null,
    path.join(__dirname, '..', '..', 'assets', filename),
    path.join(process.cwd(), 'assets', filename),
    path.join(process.cwd(), 'server', 'assets', filename),
  ].filter(Boolean) as string[];

  return candidates.find((p) => fs.existsSync(p));
}

export function formatInrCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);
}

export function formatInvoiceDate(dateVal: string | Date | null | undefined): string {
  if (!dateVal) return '—';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function numberToWords(rawNum: number): string {
  const num = Math.max(0, Number(rawNum) || 0);
  if (num === 0) return 'Zero Rupees Only';

  const a = [
    '', 'One ', 'Two ', 'Three ', 'Four ', 'Five ', 'Six ', 'Seven ', 'Eight ', 'Nine ', 'Ten ',
    'Eleven ', 'Twelve ', 'Thirteen ', 'Fourteen ', 'Fifteen ', 'Sixteen ', 'Seventeen ', 'Eighteen ', 'Nineteen ',
  ];
  const b = ['', '', 'Twenty ', 'Thirty ', 'Forty ', 'Fifty ', 'Sixty ', 'Seventy ', 'Eighty ', 'Ninety '];

  const twoDigits = (d: string) => {
    const n = Number(d);
    if (n === 0) return '';
    return n < 20 ? a[n] : b[Number(d[0])] + a[Number(d[1])];
  };

  const inWords = (nVal: number): string => {
    const strVal = Math.floor(nVal).toString();
    if (strVal.length > 9) return strVal;
    const match = ('000000000' + strVal).slice(-9).match(/^(\d{2})(\d{2})(\d{2})(\d{1})(\d{2})$/);
    if (!match) return '';
    let str = '';
    if (Number(match[1]) !== 0) str += `${twoDigits(match[1])}Crore `;
    if (Number(match[2]) !== 0) str += `${twoDigits(match[2])}Lakh `;
    if (Number(match[3]) !== 0) str += `${twoDigits(match[3])}Thousand `;
    if (Number(match[4]) !== 0) str += `${a[Number(match[4])]}Hundred `;
    if (Number(match[5]) !== 0) str += `${str !== '' ? 'and ' : ''}${twoDigits(match[5])}`;
    return str.trim();
  };

  const [wholePart, decPart] = num.toString().split('.');
  const rupees = inWords(parseInt(wholePart || '0', 10)) || 'Zero';
  let paise = '';
  if (decPart && parseInt(decPart, 10) > 0) {
    const twoDec = decPart.padEnd(2, '0').substring(0, 2);
    const paiseWords = inWords(parseInt(twoDec, 10));
    if (paiseWords) paise = ` and ${paiseWords} Paise`;
  }
  return `${rupees} Rupees${paise} Only`;
}
