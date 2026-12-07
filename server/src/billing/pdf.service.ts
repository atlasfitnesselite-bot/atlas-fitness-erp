import { Injectable } from '@nestjs/common';
import PDFDocument from 'pdfkit';
import * as fs from 'fs';
import * as path from 'path';
import {
  ATLAS_DEFAULT_BRANDING,
  ATLAS_FULL_REGULATIONS,
  ATLAS_GYM_RULES,
  formatInrCurrency,
  formatInvoiceDate,
  numberToWords,
  resolveAssetFile,
  resolveCompanyBranding,
} from './atlas-branding';
import { resolveEffectiveGstRate } from '../common/membership-renewal.helper';

const CRIMSON = '#c0001a';
const CRIMSON_BRIGHT = '#e8002a';
const DARK_TEXT = '#111111';
const BODY_TEXT = '#444444';
const MUTED_TEXT = '#777777';

@Injectable()
export class PdfService {
  private resolveFontPaths(): { regular?: string; bold?: string } {
    try {
      const regular = require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans.ttf');
      const bold = require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf');
      return {
        regular: fs.existsSync(regular) ? regular : undefined,
        bold: fs.existsSync(bold) ? bold : undefined,
      };
    } catch {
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

  private computeAmounts(invoice: any) {
    const rawAmount = Number(invoice.amount || 0);
    const discount = Number(invoice.discount || 0);
    const lateFee = Number(invoice.lateFee || 0);
    const gstAmount = Number(invoice.gstAmount || 0);
    const totalAmount = Number(invoice.totalAmount > 0 ? invoice.totalAmount : rawAmount);

    let planPrice = rawAmount;
    let discountVal = 0;

    // Legacy synced invoice compatibility: old DB stored `amount` already net of discount
    const isOldNetAmount =
      Math.abs(totalAmount - (rawAmount + gstAmount + lateFee)) < 0.1;

    if (discount > 0) {
      if (isOldNetAmount) {
        if (invoice.discountType === 'PERCENTAGE' && discount < 100) {
          planPrice = rawAmount / (1 - discount / 100);
          discountVal = planPrice * (discount / 100);
        } else {
          discountVal = discount;
          planPrice = rawAmount + discount;
        }
      } else {
        discountVal =
          invoice.discountType === 'PERCENTAGE'
            ? (planPrice * discount) / 100
            : discount;
      }
    }

    const taxableAmount = Math.max(0, planPrice - discountVal);
    const effectiveRate = resolveEffectiveGstRate({
      gstRate: invoice.gstRate,
      gstAmount,
      taxableAmount,
      fallbackRate: gstAmount > 0 ? 5 : 0,
    });
    const gstPercentageLabel = `${Number.isInteger(effectiveRate) ? effectiveRate : effectiveRate.toFixed(1)}%`;

    const normalizedStatus = String(
      invoice.status || invoice.paymentStatus || '',
    ).toUpperCase();
    const rawPaidAmount = Number(invoice.paidAmount || 0);
    // For PAID invoices, keep Amount Paid aligned with the normalized Total Payable (e.g. after 18% -> 5% GST conversion).
    const paidAmount = normalizedStatus === 'PAID' ? totalAmount : rawPaidAmount;
    const balanceDue =
      normalizedStatus === 'PAID' ? 0 : Math.max(0, totalAmount - paidAmount);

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

  private resolveDescriptionAndPeriod(invoice: any) {
    const activePlan = invoice.plan || invoice.subscription?.plan;
    const planDuration = activePlan?.durationInMonths || activePlan?.duration || null;

    let durationText = '-';
    if (planDuration) {
      durationText = `${planDuration} Month${planDuration > 1 ? 's' : ''}`;
    } else if (invoice.notes && /\d+\s*month/i.test(invoice.notes)) {
      const mMatch = invoice.notes.match(/(\d+)\s*month/i);
      if (mMatch) {
        const m = parseInt(mMatch[1], 10);
        durationText = `${m} Month${m > 1 ? 's' : ''}`;
      }
    } else if (invoice.notes && /\d+\s*session/i.test(invoice.notes)) {
      const sMatch = invoice.notes.match(/(\d+)\s*session/i);
      if (sMatch) durationText = `${sMatch[1]} Sessions`;
    }

    const title = activePlan?.name
      ? `Gym Membership — ${activePlan.name}`
      : invoice.notes || 'Fitness Membership / Services';

    let periodStart: Date = invoice.createdAt ? new Date(invoice.createdAt) : new Date();
    if (invoice.subscription?.startDate) {
      periodStart = new Date(invoice.subscription.startDate);
    } else if (planDuration && invoice.dueDate) {
      const calcStart = new Date(invoice.dueDate);
      calcStart.setMonth(calcStart.getMonth() - planDuration);
      periodStart = calcStart;
    }

    const periodEnd = invoice.subscription?.endDate || invoice.dueDate;
    const periodText = `Period: ${formatInvoiceDate(periodStart)} → ${formatInvoiceDate(periodEnd)}`;

    return { title, durationText, periodText };
  }

  /**
   * Generates a strict 2-page A4 portrait Atlas Fitness invoice PDF
   * with duplex-safe margins (Page 1: Invoice, Page 2: Rules & Acknowledgement).
   */
  async generateInvoicePdf(invoice: any, companySettings?: any): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      try {
        const PAGE_W = 595.28; // A4 width in pt (210mm)
        const PAGE_H = 841.89; // A4 height in pt (297mm)
        const MARGIN_X = 36;   // 12.7mm left/right A4 margin
        const MARGIN_Y = 30;   // 10.6mm top/bottom A4 margin
        const CONTENT_W = PAGE_W - MARGIN_X * 2; // 523.28pt

        const doc = new PDFDocument({
          margin: 0,
          size: [PAGE_W, PAGE_H],
          autoFirstPage: true,
        });
        const chunks: Buffer[] = [];
        doc.on('data', (chunk: Buffer) => chunks.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(chunks)));
        doc.on('error', reject);

        const fonts = this.resolveFontPaths();
        const REG = fonts.regular ? 'AtlasRegular' : 'Helvetica';
        const BOLD = fonts.bold ? 'AtlasBold' : 'Helvetica-Bold';
        if (fonts.regular) doc.registerFont(REG, fonts.regular);
        if (fonts.bold) doc.registerFont(BOLD, fonts.bold);

        const hasUnicodeFont = Boolean(fonts.regular);
        const fmtMoney = (val: number) => {
          const formatted = formatInrCurrency(val);
          return hasUnicodeFont ? formatted : formatted.replace('₹', 'Rs. ');
        };

        const branding = resolveCompanyBranding(companySettings);
        const displayBrandName = /^atlas(\s+fitness(\s+elite)?)?$/i.test(
          branding.companyName.trim(),
        )
          ? 'ATLAS'
          : branding.companyName;
        const logoPath =
          resolveAssetFile('atlas-billing-logo.png') ||
          resolveAssetFile('atlas-logo.png', companySettings?.companyLogo) ||
          resolveAssetFile('atlas-standing-logo.png');
        const stampPath = resolveAssetFile('stamp.png');

        const drawPageBars = () => {
          const topBarY = MARGIN_Y - 8;
          const tGrad = doc.linearGradient(MARGIN_X, topBarY, PAGE_W - MARGIN_X, topBarY);
          tGrad.stop(0, CRIMSON).stop(1, CRIMSON_BRIGHT);
          doc.rect(MARGIN_X, topBarY, CONTENT_W, 5).fill(tGrad);

          const bottomBarY = PAGE_H - MARGIN_Y + 3;
          const bGrad = doc.linearGradient(MARGIN_X, bottomBarY, PAGE_W - MARGIN_X, bottomBarY);
          bGrad.stop(0, CRIMSON).stop(1, CRIMSON_BRIGHT);
          doc.rect(MARGIN_X, bottomBarY, CONTENT_W, 4).fill(bGrad);
        };
        drawPageBars();

        // 2. HEADER LEFT (Logo + Brand + Address/GST/HSN)
        let leftY = MARGIN_Y + 6;
        if (logoPath) {
          try {
            doc.image(logoPath, MARGIN_X, leftY, { fit: [120, 38] });
            leftY += 42;
          } catch {
            // ignore broken logo file
          }
        }

        doc.font(BOLD).fontSize(17);
        doc.fillColor(CRIMSON).text(displayBrandName, MARGIN_X, leftY);
        leftY = doc.y + 3;

        doc.font(REG).fontSize(8).fillColor(MUTED_TEXT);
        if (branding.address === ATLAS_DEFAULT_BRANDING.address) {
          doc.text(ATLAS_DEFAULT_BRANDING.addressLine1, MARGIN_X, leftY, { width: 280 });
          doc.text(ATLAS_DEFAULT_BRANDING.addressLine2, MARGIN_X, doc.y + 1, { width: 280 });
        } else {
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

        // 2b. HEADER RIGHT (INVOICE + Number + Dates + Status Badge)
        const rightBoxX = 345;
        const rightBoxW = PAGE_W - MARGIN_X - rightBoxX;
        doc
          .font(BOLD)
          .fontSize(22)
          .fillColor(CRIMSON)
          .text('INVOICE', rightBoxX, MARGIN_Y + 6, { width: rightBoxW, align: 'right' });

        const invNo = invoice.invoiceNumber || invoice.id.slice(0, 8).toUpperCase();
        doc
          .font(BOLD)
          .fontSize(10.5)
          .fillColor('#555555')
          .text(`# ${invNo}`, rightBoxX, MARGIN_Y + 34, { width: rightBoxW, align: 'right' });

        let metaY = MARGIN_Y + 55;
        const labelX = 390;
        const labelW = 75;
        const valX = 470;
        const valW = PAGE_W - MARGIN_X - valX;

        const addMetaRow = (lbl: string, val: string) => {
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

        addMetaRow('Invoice Date', formatInvoiceDate(invoice.createdAt));
        addMetaRow('Valid Upto', formatInvoiceDate(invoice.dueDate));

        const normalizedStatus = String(invoice.status || invoice.paymentStatus || 'PENDING').toUpperCase();
        const statusPalette: Record<string, { bg: string; text: string }> = {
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

        // 3. DIVIDER
        let cursorY = Math.max(leftBottomY, rightBottomY) + 10;
        doc.moveTo(MARGIN_X, cursorY).lineTo(PAGE_W - MARGIN_X, cursorY).lineWidth(1.2).strokeColor('#efefef').stroke();
        cursorY += 10;

        // 4. BILL TO CARD
        doc.font(BOLD).fontSize(8).fillColor(CRIMSON).text('BILL TO', MARGIN_X, cursorY);
        cursorY += 12;

        const memberName = invoice.member
          ? `${invoice.member.firstName || ''} ${invoice.member.lastName && invoice.member.lastName !== '-' ? invoice.member.lastName : ''}`.trim() ||
            'Unknown Member'
          : 'Unknown Member';
        const memberCode = invoice.member?.memberId || invoice.memberId || '—';
        const rawMobile = invoice.member?.mobile ? String(invoice.member.mobile) : '';
        const memberPhone =
          (rawMobile && !rawMobile.startsWith('LEGACY-') ? rawMobile : '') ||
          invoice.member?.altMobile ||
          invoice.member?.phone ||
          'N/A';
        const memberEmail = invoice.member?.email || '';

        const line2Parts = [`Member ID: ${memberCode}`, `Phone: ${memberPhone}`];
        if (memberEmail) line2Parts.push(`Email: ${memberEmail}`);

        const taxParts: string[] = [];
        if (invoice.memberGstNumber) taxParts.push(`GSTIN: ${invoice.memberGstNumber}`);
        if (invoice.memberPanNumber) taxParts.push(`PAN: ${invoice.memberPanNumber}`);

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

        // 5. LINE ITEMS TABLE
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

        const {
          planPrice,
          discountVal,
          taxableAmount,
          gstAmount,
          gstPercentageLabel,
          lateFee,
          totalAmount,
          paidAmount,
          balanceDue,
        } = this.computeAmounts(invoice);

        doc.font(BOLD).fontSize(9.5).fillColor(DARK_TEXT).text(fmtMoney(planPrice), MARGIN_X + 400, cursorY + 13, {
          width: CONTENT_W - 412,
          align: 'right',
        });

        cursorY += rowH + 12;

        // 6. TOTALS ROW (Left: Amount in Words, Right: Summary Card)
        const wordsW = 268;
        const wordsText = numberToWords(Math.round(totalAmount));
        doc.font(BOLD).fontSize(9.5);
        const wordsTextH = doc.heightOfString(wordsText, { width: wordsW - 22 });
        const wordsBoxH = Math.max(46, wordsTextH + 26);

        const summaryRows: Array<{ label: string; value: string; color?: string; bold?: boolean; dividerBefore?: 'dashed' | 'solid' }> = [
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
        const sumW = CONTENT_W - wordsW - 16; // ~239
        const sumRowH = 16;
        const sumBoxH =
          16 +
          summaryRows.reduce((acc, r) => acc + sumRowH + (r.dividerBefore ? 7 : 0), 0);

        const totalsBottomY = cursorY + Math.max(wordsBoxH, sumBoxH);

        // Draw Amount in Words aligned at bottom of totals block (matching old layout)
        const wordsTopY = totalsBottomY - wordsBoxH;
        doc.roundedRect(MARGIN_X, wordsTopY, wordsW, wordsBoxH, 4).fillAndStroke('#f8fafc', '#e2e8f0');
        doc.rect(MARGIN_X, wordsTopY, 3.5, wordsBoxH).fill('#334155');
        doc.font(BOLD).fontSize(7.5).fillColor('#64748b').text('TOTAL AMOUNT (IN WORDS)', MARGIN_X + 12, wordsTopY + 8);
        doc.font(BOLD).fontSize(9.5).fillColor('#1e293b').text(wordsText, MARGIN_X + 12, wordsTopY + 21, {
          width: wordsW - 22,
        });

        // Draw Summary Box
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
          } else if (row.dividerBefore === 'solid') {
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

        // 7. MEMBERSHIP TERMS & GYM RULES (2-Column Grid)
        doc.moveTo(MARGIN_X, cursorY).lineTo(PAGE_W - MARGIN_X, cursorY).lineWidth(1.8).strokeColor('#1a1a1a').stroke();
        cursorY += 9;

        doc
          .font(BOLD)
          .fontSize(10.5)
          .fillColor(DARK_TEXT)
          .text('ATLAS', MARGIN_X, cursorY, { width: CONTENT_W, align: 'center', characterSpacing: 2 });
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

        const colGap = 16;
        const colW = (CONTENT_W - colGap) / 2;
        const textOffsetX = 18;
        const ruleTextW = colW - textOffsetX;
        const frontRuleFont = cursorY > 475 ? 6.5 : 6.9;

        for (let i = 0; i < ATLAS_GYM_RULES.length; i += 2) {
          const leftRule = ATLAS_GYM_RULES[i];
          const rightRule = ATLAS_GYM_RULES[i + 1];

          doc.font(REG).fontSize(frontRuleFont);
          const leftH = leftRule
            ? doc.heightOfString(`${leftRule.label}: ${leftRule.text}`, { width: ruleTextW, lineGap: 0.9 })
            : 0;
          const rightH = rightRule
            ? doc.heightOfString(`${rightRule.label}: ${rightRule.text}`, { width: ruleTextW, lineGap: 0.9 })
            : 0;
          const rowHeight = Math.max(leftH, rightH, 16) + 6;

          const drawRule = (rule: (typeof ATLAS_GYM_RULES)[number], rx: number) => {
            doc.circle(rx + 6.5, cursorY + 6.5, 6.5).fill(CRIMSON);
            doc.font(BOLD).fontSize(6.5).fillColor('#ffffff').text(rule.n, rx + 1.5, cursorY + 3.5, {
              width: 10,
              align: 'center',
            });

            doc
              .font(BOLD)
              .fontSize(frontRuleFont)
              .fillColor(DARK_TEXT)
              .text(`${rule.label}: `, rx + textOffsetX, cursorY, {
                width: ruleTextW,
                continued: true,
                lineGap: 0.9,
              });
            doc.font(REG).fillColor(BODY_TEXT).text(rule.text, {
              width: ruleTextW,
              lineGap: 0.9,
            });
          };

          if (leftRule) drawRule(leftRule, MARGIN_X);
          if (rightRule) drawRule(rightRule, MARGIN_X + colW + colGap);

          cursorY += rowHeight;
        }

        // 8. FOOTER & AUTHORIZED SIGNATORY WITH OFFICIAL STAMP
        const minFooterY = PAGE_H - MARGIN_Y - 76;
        const maxFooterY = PAGE_H - MARGIN_Y - 68;
        const footerY = Math.min(maxFooterY, Math.max(cursorY + 6, minFooterY));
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
          .text('Atlas', { continued: true })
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
            .text(
              `Transaction ID: ${invoice.razorpayPaymentId || invoice.transactionReference}`,
              MARGIN_X,
              extraInfoY,
            );
        }

        // Stamp + Signature block on right
        const sigBlockW = 135;
        const sigBlockX = PAGE_W - MARGIN_X - sigBlockW;
        const sigLineY = footerY + 58;

        if (stampPath) {
          try {
            doc.save();
            doc.opacity(0.85);
            doc.image(stampPath, sigBlockX + (sigBlockW - 60) / 2, footerY + 4, { fit: [60, 60] });
            doc.restore();
          } catch {
            // ignore broken stamp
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

        // 9. PAGE 2 (BACK SIDE): FULL MEMBERSHIP TERMS, GYM RULES (1-23) & ACKNOWLEDGEMENT
        doc.addPage({ margin: 0, size: [PAGE_W, PAGE_H] });
        drawPageBars();

        let regY = MARGIN_Y + 4;
        const drawRegHeader = (continued = false) => {
          doc
            .font(BOLD)
            .fontSize(11)
            .fillColor(DARK_TEXT)
            .text(ATLAS_FULL_REGULATIONS.title, MARGIN_X, regY, {
              width: CONTENT_W,
              align: 'center',
              characterSpacing: 2,
            });
          regY += 13;
          doc
            .font(BOLD)
            .fontSize(7.8)
            .fillColor(CRIMSON)
            .text(
              continued
                ? `${ATLAS_FULL_REGULATIONS.subtitle} (CONTINUED)`
                : ATLAS_FULL_REGULATIONS.subtitle,
              MARGIN_X,
              regY,
              { width: CONTENT_W, align: 'center', characterSpacing: 0.9 },
            );
          regY += 10.5;
          doc
            .font(BOLD)
            .fontSize(6.4)
            .fillColor(MUTED_TEXT)
            .text(ATLAS_FULL_REGULATIONS.tagline, MARGIN_X, regY, {
              width: CONTENT_W,
              align: 'center',
              characterSpacing: 1.3,
            });
          regY += 9.5;
          doc
            .moveTo(MARGIN_X, regY)
            .lineTo(PAGE_W - MARGIN_X, regY)
            .lineWidth(1.1)
            .strokeColor(CRIMSON)
            .stroke();
          regY += 7;
        };

        drawRegHeader(false);

        const regColGap = 13;
        const regColW = (CONTENT_W - regColGap) / 2;
        const regTextW = regColW - 16;
        const maxPageY = PAGE_H - MARGIN_Y - 4;

        const measureRuleRow = (rule: { n: string; label: string; text: string }, targetW = regTextW) => {
          doc.font(BOLD).fontSize(5.9);
          const titleH = doc.heightOfString(`${rule.label}`, {
            width: targetW,
            lineGap: 0.35,
          });
          doc.font(REG).fontSize(5.65);
          const bodyH = doc.heightOfString(rule.text, {
            width: targetW,
            lineGap: 0.38,
          });
          return titleH + bodyH + 3.2;
        };

        const drawRegRule = (
          rule: { n: string; label: string; text: string },
          rx: number,
          ry: number,
          targetW = regTextW,
        ) => {
          doc.circle(rx + 5, ry + 4.5, 4.8).fill(CRIMSON);
          doc.font(BOLD).fontSize(5.4).fillColor('#ffffff').text(rule.n, rx, ry + 2.1, {
            width: 10,
            align: 'center',
          });

          doc
            .font(BOLD)
            .fontSize(5.9)
            .fillColor(DARK_TEXT)
            .text(rule.label, rx + 13.5, ry, { width: targetW, lineGap: 0.35 });
          const afterTitleY = doc.y + 0.5;
          doc
            .font(REG)
            .fontSize(5.65)
            .fillColor(BODY_TEXT)
            .text(rule.text, rx + 13.5, afterTitleY, { width: targetW, lineGap: 0.38 });
        };

        // Render paired rules (1-22) in 2 columns, and odd trailing rule (23) full width so Page 2 stays balanced
        const regRules = ATLAS_FULL_REGULATIONS.rules;
        const pairedCount = regRules.length % 2 === 1 ? regRules.length - 1 : regRules.length;
        for (let i = 0; i < pairedCount; i += 2) {
          const leftRule = regRules[i];
          const rightRule = regRules[i + 1];
          const leftH = leftRule ? measureRuleRow(leftRule) : 0;
          const rightH = rightRule ? measureRuleRow(rightRule) : 0;
          const rowH = Math.max(leftH, rightH);

          if (leftRule) drawRegRule(leftRule, MARGIN_X, regY);
          if (rightRule) drawRegRule(rightRule, MARGIN_X + regColW + regColGap, regY);
          regY += rowH;
        }

        if (regRules.length % 2 === 1) {
          const fullRule = regRules[regRules.length - 1];
          const fullTextW = CONTENT_W - 16;
          const fullH = measureRuleRow(fullRule, fullTextW) + 1;
          drawRegRule(fullRule, MARGIN_X, regY, fullTextW);
          regY += fullH;
        }

        // Measure Important Notice + Member Acknowledgement block
        const noticeBody = ATLAS_FULL_REGULATIONS.importantNoticeParagraphs.join('  ');
        doc.font(REG).fontSize(5.8);
        const noticeH = doc.heightOfString(noticeBody, { width: CONTENT_W - 18, lineGap: 0.45 });
        const ackTextH = doc.heightOfString(ATLAS_FULL_REGULATIONS.acknowledgementText, {
          width: CONTENT_W - 18,
          lineGap: 0.45,
        });

        regY += 2;
        const noticeBoxH = noticeH + 16;
        doc.roundedRect(MARGIN_X, regY, CONTENT_W, noticeBoxH, 4).fillAndStroke('#fff5f5', '#f5c2c7');
        doc.rect(MARGIN_X, regY, 3.5, noticeBoxH).fill(CRIMSON);
        doc
          .font(BOLD)
          .fontSize(6.4)
          .fillColor(CRIMSON)
          .text(ATLAS_FULL_REGULATIONS.importantNoticeTitle, MARGIN_X + 9, regY + 3.5);
        doc
          .font(REG)
          .fontSize(5.8)
          .fillColor(BODY_TEXT)
          .text(noticeBody, MARGIN_X + 9, regY + 11.5, {
            width: CONTENT_W - 18,
            lineGap: 0.45,
          });
        regY += noticeBoxH + 4;

        const minAckH = ackTextH + 30;
        const availableAckH = Math.max(minAckH, maxPageY - regY - 2);
        const ackBoxH = Math.min(minAckH + 8, availableAckH);
        doc.roundedRect(MARGIN_X, regY, CONTENT_W, ackBoxH, 4).fillAndStroke('#fafafa', '#dddddd');
        doc
          .font(BOLD)
          .fontSize(6.4)
          .fillColor(DARK_TEXT)
          .text(ATLAS_FULL_REGULATIONS.acknowledgementTitle, MARGIN_X + 9, regY + 3.5);
        doc
          .font(REG)
          .fontSize(5.8)
          .fillColor(BODY_TEXT)
          .text(ATLAS_FULL_REGULATIONS.acknowledgementText, MARGIN_X + 9, regY + 11.5, {
            width: CONTENT_W - 18,
            lineGap: 0.45,
          });

        const sigRowY = regY + ackBoxH - 11;
        doc
          .font(BOLD)
          .fontSize(6.2)
          .fillColor('#555555')
          .text(`Member Name: ${memberName} (${memberCode})`, MARGIN_X + 9, sigRowY - 1);
        doc
          .moveTo(MARGIN_X + 250, sigRowY + 3.5)
          .lineTo(MARGIN_X + 390, sigRowY + 3.5)
          .lineWidth(0.8)
          .strokeColor('#666666')
          .stroke();
        doc
          .font(REG)
          .fontSize(5.8)
          .fillColor('#777777')
          .text('Member Signature', MARGIN_X + 250, sigRowY + 5, { width: 140, align: 'center' });
        doc
          .moveTo(MARGIN_X + 410, sigRowY + 3.5)
          .lineTo(PAGE_W - MARGIN_X - 9, sigRowY + 3.5)
          .lineWidth(0.8)
          .strokeColor('#666666')
          .stroke();
        doc
          .font(REG)
          .fontSize(5.8)
          .fillColor('#777777')
          .text('Date', MARGIN_X + 410, sigRowY + 5, {
            width: PAGE_W - MARGIN_X - 9 - (MARGIN_X + 410),
            align: 'center',
          });

        doc.end();
      } catch (err) {
        reject(err);
      }
    });
  }
}
