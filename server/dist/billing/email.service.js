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
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.EmailService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../prisma/prisma.service");
const nodemailer = __importStar(require("nodemailer"));
const path = __importStar(require("path"));
const atlas_branding_1 = require("./atlas-branding");
const membership_renewal_helper_1 = require("../common/membership-renewal.helper");
let EmailService = class EmailService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    resolveLogoAttachment() {
        const logoPath = (0, atlas_branding_1.resolveAssetFile)('atlas-email-logo.png') || (0, atlas_branding_1.resolveAssetFile)('atlas-logo.png');
        if (logoPath) {
            return {
                filename: path.basename(logoPath),
                path: logoPath,
                cid: 'atlas-logo',
            };
        }
        return null;
    }
    wrapHtmlLayout(title, subtitle, bodyHtml, config, hasLogo) {
        return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        </head>
        <body style="margin:0;padding:0;background-color:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#0f172a;">
          <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f1f5f9;padding:24px 12px;">
            <tr>
              <td align="center">
                <table width="620" cellpadding="0" cellspacing="0" style="max-width:620px;width:100%;background-color:#ffffff;border-radius:10px;overflow:hidden;border:1px solid #e2e8f0;">
                  <!-- Header -->
                  <tr>
                    <td style="background:linear-gradient(135deg,#0f172a 0%,#991b1b 100%);padding:22px 28px;color:#ffffff;">
                      <table width="100%" cellpadding="0" cellspacing="0">
                        <tr>
                          <td style="vertical-align:middle;">
                            ${hasLogo ? `<img src="cid:atlas-logo" alt="${config.companyName}" style="max-height:42px;width:auto;vertical-align:middle;margin-right:12px;" />` : ''}
                            <span style="font-size:20px;font-weight:700;vertical-align:middle;letter-spacing:0.3px;">${config.companyName}</span>
                          </td>
                          <td align="right" style="vertical-align:middle;">
                            <span style="display:inline-block;background:rgba(255,255,255,0.16);padding:5px 12px;border-radius:999px;font-size:11px;font-weight:700;letter-spacing:0.6px;text-transform:uppercase;">
                              ${title}
                            </span>
                          </td>
                        </tr>
                      </table>
                      <p style="margin:10px 0 0 0;font-size:13px;color:#e2e8f0;">${subtitle}</p>
                    </td>
                  </tr>

                  <!-- Body -->
                  <tr>
                    <td style="padding:26px 28px;">
                      ${bodyHtml}
                    </td>
                  </tr>

                  <!-- Footer -->
                  <tr>
                    <td style="background-color:#f8fafc;padding:18px 28px;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;">
                      <p style="margin:0 0 4px 0;font-weight:700;color:#334155;">${config.companyName}</p>
                      ${config.address ? `<p style="margin:0 0 2px 0;">${config.address}</p>` : ''}
                      <p style="margin:0 0 2px 0;">
                        ${[config.companyContact ? `Phone: ${config.companyContact}` : null, `Email: ${config.from}`].filter(Boolean).join(' &nbsp;|&nbsp; ')}
                      </p>
                      ${config.gstNumber ? `<p style="margin:0;">GSTIN: ${config.gstNumber}</p>` : ''}
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
      </html>
    `;
    }
    async getTransporterAndSender() {
        const settings = await this.prisma.companySettings.findFirst();
        const host = settings?.smtpHost || process.env.SMTP_HOST;
        const port = settings?.smtpPort || Number(process.env.SMTP_PORT || 587);
        const user = settings?.smtpUser || process.env.SMTP_USER;
        const pass = settings?.smtpPass || process.env.SMTP_PASS;
        if (!host || !user || !pass) {
            return null;
        }
        const createTransporter = (targetPort) => nodemailer.createTransport({
            host,
            port: targetPort,
            secure: targetPort === 465,
            auth: { user, pass },
            connectionTimeout: 15000,
            greetingTimeout: 12000,
            socketTimeout: 30000,
        });
        const transporter = createTransporter(port);
        const fallbackTransporter = port === 587 ? createTransporter(465) : null;
        const branding = (0, atlas_branding_1.resolveCompanyBranding)(settings);
        return {
            transporter,
            fallbackTransporter,
            from: branding.email || user,
            companyName: branding.companyName,
            address: branding.address,
            companyContact: branding.companyContact,
            gstNumber: branding.gstNumber,
            emailNotifications: settings?.emailNotifications ?? true,
        };
    }
    async sendInvoiceEmail(invoice, pdfBuffer, filename) {
        if (!invoice.member?.email) {
            throw new common_1.BadRequestException('Member does not have an email address');
        }
        const config = await this.getTransporterAndSender();
        if (!config) {
            throw new common_1.BadRequestException('SMTP settings are not configured in Company Settings or environment variables');
        }
        const memberName = `${invoice.member.firstName || ''} ${invoice.member.lastName && invoice.member.lastName !== '-' ? invoice.member.lastName : ''}`.trim();
        const invNo = invoice.invoiceNumber || invoice.id.slice(0, 8).toUpperCase();
        const rawAmount = Number(invoice.amount || 0);
        const discSetting = Number(invoice.discount || 0);
        const lateFee = Number(invoice.lateFee || 0);
        const gstAmt = Number(invoice.gstAmount || 0);
        const total = Number(invoice.totalAmount > 0 ? invoice.totalAmount : rawAmount);
        const isOldNetAmount = Math.abs(total - (rawAmount + gstAmt + lateFee)) < 0.1;
        let planPrice = rawAmount;
        let discountVal = 0;
        if (discSetting > 0) {
            if (isOldNetAmount) {
                if (invoice.discountType === 'PERCENTAGE' && discSetting < 100) {
                    planPrice = rawAmount / (1 - discSetting / 100);
                    discountVal = planPrice * (discSetting / 100);
                }
                else {
                    discountVal = discSetting;
                    planPrice = rawAmount + discSetting;
                }
            }
            else {
                discountVal =
                    invoice.discountType === 'PERCENTAGE'
                        ? (planPrice * discSetting) / 100
                        : discSetting;
            }
        }
        const taxableAmount = Math.max(0, planPrice - discountVal);
        const isPaid = String(invoice.status || '').toUpperCase() === 'PAID';
        const paid = isPaid ? total : Number(invoice.paidAmount || 0);
        const balance = isPaid ? 0 : Math.max(0, total - paid);
        const gstRate = (0, membership_renewal_helper_1.resolveEffectiveGstRate)({
            gstRate: invoice.gstRate,
            gstAmount: gstAmt,
            taxableAmount,
            fallbackRate: gstAmt > 0 ? 5 : 0,
        });
        const activePlan = invoice.plan || invoice.subscription?.plan;
        const description = activePlan?.name
            ? `Membership Plan - ${activePlan.name}`
            : invoice.notes || 'Fitness Membership / Personal Training';
        const dates = (0, membership_renewal_helper_1.resolveInvoiceDates)(invoice);
        const invoiceDateLabel = (0, atlas_branding_1.formatInvoiceDate)(dates.invoiceDate);
        const planStartLabel = (0, atlas_branding_1.formatInvoiceDate)(dates.periodStart);
        const validUptoLabel = (0, atlas_branding_1.formatInvoiceDate)(dates.validUpto);
        const dueDateLabel = (0, atlas_branding_1.formatInvoiceDate)(dates.dueDate);
        const statusColor = invoice.status === 'PAID'
            ? '#15803d'
            : invoice.status === 'OVERDUE'
                ? '#dc2626'
                : '#b45309';
        const bodyHtml = `
      <p style="margin:0 0 14px 0;font-size:15px;">Dear <strong>${memberName || 'Member'}</strong>,</p>
      <p style="margin:0 0 18px 0;font-size:14px;color:#475569;line-height:1.5;">
        Thank you for choosing <strong>${config.companyName}</strong>. Please find your official invoice summary below. The detailed PDF copy is attached to this email.
      </p>

      <table width="100%" cellpadding="8" cellspacing="0" style="border-collapse:collapse;font-size:13px;border:1px solid #e2e8f0;border-radius:6px;">
        <tr style="background-color:#f8fafc;">
          <td style="border-bottom:1px solid #e2e8f0;color:#64748b;">Invoice Number</td>
          <td style="border-bottom:1px solid #e2e8f0;font-weight:700;text-align:right;">${invNo}</td>
        </tr>
        <tr>
          <td style="border-bottom:1px solid #e2e8f0;color:#64748b;">Invoice Date</td>
          <td style="border-bottom:1px solid #e2e8f0;font-weight:600;text-align:right;">${invoiceDateLabel}</td>
        </tr>
        <tr style="background-color:#f8fafc;">
          <td style="border-bottom:1px solid #e2e8f0;color:#64748b;">Member ID</td>
          <td style="border-bottom:1px solid #e2e8f0;font-weight:600;text-align:right;">${invoice.member.memberId || '-'}</td>
        </tr>
        <tr>
          <td style="border-bottom:1px solid #e2e8f0;color:#64748b;">Description</td>
          <td style="border-bottom:1px solid #e2e8f0;font-weight:600;text-align:right;">${description}</td>
        </tr>
        ${dates.hasPlanPeriod ? `
        <tr style="background-color:#f8fafc;">
          <td style="border-bottom:1px solid #e2e8f0;color:#64748b;">Plan Start Date</td>
          <td style="border-bottom:1px solid #e2e8f0;font-weight:600;text-align:right;">${planStartLabel}</td>
        </tr>
        <tr>
          <td style="border-bottom:1px solid #e2e8f0;color:#64748b;">Valid Upto / Due Date</td>
          <td style="border-bottom:1px solid #e2e8f0;font-weight:700;color:#0f172a;text-align:right;">${validUptoLabel}</td>
        </tr>` : `
        <tr style="background-color:#f8fafc;">
          <td style="border-bottom:1px solid #e2e8f0;color:#64748b;">Due Date</td>
          <td style="border-bottom:1px solid #e2e8f0;font-weight:700;text-align:right;">${dueDateLabel}</td>
        </tr>`}
        <tr style="background-color:#f8fafc;">
          <td style="border-bottom:1px solid #e2e8f0;color:#64748b;">Plan Price</td>
          <td style="border-bottom:1px solid #e2e8f0;text-align:right;">₹${planPrice.toFixed(2)}</td>
        </tr>
        ${discountVal > 0 ? `
        <tr>
          <td style="border-bottom:1px solid #e2e8f0;color:#15803d;">Discount${invoice.discountType === 'PERCENTAGE' && discSetting ? ` (${discSetting}%)` : ''}</td>
          <td style="border-bottom:1px solid #e2e8f0;color:#15803d;text-align:right;">- ₹${discountVal.toFixed(2)}</td>
        </tr>` : ''}
        <tr>
          <td style="border-bottom:1px solid #e2e8f0;color:#64748b;">GST (${gstRate}%)</td>
          <td style="border-bottom:1px solid #e2e8f0;text-align:right;">${gstRate > 0 ? `₹${gstAmt.toFixed(2)}` : '₹0.00 (No GST)'}</td>
        </tr>
        <tr style="background-color:#f8fafc;">
          <td style="border-bottom:1px solid #e2e8f0;font-weight:700;font-size:14px;">Grand Total</td>
          <td style="border-bottom:1px solid #e2e8f0;font-weight:700;font-size:14px;text-align:right;">₹${total.toFixed(2)}</td>
        </tr>
        <tr>
          <td style="border-bottom:1px solid #e2e8f0;color:#15803d;font-weight:600;">Paid Amount</td>
          <td style="border-bottom:1px solid #e2e8f0;color:#15803d;font-weight:600;text-align:right;">₹${paid.toFixed(2)}</td>
        </tr>
        <tr style="background-color:#f8fafc;">
          <td style="border-bottom:1px solid #e2e8f0;color:#64748b;">Balance Due</td>
          <td style="border-bottom:1px solid #e2e8f0;font-weight:700;text-align:right;">₹${balance.toFixed(2)}</td>
        </tr>
        <tr>
          <td style="color:#64748b;">Payment Status</td>
          <td style="text-align:right;font-weight:700;color:${statusColor};">${invoice.status}</td>
        </tr>
      </table>

      <p style="margin:18px 0 0 0;font-size:13px;color:#475569;">
        Invoice Date: <strong>${invoiceDateLabel}</strong>
        ${dates.hasPlanPeriod ? ` &nbsp;|&nbsp; Plan Period: <strong>${planStartLabel} → ${validUptoLabel}</strong>` : ` &nbsp;|&nbsp; Due Date: <strong>${dueDateLabel}</strong>`}
        ${invoice.paymentMethod ? ` &nbsp;|&nbsp; Payment Mode: <strong>${invoice.paymentMethod}</strong>` : ''}
      </p>
    `;
        const logo = this.resolveLogoAttachment();
        const attachments = [{ filename, content: pdfBuffer }];
        if (logo)
            attachments.push(logo);
        const mailPayload = {
            from: `"${config.companyName}" <${config.from}>`,
            to: invoice.member.email,
            subject: `${gstRate > 0 ? 'Tax Invoice' : 'Payment Receipt'} ${invNo} - ${config.companyName}`,
            text: `Hello ${memberName},\n\nPlease find attached your ${gstRate > 0 ? 'Tax Invoice' : 'Payment Receipt'} (${invNo}) for ${description}.\nInvoice Date: ${invoiceDateLabel}${dates.hasPlanPeriod ? ` | Plan Period: ${planStartLabel} -> ${validUptoLabel}` : ` | Due Date: ${dueDateLabel}`}\nTotal: INR ${total.toFixed(2)} | Paid: INR ${paid.toFixed(2)} | Balance: INR ${balance.toFixed(2)} | Status: ${invoice.status}.\n\nThank you,\n${config.companyName}`,
            html: this.wrapHtmlLayout(gstRate > 0 ? 'Tax Invoice' : 'Payment Receipt', `Invoice ${invNo} • ${description}`, bodyHtml, config, Boolean(logo)),
            attachments,
        };
        try {
            await config.transporter.sendMail(mailPayload);
        }
        catch (err) {
            const code = err?.code || '';
            const canRetrySsl = config.fallbackTransporter &&
                ['ETIMEDOUT', 'ECONNREFUSED', 'ESOCKET', 'ENETUNREACH', 'ECONNRESET'].includes(code);
            if (canRetrySsl && config.fallbackTransporter) {
                try {
                    await config.fallbackTransporter.sendMail(mailPayload);
                    return { success: true, message: `Invoice sent to ${invoice.member.email}` };
                }
                catch (retryErr) {
                    console.error('Invoice email delivery failed on fallback port 465:', retryErr);
                    throw new common_1.BadRequestException(retryErr?.response || retryErr?.message || 'Failed to deliver invoice email via SMTP');
                }
            }
            console.error('Invoice email delivery failed:', err);
            throw new common_1.BadRequestException(err?.response || err?.message || 'Failed to deliver invoice email via SMTP');
        }
        return { success: true, message: `Invoice sent to ${invoice.member.email}` };
    }
    async sendWelcomeEmail(member, planSummary) {
        if (!member.email)
            return;
        const config = await this.getTransporterAndSender();
        if (!config || !config.emailNotifications)
            return;
        const fullName = `${member.firstName} ${member.lastName && member.lastName !== '-' ? member.lastName : ''}`.trim();
        const bodyHtml = `
      <p style="margin:0 0 14px 0;font-size:15px;">Welcome aboard, <strong>${fullName}</strong>! 💪</p>
      <p style="margin:0 0 18px 0;font-size:14px;color:#475569;line-height:1.6;">
        We are thrilled to welcome you to <strong>${config.companyName}</strong>. Your membership profile has been activated and you are all set to begin your fitness journey with us!
      </p>

      <table width="100%" cellpadding="8" cellspacing="0" style="border-collapse:collapse;font-size:13px;border:1px solid #e2e8f0;">
        <tr style="background-color:#f8fafc;">
          <td style="border-bottom:1px solid #e2e8f0;color:#64748b;">Member Name</td>
          <td style="border-bottom:1px solid #e2e8f0;font-weight:700;text-align:right;">${fullName}</td>
        </tr>
        <tr>
          <td style="border-bottom:1px solid #e2e8f0;color:#64748b;">Member ID</td>
          <td style="border-bottom:1px solid #e2e8f0;font-weight:700;color:#dc2626;text-align:right;">${member.memberId}</td>
        </tr>
        ${planSummary ? `
        <tr style="background-color:#f8fafc;">
          <td style="border-bottom:1px solid #e2e8f0;color:#64748b;">Membership Plan</td>
          <td style="border-bottom:1px solid #e2e8f0;font-weight:600;text-align:right;">${planSummary.name}</td>
        </tr>
        <tr>
          <td style="border-bottom:1px solid #e2e8f0;color:#64748b;">Plan Start Date</td>
          <td style="border-bottom:1px solid #e2e8f0;font-weight:600;text-align:right;">${(0, atlas_branding_1.formatInvoiceDate)(planSummary.startDate)}</td>
        </tr>
        <tr style="background-color:#f8fafc;">
          <td style="border-bottom:1px solid #e2e8f0;color:#64748b;">Valid Upto</td>
          <td style="border-bottom:1px solid #e2e8f0;font-weight:700;text-align:right;">${(0, atlas_branding_1.formatInvoiceDate)(planSummary.endDate)}</td>
        </tr>` : ''}
        <tr>
          <td style="color:#64748b;">Gym Location</td>
          <td style="text-align:right;">${config.address || config.companyName}</td>
        </tr>
      </table>

      <p style="margin:18px 0 0 0;font-size:13px;color:#475569;line-height:1.5;">
        Keep your Member ID (<strong>${member.memberId}</strong>) handy at the reception desk for quick check-ins and personal training updates.
      </p>
    `;
        const logo = this.resolveLogoAttachment();
        try {
            await config.transporter.sendMail({
                from: `"${config.companyName}" <${config.from}>`,
                to: member.email,
                subject: `Welcome to ${config.companyName}! (ID: ${member.memberId})`,
                text: `Hello ${fullName},\n\nWelcome to ${config.companyName}! Your Member ID is ${member.memberId}.${planSummary ? `\nPlan: ${planSummary.name} (${(0, atlas_branding_1.formatInvoiceDate)(planSummary.startDate)} -> ${(0, atlas_branding_1.formatInvoiceDate)(planSummary.endDate)})` : ''}\n\nWe are excited to have you train with us!`,
                html: this.wrapHtmlLayout('Welcome', 'Your Fitness Journey Starts Today', bodyHtml, config, Boolean(logo)),
                attachments: logo ? [logo] : [],
            });
        }
        catch (err) {
            console.error('Welcome email failed:', err);
        }
    }
    async sendExpiryReminder(member, planName, daysLeft, expiryDate) {
        if (!member.email)
            return;
        const config = await this.getTransporterAndSender();
        if (!config || !config.emailNotifications)
            return;
        const expiryLabel = expiryDate ? (0, atlas_branding_1.formatInvoiceDate)(expiryDate) : null;
        const bodyHtml = `
      <p style="margin:0 0 14px 0;font-size:15px;">Hello <strong>${member.firstName}</strong>,</p>
      <p style="margin:0 0 18px 0;font-size:14px;color:#475569;line-height:1.6;">
        This is a friendly reminder that your gym membership plan at <strong>${config.companyName}</strong> is expiring soon. Please renew on time to enjoy uninterrupted access.
      </p>

      <table width="100%" cellpadding="8" cellspacing="0" style="border-collapse:collapse;font-size:13px;border:1px solid #e2e8f0;">
        <tr style="background-color:#f8fafc;">
          <td style="border-bottom:1px solid #e2e8f0;color:#64748b;">Member ID</td>
          <td style="border-bottom:1px solid #e2e8f0;font-weight:700;text-align:right;">${member.memberId}</td>
        </tr>
        <tr>
          <td style="border-bottom:1px solid #e2e8f0;color:#64748b;">Current Plan</td>
          <td style="border-bottom:1px solid #e2e8f0;font-weight:600;text-align:right;">${planName}</td>
        </tr>
        ${expiryLabel ? `
        <tr style="background-color:#f8fafc;">
          <td style="border-bottom:1px solid #e2e8f0;color:#64748b;">Expiry Date</td>
          <td style="border-bottom:1px solid #e2e8f0;font-weight:700;text-align:right;">${expiryLabel}</td>
        </tr>` : ''}
        <tr style="background-color:#fef2f2;">
          <td style="color:#b91c1c;font-weight:600;">Expires In</td>
          <td style="color:#b91c1c;font-weight:700;text-align:right;">${daysLeft} Day(s)</td>
        </tr>
      </table>

      <p style="margin:18px 0 0 0;font-size:13px;color:#475569;">
        Visit the front desk or call us at <strong>${config.companyContact}</strong> to renew your plan.
      </p>
    `;
        const logo = this.resolveLogoAttachment();
        try {
            await config.transporter.sendMail({
                from: `"${config.companyName}" <${config.from}>`,
                to: member.email,
                subject: `Membership Renewal Reminder (${daysLeft} Day(s) Left) - ${config.companyName}`,
                text: `Hello ${member.firstName},\n\nYour ${planName} membership (${member.memberId}) expires in ${daysLeft} day(s)${expiryLabel ? ` on ${expiryLabel}` : ''}. Please renew to continue uninterrupted access.\n\nThank you,\n${config.companyName}`,
                html: this.wrapHtmlLayout('Renewal Reminder', `Your ${planName} Plan Expires in ${daysLeft} Day(s)`, bodyHtml, config, Boolean(logo)),
                attachments: logo ? [logo] : [],
            });
        }
        catch (err) {
            console.error('Expiry reminder email failed:', err);
        }
    }
    async sendPtAssignmentEmail(params) {
        if (!params.memberEmail) {
            return { sent: false, reason: 'Member has no email address' };
        }
        const config = await this.getTransporterAndSender();
        if (!config) {
            return { sent: false, reason: 'SMTP settings not configured' };
        }
        const slotText = params.slotStart && params.slotEnd
            ? `${params.slotStart} - ${params.slotEnd} (1 hr 25 mins daily)${params.slotLocked ? ' [Locked by Admin]' : ''}`
            : 'To be scheduled with your trainer (1 hr 25 mins daily)';
        const bodyHtml = `
      <p style="margin:0 0 14px 0;font-size:15px;">Hello <strong>${params.memberName}</strong>,</p>
      <p style="margin:0 0 18px 0;font-size:14px;color:#475569;line-height:1.6;">
        Your Personal Training program at <strong>${config.companyName}</strong> has been confirmed! Here are your assigned trainer and daily schedule details:
      </p>

      <table width="100%" cellpadding="8" cellspacing="0" style="border-collapse:collapse;font-size:13px;border:1px solid #e2e8f0;">
        <tr style="background-color:#f8fafc;">
          <td style="border-bottom:1px solid #e2e8f0;color:#64748b;">Member ID</td>
          <td style="border-bottom:1px solid #e2e8f0;font-weight:700;text-align:right;">${params.memberCode || '-'}</td>
        </tr>
        <tr>
          <td style="border-bottom:1px solid #e2e8f0;color:#64748b;">Personal Trainer</td>
          <td style="border-bottom:1px solid #e2e8f0;font-weight:700;color:#dc2626;text-align:right;">${params.trainerName}</td>
        </tr>
        ${params.trainerMobile ? `
        <tr style="background-color:#f8fafc;">
          <td style="border-bottom:1px solid #e2e8f0;color:#64748b;">Trainer Contact</td>
          <td style="border-bottom:1px solid #e2e8f0;text-align:right;">${params.trainerMobile}</td>
        </tr>` : ''}
        ${params.trainerEmail ? `
        <tr>
          <td style="border-bottom:1px solid #e2e8f0;color:#64748b;">Trainer Email</td>
          <td style="border-bottom:1px solid #e2e8f0;text-align:right;">${params.trainerEmail}</td>
        </tr>` : ''}
        <tr style="background-color:#f8fafc;">
          <td style="border-bottom:1px solid #e2e8f0;color:#64748b;">PT Package</td>
          <td style="border-bottom:1px solid #e2e8f0;font-weight:600;text-align:right;">${params.packageName} (${params.sessionsTotal} Sessions)</td>
        </tr>
        <tr>
          <td style="border-bottom:1px solid #e2e8f0;color:#64748b;">Daily Time Slot</td>
          <td style="border-bottom:1px solid #e2e8f0;font-weight:700;text-align:right;">${slotText}</td>
        </tr>
        <tr style="background-color:#f8fafc;">
          <td style="border-bottom:1px solid #e2e8f0;color:#64748b;">Start Date</td>
          <td style="border-bottom:1px solid #e2e8f0;text-align:right;">${(0, atlas_branding_1.formatInvoiceDate)(params.startDate)}</td>
        </tr>
        <tr>
          <td style="color:#64748b;">Expiry Date</td>
          <td style="text-align:right;">${(0, atlas_branding_1.formatInvoiceDate)(params.expiryDate)}</td>
        </tr>
      </table>

      <p style="margin:18px 0 0 0;font-size:13px;color:#475569;">
        Please arrive 5–10 minutes prior to your scheduled 1 hr 25 min slot. Let&apos;s crush your fitness goals!
      </p>
    `;
        const text = [
            `Hello ${params.memberName}${params.memberCode ? ` (${params.memberCode})` : ''},`,
            '',
            `Your Personal Trainer has been assigned at ${config.companyName}!`,
            '',
            `Personal Trainer: ${params.trainerName}`,
            params.trainerMobile ? `Trainer Contact: ${params.trainerMobile}` : null,
            params.trainerEmail ? `Trainer Email: ${params.trainerEmail}` : null,
            `Package: ${params.packageName} (${params.sessionsTotal} sessions)`,
            `Daily Time Slot: ${slotText}`,
            `Start Date: ${(0, atlas_branding_1.formatInvoiceDate)(params.startDate)}`,
            `Expiry Date: ${(0, atlas_branding_1.formatInvoiceDate)(params.expiryDate)}`,
            '',
            `Thank you,\n${config.companyName}`,
        ]
            .filter((line) => line !== null)
            .join('\n');
        const logo = this.resolveLogoAttachment();
        try {
            await config.transporter.sendMail({
                from: `"${config.companyName}" <${config.from}>`,
                to: params.memberEmail,
                subject: `Personal Trainer Assigned (${params.trainerName}) - ${config.companyName}`,
                text,
                html: this.wrapHtmlLayout('Personal Training', `Trainer: ${params.trainerName} • ${params.packageName}`, bodyHtml, config, Boolean(logo)),
                attachments: logo ? [logo] : [],
            });
            return { sent: true };
        }
        catch (err) {
            console.error('PT assignment email failed:', err);
            return { sent: false, reason: err?.message || 'Failed to send email' };
        }
    }
    async sendPasswordResetOtpEmail(toEmail, name, otp) {
        const config = await this.getTransporterAndSender();
        if (!config) {
            return { sent: false, reason: 'SMTP settings are not configured' };
        }
        const bodyHtml = `
      <p style="margin:0 0 14px 0;font-size:15px;">Hello <strong>${name || 'User'}</strong>,</p>
      <p style="margin:0 0 18px 0;font-size:14px;color:#475569;line-height:1.6;">
        Use the 6-digit One-Time Password (OTP) below to reset your <strong>${config.companyName}</strong> account password. This OTP is valid for <strong>10 minutes</strong>:
      </p>
      <div style="text-align:center;margin:24px 0;">
        <div style="display:inline-block;background-color:#0f172a;border:2px solid #dc2626;border-radius:10px;padding:16px 32px;">
          <span style="font-family:'Courier New',Courier,monospace;font-size:32px;font-weight:800;letter-spacing:10px;color:#ffffff;padding-left:10px;">
            ${otp}
          </span>
        </div>
      </div>
      <p style="margin:0;font-size:12px;color:#64748b;line-height:1.5;">
        Do not share this code with anyone. If you did not request a password reset, you can safely ignore this email.
      </p>
    `;
        const logo = this.resolveLogoAttachment();
        try {
            await config.transporter.sendMail({
                from: `"${config.companyName}" <${config.from}>`,
                to: toEmail,
                subject: `Password Reset OTP (${otp}) - ${config.companyName}`,
                text: `Hello ${name || 'User'},\n\nYour ${config.companyName} password reset OTP is: ${otp}\n\nThis OTP is valid for 10 minutes. Do not share it with anyone.\nIf you did not request this, please ignore this email.`,
                html: this.wrapHtmlLayout('Password Reset OTP', 'One-Time Verification Code', bodyHtml, config, Boolean(logo)),
                attachments: logo ? [logo] : [],
            });
            return { sent: true };
        }
        catch (err) {
            console.error('Password reset OTP email failed:', err);
            return { sent: false, reason: err?.message || 'Failed to send OTP email' };
        }
    }
    async sendPasswordResetEmail(toEmail, name, resetUrl) {
        const config = await this.getTransporterAndSender();
        if (!config) {
            return { sent: false, reason: 'SMTP settings not configured' };
        }
        const bodyHtml = `
      <p style="margin:0 0 14px 0;font-size:15px;">Hello <strong>${name || 'User'}</strong>,</p>
      <p style="margin:0 0 18px 0;font-size:14px;color:#475569;line-height:1.6;">
        We received a request to reset your <strong>${config.companyName}</strong> account password. Click the button below to set a new password (this link expires in 1 hour):
      </p>
      <div style="text-align:center;margin:24px 0;">
        <a href="${resetUrl}" style="display:inline-block;background-color:#dc2626;color:#ffffff;text-decoration:none;font-weight:700;padding:12px 24px;border-radius:6px;font-size:14px;">
          Reset Password
        </a>
      </div>
      <p style="margin:0;font-size:12px;color:#64748b;word-break:break-all;">
        If the button doesn&apos;t work, copy and paste this link into your browser:<br />
        <a href="${resetUrl}" style="color:#dc2626;">${resetUrl}</a>
      </p>
    `;
        const logo = this.resolveLogoAttachment();
        try {
            await config.transporter.sendMail({
                from: `"${config.companyName}" <${config.from}>`,
                to: toEmail,
                subject: `Password Reset Request - ${config.companyName}`,
                text: `Hello ${name || 'User'},\n\nReset your ${config.companyName} password using this link (valid for 1 hour):\n${resetUrl}\n\nIf you did not request this, please ignore this email.`,
                html: this.wrapHtmlLayout('Password Reset', 'Secure Account Password Recovery', bodyHtml, config, Boolean(logo)),
                attachments: logo ? [logo] : [],
            });
            return { sent: true };
        }
        catch (err) {
            console.error('Password reset email failed:', err);
            return { sent: false, reason: err?.message };
        }
    }
    escapeHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }
    async sendFitnessPlanEmail(params) {
        if (!params.toEmail) {
            throw new common_1.BadRequestException('Member does not have an email address on file');
        }
        const config = await this.getTransporterAndSender();
        if (!config) {
            throw new common_1.BadRequestException('SMTP settings are not configured in Company Settings or environment variables');
        }
        let parsedContent = params.content;
        if (typeof parsedContent === 'string') {
            try {
                parsedContent = JSON.parse(parsedContent);
            }
            catch {
                parsedContent = { fullText: parsedContent };
            }
        }
        parsedContent = parsedContent && typeof parsedContent === 'object' ? parsedContent : {};
        const isDiet = String(params.planType).toUpperCase() === 'DIET';
        const planLabel = isDiet ? 'Diet & Nutrition Plan' : 'Workout & Training Plan';
        const escapedTitle = this.escapeHtml(params.title || planLabel);
        const escapedMember = this.escapeHtml(params.memberName || 'Member');
        const escapedTrainer = this.escapeHtml(params.trainerName || 'Atlas Fitness Coach');
        const sections = [];
        if (!isDiet) {
            if (parsedContent.description) {
                sections.push(`<p style="margin:0 0 14px 0;font-size:14px;color:#334155;"><strong>Goal / Notes:</strong> ${this.escapeHtml(parsedContent.description)}</p>`);
            }
            if (Array.isArray(parsedContent.exercises) && parsedContent.exercises.length > 0) {
                const rows = parsedContent.exercises
                    .filter((ex) => ex?.name)
                    .map((ex) => `
            <tr>
              <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;font-weight:600;">${this.escapeHtml(ex.name)}</td>
              <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;text-align:center;">${this.escapeHtml(String(ex.sets ?? '-'))}</td>
              <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;text-align:center;">${this.escapeHtml(String(ex.reps ?? '-'))}</td>
            </tr>`)
                    .join('');
                if (rows) {
                    sections.push(`
            <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;border:1px solid #e2e8f0;margin-bottom:16px;font-size:13px;">
              <thead>
                <tr style="background-color:#f8fafc;color:#475569;">
                  <th align="left" style="padding:8px 12px;border-bottom:1px solid #e2e8f0;">Exercise</th>
                  <th align="center" style="padding:8px 12px;border-bottom:1px solid #e2e8f0;">Sets</th>
                  <th align="center" style="padding:8px 12px;border-bottom:1px solid #e2e8f0;">Reps</th>
                </tr>
              </thead>
              <tbody>${rows}</tbody>
            </table>
          `);
                }
            }
        }
        else {
            const hasMacros = parsedContent.calories || parsedContent.water || parsedContent.protein;
            if (hasMacros) {
                sections.push(`
          <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:16px;">
            <tr>
              ${parsedContent.calories ? `<td style="padding:10px;background:#fff7ed;border:1px solid #fed7aa;border-radius:6px;text-align:center;"><div style="font-size:11px;color:#c2410c;">DAILY CALORIES</div><div style="font-size:16px;font-weight:700;color:#9a3412;">${this.escapeHtml(String(parsedContent.calories))}</div></td>` : ''}
              ${parsedContent.water ? `<td style="padding:10px;background:#eff6ff;border:1px solid #bfdbfe;border-radius:6px;text-align:center;"><div style="font-size:11px;color:#1d4ed8;">WATER INTAKE</div><div style="font-size:16px;font-weight:700;color:#1e40af;">${this.escapeHtml(String(parsedContent.water))}</div></td>` : ''}
              ${parsedContent.protein ? `<td style="padding:10px;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:6px;text-align:center;"><div style="font-size:11px;color:#15803d;">PROTEIN TARGET</div><div style="font-size:16px;font-weight:700;color:#166534;">${this.escapeHtml(String(parsedContent.protein))}</div></td>` : ''}
            </tr>
          </table>
        `);
            }
            if (Array.isArray(parsedContent.meals) && parsedContent.meals.length > 0) {
                const rows = parsedContent.meals
                    .filter((m) => m?.name || m?.items)
                    .map((m) => `
            <tr>
              <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#64748b;font-size:12px;">${this.escapeHtml(m.time || '-')}</td>
              <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;font-weight:600;">${this.escapeHtml(m.name || '-')}</td>
              <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;">${this.escapeHtml(m.items || '-')}</td>
            </tr>`)
                    .join('');
                if (rows) {
                    sections.push(`
            <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;border:1px solid #e2e8f0;margin-bottom:16px;font-size:13px;">
              <thead>
                <tr style="background-color:#f8fafc;color:#475569;">
                  <th align="left" style="padding:8px 12px;border-bottom:1px solid #e2e8f0;">Time</th>
                  <th align="left" style="padding:8px 12px;border-bottom:1px solid #e2e8f0;">Meal</th>
                  <th align="left" style="padding:8px 12px;border-bottom:1px solid #e2e8f0;">Items</th>
                </tr>
              </thead>
              <tbody>${rows}</tbody>
            </table>
          `);
                }
            }
        }
        if (parsedContent.fullText) {
            sections.push(`
        <div style="margin:14px 0;padding:14px 16px;background-color:#f8fafc;border-left:4px solid #dc2626;border-radius:6px;">
          <div style="font-size:12px;font-weight:700;text-transform:uppercase;color:#dc2626;margin-bottom:6px;">Detailed Plan Notes</div>
          <div style="font-size:13.5px;color:#1e293b;white-space:pre-wrap;line-height:1.6;">${this.escapeHtml(parsedContent.fullText)}</div>
        </div>
      `);
        }
        const attachments = [];
        const logo = this.resolveLogoAttachment();
        if (logo)
            attachments.push(logo);
        const dataUrl = parsedContent.attachmentDataUrl;
        if (typeof dataUrl === 'string' && dataUrl.startsWith('data:')) {
            const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
            if (match) {
                const mime = match[1];
                const buffer = Buffer.from(match[2], 'base64');
                const ext = mime.split('/')[1]?.split('+')[0] || 'bin';
                const filename = parsedContent.attachmentName || `fitness-plan.${ext}`;
                const isImage = mime.startsWith('image/');
                attachments.push({
                    filename,
                    content: buffer,
                    contentType: mime,
                    ...(isImage ? { cid: 'fitness-plan-media' } : {}),
                });
                if (isImage) {
                    sections.push(`
            <div style="margin:16px 0;text-align:center;">
              <img src="cid:fitness-plan-media" alt="${escapedTitle}" style="max-width:100%;height:auto;border-radius:8px;border:1px solid #e2e8f0;" />
            </div>
          `);
                }
                else {
                    sections.push(`
            <p style="margin:14px 0 0 0;font-size:13px;color:#475569;">
              📎 Attached Booklet / Document: <strong>${this.escapeHtml(filename)}</strong>
            </p>
          `);
                }
            }
        }
        const bodyHtml = `
      <p style="margin:0 0 12px 0;font-size:15px;">Hello <strong>${escapedMember}</strong>,</p>
      <p style="margin:0 0 16px 0;font-size:14px;color:#475569;">
        Here is your personalized <strong>${planLabel}</strong> prepared by <strong>${escapedTrainer}</strong>: <strong>${escapedTitle}</strong>.
      </p>
      ${sections.join('\n') || '<p style="font-size:14px;color:#64748b;">Please refer to the attached file for your plan details.</p>'}
    `;
        const plainText = [
            `Hello ${params.memberName || 'Member'},`,
            '',
            `${planLabel}: ${params.title}`,
            `Prepared by: ${params.trainerName || 'Atlas Fitness Coach'}`,
            parsedContent.fullText ? `\n${parsedContent.fullText}` : '',
            parsedContent.attachmentName ? `\nAttached File: ${parsedContent.attachmentName}` : '',
            '',
            `Stay strong,\n${config.companyName}`,
        ]
            .filter(Boolean)
            .join('\n');
        await config.transporter.sendMail({
            from: `"${config.companyName}" <${config.from}>`,
            to: params.toEmail,
            subject: `${planLabel}: ${params.title} - ${config.companyName}`,
            text: plainText,
            html: this.wrapHtmlLayout(planLabel, escapedTitle, bodyHtml, config, Boolean(logo)),
            attachments,
        });
        return { sent: true, toEmail: params.toEmail };
    }
};
exports.EmailService = EmailService;
exports.EmailService = EmailService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], EmailService);
//# sourceMappingURL=email.service.js.map