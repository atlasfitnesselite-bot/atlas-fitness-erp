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
Object.defineProperty(exports, "__esModule", { value: true });
exports.ATLAS_GYM_RULES = exports.ATLAS_DEFAULT_BRANDING = void 0;
exports.resolveCompanyBranding = resolveCompanyBranding;
exports.resolveAssetFile = resolveAssetFile;
exports.formatInrCurrency = formatInrCurrency;
exports.formatInvoiceDate = formatInvoiceDate;
exports.numberToWords = numberToWords;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
exports.ATLAS_DEFAULT_BRANDING = {
    companyName: 'Atlas Fitness',
    address: '3-4-98/4/204, New Narsina Nagar, Mallapur, Hyderabad, Telangana – 500076',
    addressLine1: '3-4-98/4/204, New Narsina Nagar, Mallapur,',
    addressLine2: 'Hyderabad, Telangana – 500076',
    companyContact: '+91 99882 29441 | +91 83175 29757',
    email: 'atlasfitnesselite@gmail.com',
    gstNumber: '36BNEPV0615C1ZA',
    hsnCode: '999723',
};
exports.ATLAS_GYM_RULES = [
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
function pickRealValue(val, fallback) {
    const trimmed = (val || '').trim();
    if (!trimmed || PLACEHOLDER_VALUES.has(trimmed.toLowerCase())) {
        return fallback;
    }
    return trimmed;
}
function resolveCompanyBranding(companySettings) {
    return {
        companyName: pickRealValue(companySettings?.companyName, exports.ATLAS_DEFAULT_BRANDING.companyName),
        address: pickRealValue(companySettings?.address, exports.ATLAS_DEFAULT_BRANDING.address),
        companyContact: pickRealValue(companySettings?.companyContact, exports.ATLAS_DEFAULT_BRANDING.companyContact),
        email: pickRealValue(companySettings?.email, exports.ATLAS_DEFAULT_BRANDING.email),
        gstNumber: pickRealValue(companySettings?.gstNumber, exports.ATLAS_DEFAULT_BRANDING.gstNumber),
        hsnCode: exports.ATLAS_DEFAULT_BRANDING.hsnCode,
    };
}
function resolveAssetFile(filename, uploadedRelativePath) {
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
    ].filter(Boolean);
    return candidates.find((p) => fs.existsSync(p));
}
function formatInrCurrency(amount) {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(Number(amount) || 0);
}
function formatInvoiceDate(dateVal) {
    if (!dateVal)
        return '—';
    const d = new Date(dateVal);
    if (Number.isNaN(d.getTime()))
        return '—';
    return d.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
}
function numberToWords(rawNum) {
    const num = Math.max(0, Number(rawNum) || 0);
    if (num === 0)
        return 'Zero Rupees Only';
    const a = [
        '', 'One ', 'Two ', 'Three ', 'Four ', 'Five ', 'Six ', 'Seven ', 'Eight ', 'Nine ', 'Ten ',
        'Eleven ', 'Twelve ', 'Thirteen ', 'Fourteen ', 'Fifteen ', 'Sixteen ', 'Seventeen ', 'Eighteen ', 'Nineteen ',
    ];
    const b = ['', '', 'Twenty ', 'Thirty ', 'Forty ', 'Fifty ', 'Sixty ', 'Seventy ', 'Eighty ', 'Ninety '];
    const twoDigits = (d) => {
        const n = Number(d);
        if (n === 0)
            return '';
        return n < 20 ? a[n] : b[Number(d[0])] + a[Number(d[1])];
    };
    const inWords = (nVal) => {
        const strVal = Math.floor(nVal).toString();
        if (strVal.length > 9)
            return strVal;
        const match = ('000000000' + strVal).slice(-9).match(/^(\d{2})(\d{2})(\d{2})(\d{1})(\d{2})$/);
        if (!match)
            return '';
        let str = '';
        if (Number(match[1]) !== 0)
            str += `${twoDigits(match[1])}Crore `;
        if (Number(match[2]) !== 0)
            str += `${twoDigits(match[2])}Lakh `;
        if (Number(match[3]) !== 0)
            str += `${twoDigits(match[3])}Thousand `;
        if (Number(match[4]) !== 0)
            str += `${a[Number(match[4])]}Hundred `;
        if (Number(match[5]) !== 0)
            str += `${str !== '' ? 'and ' : ''}${twoDigits(match[5])}`;
        return str.trim();
    };
    const [wholePart, decPart] = num.toString().split('.');
    const rupees = inWords(parseInt(wholePart || '0', 10)) || 'Zero';
    let paise = '';
    if (decPart && parseInt(decPart, 10) > 0) {
        const twoDec = decPart.padEnd(2, '0').substring(0, 2);
        const paiseWords = inWords(parseInt(twoDec, 10));
        if (paiseWords)
            paise = ` and ${paiseWords} Paise`;
    }
    return `${rupees} Rupees${paise} Only`;
}
//# sourceMappingURL=atlas-branding.js.map