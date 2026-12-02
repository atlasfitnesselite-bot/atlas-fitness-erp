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
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PdfService = void 0;
const common_1 = require("@nestjs/common");
const pdfkit_1 = __importDefault(require("pdfkit"));
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const atlas_branding_1 = require("./atlas-branding");
const CRIMSON = '#c0001a';
const CRIMSON_BRIGHT = '#e8002a';
const DARK_TEXT = '#111111';
const BODY_TEXT = '#444444';
const MUTED_TEXT = '#777777';
let PdfService = class PdfService {
    resolveFontPaths() {
        try {
            const regular = require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans.ttf');
            const bold = require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf');
            return {
                regular: fs.existsSync(regular) ? regular : undefined,
                bold: fs.existsSync(bold) ? bold : undefined,
            };
        }
        catch {
            const candidates = [
                path.join(process.cwd(), 'node_modules', 'dejavu-fonts-ttf', 'ttf'),
                path.join(process.cwd(), 'server', 'node_modules', 'dejavu-fonts-ttf', 'ttf'),
                path.join(__dirname, '..', '..', 'node_modules', 'dejavu-fonts-ttf', 'ttf'),
            ];
            for (const dir of candidates) {
                const reg = path.join(dir, 'DejaVuSans.ttf');
                const bld = path.join(dir, 'DejaVuSans-Bold.ttf');
                if (fs.existsSync(reg) && fs.existsSync(bld)) {
                    return { regular: reg, bold: bld };
                }
            }
            return {};
        }
    }
    computeAmounts(invoice) {
        const rawAmount = Number(invoice.amount || 0);
        const discount = Number(invoice.discount || 0);
        const lateFee = Number(invoice.lateFee || 0);
        const gstAmount = Number(invoice.gstAmount || 0);
        const totalAmount = Number(invoice.totalAmount > 0 ? invoice.totalAmount : rawAmount);
        let planPrice = rawAmount;
        let discountVal = 0;
        const isOldNetAmount = Math.abs(totalAmount - (rawAmount + gstAmount + lateFee)) < 0.1;
        if (discount > 0) {
            if (isOldNetAmount) {
                if (invoice.discountType === 'PERCENTAGE' && discount < 100) {
                    planPrice = rawAmount / (1 - discount / 100);
                    discountVal = planPrice * (discount / 100);
                }
                else {
                    discountVal = discount;
                    planPrice = rawAmount + discount;
                }
            }
            else {
                discountVal =
                    invoice.discountType === 'PERCENTAGE'
                        ? (planPrice * discount) / 100
                        : discount;
            }
        }
        const taxableAmount = Math.max(0, planPrice - discountVal);
        let gstPercentageLabel = '0%';
        if (invoice.gstRate !== undefined && invoice.gstRate !== null) {
            const r = Number(invoice.gstRate);
            gstPercentageLabel = `${Number.isInteger(r) ? r : r.toFixed(1)}%`;
        }
        else if (gstAmount > 0 && taxableAmount > 0) {
            gstPercentageLabel = `${Math.round((gstAmount / taxableAmount) * 100)}%`;
        }
        const paidAmount = Number(invoice.paidAmount || 0);
        const balanceDue = Math.max(0, totalAmount - paidAmount);
        return {
            planPrice,
            discountVal,
            taxableAmount,
            gstAmount,
            gstPercentageLabel,
            lateFee,
            totalAmount,
            paidAmount,
            balanceDue,
        };
    }
    resolveDescriptionAndPeriod(invoice) {
        const activePlan = invoice.plan || invoice.subscription?.plan;
        const planDuration = activePlan?.durationInMonths || activePlan?.duration || null;
        let durationText = '-';
        if (planDuration) {
            durationText = `${planDuration} Month${planDuration > 1 ? 's' : ''}`;
        }
        else if (invoice.notes && /\d+\s*month/i.test(invoice.notes)) {
            const mMatch = invoice.notes.match(/(\d+)\s*month/i);
            if (mMatch) {
                const m = parseInt(mMatch[1], 10);
                durationText = `${m} Month${m > 1 ? 's' : ''}`;
            }
        }
        else if (invoice.notes && /\d+\s*session/i.test(invoice.notes)) {
            const sMatch = invoice.notes.match(/(\d+)\s*session/i);
            if (sMatch)
                durationText = `${sMatch[1]} Sessions`;
        }
        const title = activePlan?.name
            ? `Gym Membership — ${activePlan.name}`
            : invoice.notes || 'Fitness Membership / Services';
        let periodStart = invoice.createdAt ? new Date(invoice.createdAt) : new Date();
        if (invoice.subscription?.startDate) {
            periodStart = new Date(invoice.subscription.startDate);
        }
        else if (planDuration && invoice.dueDate) {
            const calcStart = new Date(invoice.dueDate);
            calcStart.setMonth(calcStart.getMonth() - planDuration);
            periodStart = calcStart;
        }
        const periodEnd = invoice.subscription?.endDate || invoice.dueDate;
        const periodText = `Period: ${(0, atlas_branding_1.formatInvoiceDate)(periodStart)} → ${(0, atlas_branding_1.formatInvoiceDate)(periodEnd)}`;
        return { title, durationText, periodText };
    }
    async generateInvoicePdf(invoice, companySettings) {
        return new Promise((resolve, reject) => {
            try {
                const PAGE_W = 595.28;
                const PAGE_H = 841.89;
                const MARGIN_X = 36;
                const CONTENT_W = PAGE_W - MARGIN_X * 2;
                const doc = new pdfkit_1.default({
                    margin: 0,
                    size: [PAGE_W, PAGE_H],
                    autoFirstPage: true,
                });
                const chunks = [];
                doc.on('data', (chunk) => chunks.push(chunk));
                doc.on('end', () => resolve(Buffer.concat(chunks)));
                doc.on('error', reject);
                const fonts = this.resolveFontPaths();
                const REG = fonts.regular ? 'AtlasRegular' : 'Helvetica';
                const BOLD = fonts.bold ? 'AtlasBold' : 'Helvetica-Bold';
                if (fonts.regular)
                    doc.registerFont(REG, fonts.regular);
                if (fonts.bold)
                    doc.registerFont(BOLD, fonts.bold);
                const hasUnicodeFont = Boolean(fonts.regular);
                const fmtMoney = (val) => {
                    const formatted = (0, atlas_branding_1.formatInrCurrency)(val);
                    return hasUnicodeFont ? formatted : formatted.replace('₹', 'Rs. ');
                };
                const branding = (0, atlas_branding_1.resolveCompanyBranding)(companySettings);
                const logoPath = (0, atlas_branding_1.resolveAssetFile)('atlas-standing-logo.png') ||
                    (0, atlas_branding_1.resolveAssetFile)('atlas-logo.png', companySettings?.companyLogo);
                const stampPath = (0, atlas_branding_1.resolveAssetFile)('stamp.png');
                const topGrad = doc.linearGradient(0, 0, PAGE_W, 0);
                topGrad.stop(0, CRIMSON).stop(1, CRIMSON_BRIGHT);
                doc.rect(0, 0, PAGE_W, 7).fill(topGrad);
                let leftY = 18;
                if (logoPath) {
                    try {
                        doc.image(logoPath, MARGIN_X, leftY, { fit: [108, 46] });
                        leftY += 49;
                    }
                    catch {
                    }
                }
                doc.font(BOLD).fontSize(17);
                if (branding.companyName.toUpperCase() === 'ATLAS FITNESS') {
                    doc.fillColor(DARK_TEXT).text('ATLAS ', MARGIN_X, leftY, { continued: true });
                    doc.fillColor(CRIMSON).text('FITNESS');
                }
                else {
                    doc.fillColor(CRIMSON).text(branding.companyName, MARGIN_X, leftY);
                }
                leftY = doc.y + 3;
                doc.font(REG).fontSize(8).fillColor(MUTED_TEXT);
                if (branding.address === atlas_branding_1.ATLAS_DEFAULT_BRANDING.address) {
                    doc.text(atlas_branding_1.ATLAS_DEFAULT_BRANDING.addressLine1, MARGIN_X, leftY, { width: 280 });
                    doc.text(atlas_branding_1.ATLAS_DEFAULT_BRANDING.addressLine2, MARGIN_X, doc.y + 1, { width: 280 });
                }
                else {
                    doc.text(branding.address, MARGIN_X, leftY, { width: 280 });
                }
                doc.text(`Phone: ${branding.companyContact}`, MARGIN_X, doc.y + 2, { width: 280 });
                doc.text(`Email: ${branding.email}`, MARGIN_X, doc.y + 1, { width: 280 });
                doc
                    .font(BOLD)
                    .fontSize(8)
                    .fillColor(BODY_TEXT)
                    .text(`GSTIN: ${branding.gstNumber}   |   HSN: ${branding.hsnCode}`, MARGIN_X, doc.y + 3, {
                    width: 280,
                });
                const leftBottomY = doc.y;
                const rightBoxX = 345;
                const rightBoxW = PAGE_W - MARGIN_X - rightBoxX;
                doc
                    .font(BOLD)
                    .fontSize(24)
                    .fillColor(CRIMSON)
                    .text('INVOICE', rightBoxX, 20, { width: rightBoxW, align: 'right' });
                const invNo = invoice.invoiceNumber || invoice.id.slice(0, 8).toUpperCase();
                doc
                    .font(BOLD)
                    .fontSize(10.5)
                    .fillColor('#555555')
                    .text(`# ${invNo}`, rightBoxX, 50, { width: rightBoxW, align: 'right' });
                let metaY = 72;
                const labelX = 390;
                const labelW = 75;
                const valX = 470;
                const valW = PAGE_W - MARGIN_X - valX;
                const addMetaRow = (lbl, val) => {
                    doc.font(REG).fontSize(8.5).fillColor('#888888').text(lbl, labelX, metaY, {
                        width: labelW,
                        align: 'right',
                    });
                    doc.font(BOLD).fontSize(8.5).fillColor('#222222').text(val, valX, metaY, {
                        width: valW,
                        align: 'right',
                    });
                    metaY += 15;
                };
                addMetaRow('Invoice Date', (0, atlas_branding_1.formatInvoiceDate)(invoice.createdAt));
                addMetaRow('Valid Upto', (0, atlas_branding_1.formatInvoiceDate)(invoice.dueDate));
                const normalizedStatus = String(invoice.status || invoice.paymentStatus || 'PENDING').toUpperCase();
                const statusPalette = {
                    PAID: { bg: '#dcfce7', text: '#166534' },
                    PENDING: { bg: '#fef9c3', text: '#854d0e' },
                    PARTIAL: { bg: '#ffedd5', text: '#9a3412' },
                    OVERDUE: { bg: '#fee2e2', text: '#991b1b' },
                };
                const badgeStyle = statusPalette[normalizedStatus] || statusPalette.PENDING;
                doc.font(REG).fontSize(8.5).fillColor('#888888').text('Status', labelX, metaY + 2, {
                    width: labelW,
                    align: 'right',
                });
                const badgeW = Math.max(52, doc.font(BOLD).fontSize(8).widthOfString(normalizedStatus) + 18);
                const badgeX = PAGE_W - MARGIN_X - badgeW;
                doc.roundedRect(badgeX, metaY - 1, badgeW, 15, 7).fill(badgeStyle.bg);
                doc
                    .font(BOLD)
                    .fontSize(7.5)
                    .fillColor(badgeStyle.text)
                    .text(normalizedStatus, badgeX, metaY + 2.5, { width: badgeW, align: 'center' });
                const rightBottomY = metaY + 18;
                let cursorY = Math.max(leftBottomY, rightBottomY) + 10;
                doc.moveTo(MARGIN_X, cursorY).lineTo(PAGE_W - MARGIN_X, cursorY).lineWidth(1.2).strokeColor('#efefef').stroke();
                cursorY += 10;
                doc.font(BOLD).fontSize(8).fillColor(CRIMSON).text('BILL TO', MARGIN_X, cursorY);
                cursorY += 12;
                const memberName = invoice.member
                    ? `${invoice.member.firstName || ''} ${invoice.member.lastName && invoice.member.lastName !== '-' ? invoice.member.lastName : ''}`.trim() ||
                        'Unknown Member'
                    : 'Unknown Member';
                const memberCode = invoice.member?.memberId || invoice.memberId || '—';
                const rawMobile = invoice.member?.mobile ? String(invoice.member.mobile) : '';
                const memberPhone = (rawMobile && !rawMobile.startsWith('LEGACY-') ? rawMobile : '') ||
                    invoice.member?.altMobile ||
                    invoice.member?.phone ||
                    'N/A';
                const memberEmail = invoice.member?.email || '';
                const line2Parts = [`Member ID: ${memberCode}`, `Phone: ${memberPhone}`];
                if (memberEmail)
                    line2Parts.push(`Email: ${memberEmail}`);
                const taxParts = [];
                if (invoice.memberGstNumber)
                    taxParts.push(`GSTIN: ${invoice.memberGstNumber}`);
                if (invoice.memberPanNumber)
                    taxParts.push(`PAN: ${invoice.memberPanNumber}`);
                const hasTaxLine = taxParts.length > 0;
                const hasAddrLine = Boolean(invoice.memberAddress);
                const billCardH = 44 + (hasTaxLine ? 13 : 0) + (hasAddrLine ? 13 : 0);
                doc.roundedRect(MARGIN_X, cursorY, CONTENT_W, billCardH, 4).fillAndStroke('#fafafa', '#eeeeee');
                doc.rect(MARGIN_X, cursorY, 3.5, billCardH).fill(CRIMSON);
                let billY = cursorY + 8;
                doc.font(BOLD).fontSize(12.5).fillColor(DARK_TEXT).text(memberName, MARGIN_X + 14, billY, {
                    width: CONTENT_W - 24,
                });
                billY += 17;
                doc.font(REG).fontSize(8.5).fillColor('#555555').text(line2Parts.join('     |     '), MARGIN_X + 14, billY, {
                    width: CONTENT_W - 24,
                });
                billY += 13;
                if (hasTaxLine) {
                    doc.font(REG).fontSize(8.5).fillColor('#555555').text(taxParts.join('     |     '), MARGIN_X + 14, billY, {
                        width: CONTENT_W - 24,
                    });
                    billY += 13;
                }
                if (hasAddrLine) {
                    doc.font(REG).fontSize(8.5).fillColor('#555555').text(`Address: ${invoice.memberAddress}`, MARGIN_X + 14, billY, {
                        width: CONTENT_W - 24,
                    });
                }
                cursorY += billCardH + 12;
                const { title, durationText, periodText } = this.resolveDescriptionAndPeriod(invoice);
                doc.roundedRect(MARGIN_X, cursorY, CONTENT_W, 24, 3).fill('#1a1a1a');
                doc.font(BOLD).fontSize(9).fillColor('#ffffff');
                doc.text('Description', MARGIN_X + 12, cursorY + 7, { width: 270 });
                doc.text('Duration', MARGIN_X + 290, cursorY + 7, { width: 100, align: 'center' });
                doc.text('Amount', MARGIN_X + 400, cursorY + 7, { width: CONTENT_W - 412, align: 'right' });
                cursorY += 24;
                const rowH = 38;
                doc.rect(MARGIN_X, cursorY, CONTENT_W, rowH).fill('#ffffff');
                doc.moveTo(MARGIN_X, cursorY + rowH).lineTo(PAGE_W - MARGIN_X, cursorY + rowH).lineWidth(0.8).strokeColor('#eeeeee').stroke();
                doc.font(BOLD).fontSize(9.5).fillColor(DARK_TEXT).text(title, MARGIN_X + 12, cursorY + 7, {
                    width: 270,
                });
                doc.font(REG).fontSize(8).fillColor('#888888').text(periodText, MARGIN_X + 12, cursorY + 21, {
                    width: 270,
                });
                doc.font(REG).fontSize(9).fillColor('#555555').text(durationText, MARGIN_X + 290, cursorY + 13, {
                    width: 100,
                    align: 'center',
                });
                const { planPrice, discountVal, taxableAmount, gstAmount, gstPercentageLabel, lateFee, totalAmount, paidAmount, balanceDue, } = this.computeAmounts(invoice);
                doc.font(BOLD).fontSize(9.5).fillColor(DARK_TEXT).text(fmtMoney(Number(invoice.amount || 0)), MARGIN_X + 400, cursorY + 13, {
                    width: CONTENT_W - 412,
                    align: 'right',
                });
                cursorY += rowH + 12;
                const wordsW = 268;
                const wordsText = (0, atlas_branding_1.numberToWords)(Math.round(totalAmount));
                doc.font(BOLD).fontSize(9.5);
                const wordsTextH = doc.heightOfString(wordsText, { width: wordsW - 22 });
                const wordsBoxH = Math.max(46, wordsTextH + 26);
                const summaryRows = [
                    { label: 'Plan Price', value: fmtMoney(planPrice) },
                ];
                if (discountVal > 0) {
                    summaryRows.push({
                        label: invoice.discountType === 'PERCENTAGE' ? `Discount (${invoice.discount}%)` : 'Discount (Fixed)',
                        value: `- ${fmtMoney(discountVal)}`,
                        color: '#16a34a',
                    });
                }
                summaryRows.push({
                    label: 'Taxable Value',
                    value: fmtMoney(taxableAmount),
                    bold: true,
                    dividerBefore: 'dashed',
                });
                if (gstAmount > 0) {
                    summaryRows.push({
                        label: `GST (${gstPercentageLabel})`,
                        value: fmtMoney(gstAmount),
                    });
                }
                if (lateFee > 0) {
                    summaryRows.push({
                        label: 'Late Fee',
                        value: fmtMoney(lateFee),
                        color: '#dc2626',
                    });
                }
                summaryRows.push({
                    label: 'Total Payable',
                    value: fmtMoney(totalAmount),
                    color: CRIMSON,
                    bold: true,
                    dividerBefore: 'solid',
                });
                if (normalizedStatus === 'PAID' || paidAmount > 0) {
                    const checkMark = hasUnicodeFont ? '✔ ' : '';
                    summaryRows.push({
                        label: `${checkMark}Amount Paid`,
                        value: fmtMoney(paidAmount > 0 ? paidAmount : totalAmount),
                        color: '#16a34a',
                        bold: true,
                    });
                }
                if (balanceDue > 0.01 && normalizedStatus !== 'PAID') {
                    summaryRows.push({
                        label: 'Balance Due',
                        value: fmtMoney(balanceDue),
                        color: '#b45309',
                        bold: true,
                    });
                }
                const sumX = MARGIN_X + wordsW + 16;
                const sumW = CONTENT_W - wordsW - 16;
                const sumRowH = 16;
                const sumBoxH = 16 +
                    summaryRows.reduce((acc, r) => acc + sumRowH + (r.dividerBefore ? 7 : 0), 0);
                const totalsBottomY = cursorY + Math.max(wordsBoxH, sumBoxH);
                const wordsTopY = totalsBottomY - wordsBoxH;
                doc.roundedRect(MARGIN_X, wordsTopY, wordsW, wordsBoxH, 4).fillAndStroke('#f8fafc', '#e2e8f0');
                doc.rect(MARGIN_X, wordsTopY, 3.5, wordsBoxH).fill('#334155');
                doc.font(BOLD).fontSize(7.5).fillColor('#64748b').text('TOTAL AMOUNT (IN WORDS)', MARGIN_X + 12, wordsTopY + 8);
                doc.font(BOLD).fontSize(9.5).fillColor('#1e293b').text(wordsText, MARGIN_X + 12, wordsTopY + 21, {
                    width: wordsW - 22,
                });
                doc.roundedRect(sumX, cursorY, sumW, sumBoxH, 5).fillAndStroke('#fafafa', '#ebebeb');
                let sy = cursorY + 10;
                for (const row of summaryRows) {
                    if (row.dividerBefore === 'dashed') {
                        doc
                            .save()
                            .moveTo(sumX + 12, sy)
                            .lineTo(sumX + sumW - 12, sy)
                            .lineWidth(0.7)
                            .dash(3, { space: 2 })
                            .strokeColor('#dddddd')
                            .stroke()
                            .restore();
                        sy += 6;
                    }
                    else if (row.dividerBefore === 'solid') {
                        doc
                            .moveTo(sumX + 12, sy)
                            .lineTo(sumX + sumW - 12, sy)
                            .lineWidth(1.5)
                            .strokeColor('#1a1a1a')
                            .stroke();
                        sy += 6;
                    }
                    const isTotalRow = row.label === 'Total Payable';
                    doc
                        .font(row.bold ? BOLD : REG)
                        .fontSize(isTotalRow ? 10 : 8.5)
                        .fillColor(isTotalRow ? DARK_TEXT : row.color || '#555555')
                        .text(row.label, sumX + 12, sy, { width: 120 });
                    doc
                        .font(row.bold ? BOLD : BOLD)
                        .fontSize(isTotalRow ? 10.5 : 8.5)
                        .fillColor(row.color || '#222222')
                        .text(row.value, sumX + 128, sy, { width: sumW - 140, align: 'right' });
                    sy += sumRowH;
                }
                cursorY = totalsBottomY + 14;
                doc.moveTo(MARGIN_X, cursorY).lineTo(PAGE_W - MARGIN_X, cursorY).lineWidth(1.8).strokeColor('#1a1a1a').stroke();
                cursorY += 9;
                doc
                    .font(BOLD)
                    .fontSize(10.5)
                    .fillColor(DARK_TEXT)
                    .text('ATLAS FITNESS', MARGIN_X, cursorY, { width: CONTENT_W, align: 'center', characterSpacing: 2 });
                cursorY += 13;
                doc
                    .font(BOLD)
                    .fontSize(8)
                    .fillColor(CRIMSON)
                    .text('MEMBERSHIP TERMS & GYM RULES', MARGIN_X, cursorY, {
                    width: CONTENT_W,
                    align: 'center',
                    characterSpacing: 1.5,
                });
                cursorY += 14;
                const colGap = 18;
                const colW = (CONTENT_W - colGap) / 2;
                const textOffsetX = 20;
                const ruleTextW = colW - textOffsetX;
                for (let i = 0; i < atlas_branding_1.ATLAS_GYM_RULES.length; i += 2) {
                    const leftRule = atlas_branding_1.ATLAS_GYM_RULES[i];
                    const rightRule = atlas_branding_1.ATLAS_GYM_RULES[i + 1];
                    doc.font(REG).fontSize(7.1);
                    const leftH = leftRule
                        ? doc.heightOfString(`${leftRule.label}: ${leftRule.text}`, { width: ruleTextW, lineGap: 1.2 })
                        : 0;
                    const rightH = rightRule
                        ? doc.heightOfString(`${rightRule.label}: ${rightRule.text}`, { width: ruleTextW, lineGap: 1.2 })
                        : 0;
                    const rowHeight = Math.max(leftH, rightH, 18) + 8;
                    const drawRule = (rule, rx) => {
                        doc.circle(rx + 7, cursorY + 7, 7).fill(CRIMSON);
                        doc.font(BOLD).fontSize(7).fillColor('#ffffff').text(rule.n, rx + 2, cursorY + 4, {
                            width: 10,
                            align: 'center',
                        });
                        doc
                            .font(BOLD)
                            .fontSize(7.1)
                            .fillColor(DARK_TEXT)
                            .text(`${rule.label}: `, rx + textOffsetX, cursorY, {
                            width: ruleTextW,
                            continued: true,
                            lineGap: 1.2,
                        });
                        doc.font(REG).fillColor(BODY_TEXT).text(rule.text, {
                            width: ruleTextW,
                            lineGap: 1.2,
                        });
                    };
                    if (leftRule)
                        drawRule(leftRule, MARGIN_X);
                    if (rightRule)
                        drawRule(rightRule, MARGIN_X + colW + colGap);
                    cursorY += rowHeight;
                }
                const footerY = Math.max(cursorY + 6, PAGE_H - 94);
                doc.moveTo(MARGIN_X, footerY).lineTo(PAGE_W - MARGIN_X, footerY).lineWidth(0.8).strokeColor('#eeeeee').stroke();
                const noteY = footerY + 12;
                doc.font(BOLD).fontSize(8.5).fillColor('#333333').text('Note:', MARGIN_X, noteY);
                doc
                    .font(REG)
                    .fontSize(8.5)
                    .fillColor('#555555')
                    .text('Thank you for choosing ', MARGIN_X, noteY + 13, { continued: true })
                    .font(BOLD)
                    .fillColor(DARK_TEXT)
                    .text('Atlas Fitness', { continued: true })
                    .font(REG)
                    .fillColor('#555555')
                    .text('! Stay strong and keep pushing!');
                let extraInfoY = noteY + 26;
                if (invoice.paymentMethod) {
                    doc
                        .font(REG)
                        .fontSize(7.8)
                        .fillColor('#666666')
                        .text(`Payment Method: ${invoice.paymentMethod}`, MARGIN_X, extraInfoY);
                    extraInfoY += 11;
                }
                if (invoice.razorpayPaymentId || invoice.transactionReference) {
                    doc
                        .font(REG)
                        .fontSize(7.8)
                        .fillColor('#888888')
                        .text(`Transaction ID: ${invoice.razorpayPaymentId || invoice.transactionReference}`, MARGIN_X, extraInfoY);
                }
                const sigBlockW = 135;
                const sigBlockX = PAGE_W - MARGIN_X - sigBlockW;
                const sigLineY = footerY + 58;
                if (stampPath) {
                    try {
                        doc.save();
                        doc.opacity(0.85);
                        doc.image(stampPath, sigBlockX + (sigBlockW - 60) / 2, footerY + 4, { fit: [60, 60] });
                        doc.restore();
                    }
                    catch {
                    }
                }
                doc
                    .moveTo(sigBlockX, sigLineY)
                    .lineTo(sigBlockX + sigBlockW, sigLineY)
                    .lineWidth(1.2)
                    .strokeColor('#555555')
                    .stroke();
                doc
                    .font(BOLD)
                    .fontSize(7.5)
                    .fillColor('#888888')
                    .text('AUTHORIZED SIGNATORY', sigBlockX, sigLineY + 6, {
                    width: sigBlockW,
                    align: 'center',
                    characterSpacing: 1,
                });
                const drawPageBars = () => {
                    const tGrad = doc.linearGradient(0, 0, PAGE_W, 0);
                    tGrad.stop(0, CRIMSON).stop(1, CRIMSON_BRIGHT);
                    doc.rect(0, 0, PAGE_W, 7).fill(tGrad);
                    const bGrad = doc.linearGradient(0, PAGE_H - 5, PAGE_W, PAGE_H - 5);
                    bGrad.stop(0, CRIMSON).stop(1, CRIMSON_BRIGHT);
                    doc.rect(0, PAGE_H - 5, PAGE_W, 5).fill(bGrad);
                };
                drawPageBars();
                doc.addPage({ margin: 0, size: [PAGE_W, PAGE_H] });
                drawPageBars();
                let regY = 18;
                const drawRegHeader = (continued = false) => {
                    doc
                        .font(BOLD)
                        .fontSize(12)
                        .fillColor(DARK_TEXT)
                        .text(atlas_branding_1.ATLAS_FULL_REGULATIONS.title, MARGIN_X, regY, {
                        width: CONTENT_W,
                        align: 'center',
                        characterSpacing: 2.2,
                    });
                    regY += 15;
                    doc
                        .font(BOLD)
                        .fontSize(8.2)
                        .fillColor(CRIMSON)
                        .text(continued
                        ? `${atlas_branding_1.ATLAS_FULL_REGULATIONS.subtitle} (CONTINUED)`
                        : atlas_branding_1.ATLAS_FULL_REGULATIONS.subtitle, MARGIN_X, regY, { width: CONTENT_W, align: 'center', characterSpacing: 1 });
                    regY += 12;
                    doc
                        .font(BOLD)
                        .fontSize(6.8)
                        .fillColor(MUTED_TEXT)
                        .text(atlas_branding_1.ATLAS_FULL_REGULATIONS.tagline, MARGIN_X, regY, {
                        width: CONTENT_W,
                        align: 'center',
                        characterSpacing: 1.5,
                    });
                    regY += 11;
                    doc
                        .moveTo(MARGIN_X, regY)
                        .lineTo(PAGE_W - MARGIN_X, regY)
                        .lineWidth(1.2)
                        .strokeColor(CRIMSON)
                        .stroke();
                    regY += 9;
                };
                drawRegHeader(false);
                const regColGap = 14;
                const regColW = (CONTENT_W - regColGap) / 2;
                const regTextW = regColW - 18;
                const maxPageY = PAGE_H - 22;
                const measureRuleRow = (rule, targetW = regTextW) => {
                    doc.font(BOLD).fontSize(6.2);
                    const titleH = doc.heightOfString(`${rule.label}`, {
                        width: targetW,
                        lineGap: 0.45,
                    });
                    doc.font(REG).fontSize(5.95);
                    const bodyH = doc.heightOfString(rule.text, {
                        width: targetW,
                        lineGap: 0.5,
                    });
                    return titleH + bodyH + 4.2;
                };
                const drawRegRule = (rule, rx, ry, targetW = regTextW) => {
                    doc.circle(rx + 5.5, ry + 5, 5.2).fill(CRIMSON);
                    doc.font(BOLD).fontSize(5.8).fillColor('#ffffff').text(rule.n, rx, ry + 2.4, {
                        width: 11,
                        align: 'center',
                    });
                    doc
                        .font(BOLD)
                        .fontSize(6.2)
                        .fillColor(DARK_TEXT)
                        .text(rule.label, rx + 15, ry, { width: targetW, lineGap: 0.45 });
                    const afterTitleY = doc.y + 0.8;
                    doc
                        .font(REG)
                        .fontSize(5.95)
                        .fillColor(BODY_TEXT)
                        .text(rule.text, rx + 15, afterTitleY, { width: targetW, lineGap: 0.5 });
                };
                const regRules = atlas_branding_1.ATLAS_FULL_REGULATIONS.rules;
                const pairedCount = regRules.length % 2 === 1 ? regRules.length - 1 : regRules.length;
                for (let i = 0; i < pairedCount; i += 2) {
                    const leftRule = regRules[i];
                    const rightRule = regRules[i + 1];
                    const leftH = leftRule ? measureRuleRow(leftRule) : 0;
                    const rightH = rightRule ? measureRuleRow(rightRule) : 0;
                    const rowH = Math.max(leftH, rightH);
                    if (regY + rowH > maxPageY) {
                        doc.addPage({ margin: 0, size: [PAGE_W, PAGE_H] });
                        drawPageBars();
                        regY = 18;
                        drawRegHeader(true);
                    }
                    if (leftRule)
                        drawRegRule(leftRule, MARGIN_X, regY);
                    if (rightRule)
                        drawRegRule(rightRule, MARGIN_X + regColW + regColGap, regY);
                    regY += rowH;
                }
                if (regRules.length % 2 === 1) {
                    const fullRule = regRules[regRules.length - 1];
                    const fullTextW = CONTENT_W - 18;
                    const fullH = measureRuleRow(fullRule, fullTextW) + 2;
                    if (regY + fullH > maxPageY) {
                        doc.addPage({ margin: 0, size: [PAGE_W, PAGE_H] });
                        drawPageBars();
                        regY = 18;
                        drawRegHeader(true);
                    }
                    drawRegRule(fullRule, MARGIN_X, regY, fullTextW);
                    regY += fullH;
                }
                const noticeBody = atlas_branding_1.ATLAS_FULL_REGULATIONS.importantNoticeParagraphs.join('  ');
                doc.font(REG).fontSize(6.1);
                const noticeH = doc.heightOfString(noticeBody, { width: CONTENT_W - 20, lineGap: 0.6 });
                const ackTextH = doc.heightOfString(atlas_branding_1.ATLAS_FULL_REGULATIONS.acknowledgementText, {
                    width: CONTENT_W - 20,
                    lineGap: 0.6,
                });
                const bottomBoxesH = noticeH + 19 + ackTextH + 34 + 10;
                if (regY + bottomBoxesH > maxPageY) {
                    doc.addPage({ margin: 0, size: [PAGE_W, PAGE_H] });
                    drawPageBars();
                    regY = 18;
                    drawRegHeader(true);
                }
                regY += 2;
                const noticeBoxH = noticeH + 19;
                doc.roundedRect(MARGIN_X, regY, CONTENT_W, noticeBoxH, 4).fillAndStroke('#fff5f5', '#f5c2c7');
                doc.rect(MARGIN_X, regY, 3.5, noticeBoxH).fill(CRIMSON);
                doc
                    .font(BOLD)
                    .fontSize(6.8)
                    .fillColor(CRIMSON)
                    .text(atlas_branding_1.ATLAS_FULL_REGULATIONS.importantNoticeTitle, MARGIN_X + 10, regY + 4);
                doc
                    .font(REG)
                    .fontSize(6.1)
                    .fillColor(BODY_TEXT)
                    .text(noticeBody, MARGIN_X + 10, regY + 13, {
                    width: CONTENT_W - 20,
                    lineGap: 0.6,
                });
                regY += noticeBoxH + 5;
                const ackBoxH = ackTextH + 34;
                doc.roundedRect(MARGIN_X, regY, CONTENT_W, ackBoxH, 4).fillAndStroke('#fafafa', '#dddddd');
                doc
                    .font(BOLD)
                    .fontSize(6.8)
                    .fillColor(DARK_TEXT)
                    .text(atlas_branding_1.ATLAS_FULL_REGULATIONS.acknowledgementTitle, MARGIN_X + 10, regY + 4);
                doc
                    .font(REG)
                    .fontSize(6.1)
                    .fillColor(BODY_TEXT)
                    .text(atlas_branding_1.ATLAS_FULL_REGULATIONS.acknowledgementText, MARGIN_X + 10, regY + 13, {
                    width: CONTENT_W - 20,
                    lineGap: 0.6,
                });
                const sigRowY = regY + ackBoxH - 11;
                doc
                    .font(BOLD)
                    .fontSize(6.4)
                    .fillColor('#555555')
                    .text(`Member Name: ${memberName} (${memberCode})`, MARGIN_X + 10, sigRowY - 1);
                doc
                    .moveTo(MARGIN_X + 250, sigRowY + 4)
                    .lineTo(MARGIN_X + 390, sigRowY + 4)
                    .lineWidth(0.8)
                    .strokeColor('#666666')
                    .stroke();
                doc
                    .font(REG)
                    .fontSize(6)
                    .fillColor('#777777')
                    .text('Member Signature', MARGIN_X + 250, sigRowY + 6, { width: 140, align: 'center' });
                doc
                    .moveTo(MARGIN_X + 410, sigRowY + 4)
                    .lineTo(PAGE_W - MARGIN_X - 10, sigRowY + 4)
                    .lineWidth(0.8)
                    .strokeColor('#666666')
                    .stroke();
                doc
                    .font(REG)
                    .fontSize(6)
                    .fillColor('#777777')
                    .text('Date', MARGIN_X + 410, sigRowY + 6, {
                    width: PAGE_W - MARGIN_X - 10 - (MARGIN_X + 410),
                    align: 'center',
                });
                doc.end();
            }
            catch (err) {
                reject(err);
            }
        });
    }
};
exports.PdfService = PdfService;
exports.PdfService = PdfService = __decorate([
    (0, common_1.Injectable)()
], PdfService);
//# sourceMappingURL=pdf.service.js.map