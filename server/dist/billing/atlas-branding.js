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
exports.ATLAS_FULL_REGULATIONS = exports.ATLAS_GYM_RULES = exports.ATLAS_DEFAULT_BRANDING = void 0;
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
exports.ATLAS_FULL_REGULATIONS = {
    title: 'ATLAS FITNESS ELITE',
    subtitle: 'MEMBERSHIP TERMS, GYM RULES & MEMBER RESPONSIBILITIES',
    tagline: 'DISCIPLINE • RESPECT • SAFETY • COMMITMENT',
    rules: [
        {
            n: '1',
            label: 'GENERAL RULES',
            text: 'All members must follow gym policies, maintain discipline, respect others, and use equipment responsibly. Entry is permitted only with a valid membership. Proper gym attire and a respectful attitude are mandatory.',
        },
        {
            n: '2',
            label: 'EQUIPMENT',
            text: 'Re-rack weights, dumbbells, and plates after use. Avoid dropping equipment. Machines must be used correctly and only as designed. Do not occupy equipment unnecessarily during peak hours.',
        },
        {
            n: '3',
            label: 'HYGIENE',
            text: 'Maintain strict personal hygiene. Carry a personal towel and wipe machines after use. Dispose of waste properly and avoid leaving sweat on benches or equipment.',
        },
        {
            n: '4',
            label: 'SAFETY',
            text: 'Always warm up and cool down. Use proper techniques and seek trainer assistance when needed. Avoid lifting beyond your capacity without assistance. The gym is not responsible for injuries resulting from negligence or improper use of equipment.',
        },
        {
            n: '5',
            label: 'CONDUCT & DISCIPLINE',
            text: 'Respect all members and staff. No fighting, arguments, abusive language, or misbehaviour will be tolerated. Any violation may result in immediate termination of membership without a refund, subject to management’s decision.',
        },
        {
            n: '6',
            label: 'BELONGINGS & FEES',
            text: 'Store belongings in designated areas. Members are responsible for their personal belongings. Management is not responsible for loss or damage. Membership fees are non-refundable and non-transferable. No extensions or pauses unless approved by management.',
        },
        {
            n: '7',
            label: 'FOCUS ON YOUR WORKOUT',
            text: 'Every member must concentrate on their own training. Do not interfere with, supervise, or unnecessarily comment on another member’s workout. Allow everyone to train independently and comfortably.',
        },
        {
            n: '8',
            label: 'NO UNAUTHORISED COACHING',
            text: 'Members are strictly prohibited from training or instructing other members unless authorised by Atlas Fitness management. Personal training guidance must be provided only by authorised trainers.',
        },
        {
            n: '9',
            label: 'RESPECT & PERSONAL BOUNDARIES',
            text: 'Respect every member, especially women. Avoid inappropriate staring, unwanted attention, comments, gestures, or behaviour that may make anyone feel uncomfortable or unsafe. Harassment of any kind will not be tolerated.',
        },
        {
            n: '10',
            label: 'PROPER WORKOUT ATTIRE',
            text: 'Members must wear appropriate gym clothing at all times. Shirtless workouts and inappropriate attire are strictly prohibited.',
        },
        {
            n: '11',
            label: 'MAINTAIN SILENCE & DISCIPLINE',
            text: 'Avoid shouting, speaking loudly, or disturbing others during workouts. If you need to make a personal phone call or have a loud conversation, please step outside the gym.',
        },
        {
            n: '12',
            label: 'DO NOT INTERFERE WITH OTHERS',
            text: 'Do not involve yourself in other members’ personal matters, arguments, discussions, or workouts. Respect everyone’s privacy and personal space. Do not disturb anyone while they are training.',
        },
        {
            n: '13',
            label: 'PERSONAL TRAINING – PUNCTUALITY & ATTENDANCE',
            text: 'Members enrolled in Personal Training must arrive on time for their scheduled sessions. Your training slot is reserved specifically for you. If you miss a scheduled session or arrive late, the missed time will not be extended, refunded, or rescheduled. Please respect your trainer’s time and maintain consistency in your training schedule.',
        },
        {
            n: '14',
            label: 'PROFESSIONAL BOUNDARIES & SOCIAL MEDIA',
            text: 'Members are advised not to exchange personal social media accounts, Instagram IDs, or private contact details with trainers or other gym members for unofficial purposes. Maintain professional boundaries at all times. Atlas Fitness is not responsible for private interactions, communications, or transactions taking place outside officially authorised gym services.',
        },
        {
            n: '15',
            label: 'PERSONAL SAFETY & AWARENESS',
            text: 'Always prioritise your personal safety. Do not blindly trust strangers or accept unsolicited offers, personal favours, or advice from other members. Keep your belongings secure and report any suspicious behaviour, harassment, or uncomfortable situations immediately to gym management.',
        },
        {
            n: '16',
            label: 'SUPPLEMENTS & HEALTH ADVICE',
            text: 'Atlas Fitness does not encourage misleading health claims, unauthorised supplement promotions, or pressure to purchase products from other members. Do not accept or consume supplements recommended or offered by strangers without proper verification. Always seek advice from a qualified healthcare professional before starting any supplement or health-related product.',
        },
        {
            n: '17',
            label: 'NO UNAUTHORISED SALES OR PROMOTIONS',
            text: 'Selling supplements, promoting outside businesses, collecting money, or advertising personal services inside the gym without management approval is strictly prohibited.',
        },
        {
            n: '18',
            label: 'RESPECT TRAINERS & GYM STAFF',
            text: 'Treat all trainers and staff with professionalism and respect. Follow authorised training instructions and do not pressure trainers for personal favours, free sessions, or services outside their professional responsibilities.',
        },
        {
            n: '19',
            label: 'MOBILE PHONE & PHOTOGRAPHY POLICY',
            text: 'Avoid excessive mobile phone usage while exercising. Do not photograph, record videos, or livestream other members without their clear permission. Respect everyone’s privacy, especially in changing and workout areas.',
        },
        {
            n: '20',
            label: 'CLEANLINESS & SHARED RESPONSIBILITY',
            text: 'Return weights and equipment to their designated places after use. Do not occupy equipment unnecessarily during peak hours. Keep workout areas clean and leave the equipment ready for the next member.',
        },
        {
            n: '21',
            label: 'ZERO TOLERANCE FOR HARASSMENT',
            text: 'Any form of harassment, intimidation, inappropriate behaviour, unwanted physical contact, or repeated disturbance towards any member or staff will be taken seriously. Atlas Fitness management reserves the right to investigate complaints and take appropriate disciplinary action, including membership suspension or termination.',
        },
        {
            n: '22',
            label: 'MANAGEMENT AUTHORITY & FINAL DECISION',
            text: 'All members must follow the rules and instructions issued by Atlas Fitness management. Management reserves the right to issue warnings, restrict access, suspend, or terminate membership in cases of serious or repeated violations, in accordance with applicable terms and policies.',
        },
        {
            n: '23',
            label: 'STRICTLY PROHIBITED – UNAUTHORISED FREELANCE TRAINERS & OUTSIDE COACHING',
            text: 'Atlas Fitness does not permit freelance trainers, independent fitness instructors, or outside coaches to conduct personal training, provide coaching services, or train clients inside the gym without prior written approval from management. Simply claiming to be a freelance trainer or having a personal connection with a member does not grant permission to coach or train anyone inside the premises. All trainers must be officially authorised by Atlas Fitness management and provide valid professional fitness certifications and qualifications when requested. Any member or outside individual found conducting unauthorised paid or unpaid training, coaching, or fitness instruction inside the gym will face immediate removal from the activity and may have their membership or access terminated, subject to management review and applicable policies. No outside coaching. No unauthorised freelance training. No exceptions without written management approval.',
        },
    ],
    importantNoticeTitle: 'IMPORTANT NOTICE',
    importantNoticeParagraphs: [
        'Atlas Fitness is a place for fitness, discipline, respect, and personal growth. Every member has the right to train in a safe, comfortable, and respectful environment.',
        'Failure to follow these rules may result in a warning, suspension, or termination of membership, subject to management’s decision and applicable policies.',
    ],
    acknowledgementTitle: 'MEMBER ACKNOWLEDGEMENT',
    acknowledgementText: 'I confirm that I have read and understood the Atlas Fitness Membership Terms, Gym Rules, and Member Responsibilities. I agree to follow these guidelines and maintain a respectful, safe, and disciplined gym environment.',
};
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
        timeZone: 'Asia/Kolkata',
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