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
exports.AuthService = void 0;
const common_1 = require("@nestjs/common");
const jwt_1 = require("@nestjs/jwt");
const prisma_service_1 = require("../prisma/prisma.service");
const email_service_1 = require("../billing/email.service");
const bcrypt = __importStar(require("bcrypt"));
const crypto = __importStar(require("crypto"));
const DEFAULT_OWNER_EMAIL = 'atlasfitnesselite@gmail.com';
const DEFAULT_OWNER_PASSWORD = process.env.DEFAULT_OWNER_PASSWORD || 'Akhil@7890';
const LEGACY_OWNER_EMAIL = 'owner@atlasfitness.com';
const OTP_EXPIRY_MS = 10 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;
let AuthService = class AuthService {
    prisma;
    jwtService;
    emailService;
    otpAttempts = new Map();
    constructor(prisma, jwtService, emailService) {
        this.prisma = prisma;
        this.jwtService = jwtService;
        this.emailService = emailService;
    }
    async onModuleInit() {
        await this.ensureOwnerAccount();
    }
    hashOtp(otp) {
        return `otp:${crypto.createHash('sha256').update(otp.trim()).digest('hex')}`;
    }
    async ensureOwnerAccount() {
        try {
            if (!this.prisma?.user || !this.prisma?.role)
                return;
            let ownerRole = await this.prisma.role.findUnique({
                where: { name: 'OWNER' },
            });
            if (!ownerRole) {
                ownerRole = await this.prisma.role.create({
                    data: { name: 'OWNER', description: 'Default role for OWNER' },
                });
            }
            const existingTarget = await this.findUserWithRelations(DEFAULT_OWNER_EMAIL);
            if (existingTarget) {
                if (!existingTarget.isActive) {
                    await this.prisma.user.update({
                        where: { id: existingTarget.id },
                        data: { isActive: true },
                    });
                }
                const hasOwnerRole = existingTarget.userRoles?.some((ur) => ur.role?.name === 'OWNER' || ur.roleId === ownerRole.id);
                if (!hasOwnerRole) {
                    await this.prisma.userRole.upsert({
                        where: {
                            userId_roleId: { userId: existingTarget.id, roleId: ownerRole.id },
                        },
                        update: {},
                        create: { userId: existingTarget.id, roleId: ownerRole.id },
                    });
                }
                return;
            }
            const hashedPassword = await bcrypt.hash(DEFAULT_OWNER_PASSWORD, 10);
            const legacyOwner = await this.findUserWithRelations(LEGACY_OWNER_EMAIL);
            if (legacyOwner) {
                await this.prisma.user.update({
                    where: { id: legacyOwner.id },
                    data: {
                        email: DEFAULT_OWNER_EMAIL,
                        password: hashedPassword,
                        isActive: true,
                    },
                });
                await this.prisma.userRole.upsert({
                    where: {
                        userId_roleId: { userId: legacyOwner.id, roleId: ownerRole.id },
                    },
                    update: {},
                    create: { userId: legacyOwner.id, roleId: ownerRole.id },
                });
                if (legacyOwner.employee) {
                    const emailTakenByEmp = await this.prisma.employee.findUnique({
                        where: { email: DEFAULT_OWNER_EMAIL },
                    });
                    if (!emailTakenByEmp || emailTakenByEmp.id === legacyOwner.employee.id) {
                        await this.prisma.employee.update({
                            where: { id: legacyOwner.employee.id },
                            data: { email: DEFAULT_OWNER_EMAIL },
                        });
                    }
                }
                return;
            }
            const createdUser = await this.prisma.user.create({
                data: {
                    name: 'Owner User',
                    email: DEFAULT_OWNER_EMAIL,
                    password: hashedPassword,
                    isActive: true,
                    userRoles: {
                        create: { roleId: ownerRole.id },
                    },
                },
            });
            const empConflict = await this.prisma.employee.findFirst({
                where: {
                    OR: [{ email: DEFAULT_OWNER_EMAIL }, { employeeId: 'EMP-001' }],
                },
            });
            if (!empConflict) {
                await this.prisma.employee.create({
                    data: {
                        employeeId: 'EMP-001',
                        firstName: 'Owner',
                        lastName: 'User',
                        email: DEFAULT_OWNER_EMAIL,
                        hashedPin: await bcrypt.hash('0000', 10),
                        joiningDate: new Date(),
                        userId: createdUser.id,
                        status: 'ACTIVE',
                    },
                });
            }
        }
        catch (err) {
            console.error('Owner account initialization check failed:', err);
        }
    }
    async validateUser(email, pass) {
        const cleanEmail = (email || '').trim();
        if (!cleanEmail)
            return null;
        const user = await this.prisma.user.findFirst({
            where: { email: { equals: cleanEmail, mode: 'insensitive' } },
            include: {
                employee: { select: { profilePicture: true } },
                userRoles: {
                    include: {
                        role: true,
                    },
                },
            },
        });
        if (user && user.isActive && (await bcrypt.compare(pass, user.password))) {
            const { password, ...result } = user;
            return result;
        }
        return null;
    }
    async authenticateForLogin(email, pass) {
        const cleanEmail = (email || '').trim();
        if (!cleanEmail)
            return { user: null };
        const user = await this.prisma.user.findFirst({
            where: { email: { equals: cleanEmail, mode: 'insensitive' } },
            select: {
                id: true,
                email: true,
                password: true,
                name: true,
                isActive: true,
                employee: { select: { profilePicture: true } },
                userRoles: {
                    select: {
                        role: { select: { name: true } },
                    },
                },
            },
        });
        if (!user)
            return { user: null };
        if (user.isActive && (await bcrypt.compare(pass, user.password))) {
            const { password, ...result } = user;
            return { user: result };
        }
        return { user: null, failedUserId: user.id };
    }
    async findUserByEmail(email) {
        const cleanEmail = (email || '').trim();
        if (!cleanEmail)
            return null;
        return this.prisma.user.findFirst({
            where: { email: { equals: cleanEmail, mode: 'insensitive' } },
        });
    }
    async findUserWithRelations(email) {
        const cleanEmail = (email || '').trim();
        if (!cleanEmail)
            return null;
        return this.prisma.user.findFirst({
            where: { email: { equals: cleanEmail, mode: 'insensitive' } },
            include: {
                employee: true,
                userRoles: { include: { role: true } },
            },
        });
    }
    login(user) {
        const roles = user.userRoles
            ? user.userRoles.map((ur) => ur.role.name)
            : [];
        const payload = { email: user.email, sub: user.id, roles };
        return {
            access_token: this.jwtService.sign(payload),
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                avatar: user.employee?.profilePicture || null,
                roles,
            },
        };
    }
    async recordLogin(userId, ipAddress, userAgent, status) {
        if (!userId)
            return;
        try {
            await this.prisma.loginHistory.create({
                data: {
                    userId,
                    ipAddress: ipAddress || 'Unknown',
                    userAgent: userAgent || 'Unknown',
                    status,
                }
            });
        }
        catch (e) {
            console.error('Failed to record login history', e);
        }
    }
    async register(data) {
        const existing = await this.prisma.user.findUnique({
            where: { email: data.email },
        });
        if (existing) {
            throw new common_1.ConflictException('Email already exists');
        }
        const hashedPassword = await bcrypt.hash(data.password || '', 10);
        const roleName = data.role || 'MEMBER';
        const roleRecord = await this.prisma.role.findUnique({
            where: { name: roleName },
        });
        if (!roleRecord) {
            throw new common_1.ConflictException(`Invalid role: ${roleName}`);
        }
        const user = await this.prisma.user.create({
            data: {
                email: data.email,
                password: hashedPassword,
                name: data.name || '',
                userRoles: {
                    create: {
                        roleId: roleRecord.id,
                    },
                },
            },
        });
        const { password, ...result } = user;
        return result;
    }
    async launchKiosk(deviceCode) {
        let device = await this.prisma.attendanceDevice.findUnique({
            where: { code: deviceCode },
        });
        if (!device) {
            device = await this.prisma.attendanceDevice.create({
                data: {
                    code: deviceCode,
                    name: `Kiosk ${deviceCode}`,
                },
            });
        }
        const payload = { sub: device.id, deviceCode, type: 'KIOSK' };
        const access_token = this.jwtService.sign(payload, { expiresIn: '12h' });
        const expiresAt = new Date();
        expiresAt.setHours(expiresAt.getHours() + 12);
        await this.prisma.kioskSession.create({
            data: {
                deviceId: device.id,
                token: access_token,
                expiresAt,
            },
        });
        return { access_token, device };
    }
    async logout(userId) {
        if (userId) {
            await this.prisma.session.deleteMany({
                where: { userId },
            });
        }
        return { success: true };
    }
    async refreshToken(token) {
        const session = await this.prisma.session.findUnique({
            where: { refreshToken: token },
            include: {
                user: {
                    include: {
                        userRoles: {
                            include: { role: true },
                        },
                    },
                },
            },
        });
        if (!session || session.expiresAt < new Date()) {
            throw new common_1.UnauthorizedException('Invalid or expired refresh token');
        }
        const roles = session.user.userRoles.map((ur) => ur.role.name);
        const payload = { email: session.user.email, sub: session.user.id, roles };
        const access_token = this.jwtService.sign(payload);
        return { success: true, access_token };
    }
    async forgotPassword(email) {
        const cleanEmail = (email || '').trim();
        const user = await this.findUserByEmail(cleanEmail);
        if (!user || !user.isActive) {
            throw new common_1.BadRequestException('No active account found with that email address');
        }
        const otp = crypto.randomInt(100000, 1000000).toString();
        const resetToken = this.hashOtp(otp);
        const resetTokenExpiry = new Date(Date.now() + OTP_EXPIRY_MS);
        await this.prisma.user.update({
            where: { id: user.id },
            data: { resetToken, resetTokenExpiry },
        });
        this.otpAttempts.delete(user.id);
        const emailResult = await this.emailService.sendPasswordResetOtpEmail(user.email, user.name, otp);
        if (!emailResult?.sent) {
            throw new common_1.BadRequestException(emailResult?.reason ||
                'Unable to send OTP email. Please verify SMTP settings.');
        }
        return {
            success: true,
            message: 'A 6-digit OTP has been sent to your email address.',
        };
    }
    async assertValidOtp(email, otp) {
        const cleanOtp = (otp || '').trim();
        if (!/^\d{6}$/.test(cleanOtp)) {
            throw new common_1.BadRequestException('Please enter a valid 6-digit OTP');
        }
        const user = await this.findUserByEmail(email);
        if (!user ||
            !user.isActive ||
            !user.resetToken ||
            !user.resetToken.startsWith('otp:') ||
            !user.resetTokenExpiry ||
            user.resetTokenExpiry < new Date()) {
            throw new common_1.UnauthorizedException('OTP is invalid or has expired. Please request a new OTP.');
        }
        const expectedHash = this.hashOtp(cleanOtp);
        if (user.resetToken !== expectedHash) {
            const nextAttempts = (this.otpAttempts.get(user.id) || 0) + 1;
            if (nextAttempts >= MAX_OTP_ATTEMPTS) {
                this.otpAttempts.delete(user.id);
                await this.prisma.user.update({
                    where: { id: user.id },
                    data: { resetToken: null, resetTokenExpiry: null },
                });
                throw new common_1.UnauthorizedException('Too many incorrect OTP attempts. Please request a new OTP.');
            }
            this.otpAttempts.set(user.id, nextAttempts);
            throw new common_1.UnauthorizedException('Incorrect OTP. Please try again.');
        }
        return user;
    }
    async verifyResetOtp(email, otp) {
        await this.assertValidOtp(email, otp);
        return { success: true, message: 'OTP verified successfully' };
    }
    async resetPassword(data) {
        const newPassword = data?.newPassword || data?.password;
        if (!newPassword || String(newPassword).length < 6) {
            throw new common_1.BadRequestException('New password must be at least 6 characters long');
        }
        let user = null;
        if (data?.email && data?.otp) {
            user = await this.assertValidOtp(data.email, data.otp);
        }
        else if (data?.token) {
            user = await this.prisma.user.findFirst({
                where: {
                    resetToken: data.token,
                    resetTokenExpiry: { gt: new Date() },
                },
            });
            if (!user) {
                throw new common_1.UnauthorizedException('Invalid or expired reset token');
            }
        }
        else {
            throw new common_1.BadRequestException('Email and OTP are required');
        }
        const hashedPassword = await bcrypt.hash(String(newPassword), 10);
        await this.prisma.user.update({
            where: { id: user.id },
            data: {
                password: hashedPassword,
                resetToken: null,
                resetTokenExpiry: null,
            },
        });
        this.otpAttempts.delete(user.id);
        return { success: true, message: 'Password reset successful' };
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        jwt_1.JwtService,
        email_service_1.EmailService])
], AuthService);
//# sourceMappingURL=auth.service.js.map