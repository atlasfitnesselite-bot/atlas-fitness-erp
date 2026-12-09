import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  BadRequestException,
  OnModuleInit,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { EmailService } from '../billing/email.service';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';

const DEFAULT_OWNER_EMAIL = 'atlasfitnesselite@gmail.com';
const DEFAULT_OWNER_PASSWORD = process.env.DEFAULT_OWNER_PASSWORD || 'Akhil@7890';
const LEGACY_OWNER_EMAIL = 'owner@atlasfitness.com';
const OTP_EXPIRY_MS = 10 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

interface LoginUser {
  id: string;
  email: string;
  name?: string;
  employee?: { profilePicture?: string | null } | null;
  userRoles?: { role: { name: string } }[];
}

interface RegisterDto {
  email: string;
  password?: string;
  name?: string;
  role?: string;
}

@Injectable()
export class AuthService implements OnModuleInit {
  private readonly otpAttempts = new Map<string, number>();

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private emailService: EmailService,
  ) {}

  async onModuleInit() {
    await this.ensureOwnerAccount();
  }

  private hashOtp(otp: string): string {
    return `otp:${crypto.createHash('sha256').update(otp.trim()).digest('hex')}`;
  }

  async ensureOwnerAccount() {
    try {
      if (!this.prisma?.user || !this.prisma?.role) return;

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
        const hasOwnerRole = existingTarget.userRoles?.some(
          (ur: any) => ur.role?.name === 'OWNER' || ur.roleId === ownerRole.id,
        );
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
    } catch (err) {
      console.error('Owner account initialization check failed:', err);
    }
  }

  async validateUser(email: string, pass: string): Promise<any> {
    const cleanEmail = (email || '').trim();
    if (!cleanEmail) return null;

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
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { password, ...result } = user;
      return result;
    }
    return null;
  }

  async authenticateForLogin(
    email: string,
    pass: string,
  ): Promise<{ user: any | null; failedUserId?: string }> {
    const cleanEmail = (email || '').trim();
    if (!cleanEmail) return { user: null };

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
    if (!user) return { user: null };
    if (user.isActive && (await bcrypt.compare(pass, user.password))) {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { password, ...result } = user;
      return { user: result };
    }
    return { user: null, failedUserId: user.id };
  }

  async findUserByEmail(email: string) {
    const cleanEmail = (email || '').trim();
    if (!cleanEmail) return null;
    return this.prisma.user.findFirst({
      where: { email: { equals: cleanEmail, mode: 'insensitive' } },
    });
  }

  private async findUserWithRelations(email: string) {
    const cleanEmail = (email || '').trim();
    if (!cleanEmail) return null;
    return this.prisma.user.findFirst({
      where: { email: { equals: cleanEmail, mode: 'insensitive' } },
      include: {
        employee: true,
        userRoles: { include: { role: true } },
      },
    });
  }

  login(user: LoginUser) {
    // Extract role names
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

  async recordLogin(userId: string, ipAddress: string, userAgent: string, status: string) {
    if (!userId) return;
    try {
      await this.prisma.loginHistory.create({
        data: {
          userId,
          ipAddress: ipAddress || 'Unknown',
          userAgent: userAgent || 'Unknown',
          status,
        }
      });
    } catch (e) {
      console.error('Failed to record login history', e);
    }
  }

  async register(data: RegisterDto) {
    const existing = await this.prisma.user.findUnique({
      where: { email: data.email },
    });
    if (existing) {
      throw new ConflictException('Email already exists');
    }

    const hashedPassword = await bcrypt.hash(data.password || '', 10);
    const roleName = data.role || 'MEMBER';

    const roleRecord = await this.prisma.role.findUnique({
      where: { name: roleName },
    });
    if (!roleRecord) {
      throw new ConflictException(`Invalid role: ${roleName}`);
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

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password, ...result } = user;
    return result;
  }

  async launchKiosk(deviceCode: string) {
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

    // Generate a dedicated Kiosk token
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

  async logout(userId: string) {
    if (userId) {
      await this.prisma.session.deleteMany({
        where: { userId },
      });
    }
    return { success: true };
  }

  async refreshToken(token: string) {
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
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    const roles = session.user.userRoles.map((ur) => ur.role.name);
    const payload = { email: session.user.email, sub: session.user.id, roles };
    const access_token = this.jwtService.sign(payload);

    return { success: true, access_token };
  }

  async forgotPassword(email: string) {
    const cleanEmail = (email || '').trim();
    const user = await this.findUserByEmail(cleanEmail);
    if (!user || !user.isActive) {
      throw new BadRequestException('No active account found with that email address');
    }

    const otp = crypto.randomInt(100000, 1000000).toString();
    const resetToken = this.hashOtp(otp);
    const resetTokenExpiry = new Date(Date.now() + OTP_EXPIRY_MS);

    await this.prisma.user.update({
      where: { id: user.id },
      data: { resetToken, resetTokenExpiry },
    });
    this.otpAttempts.delete(user.id);

    const emailResult = await this.emailService.sendPasswordResetOtpEmail(
      user.email,
      user.name,
      otp,
    );
    if (!emailResult?.sent) {
      throw new BadRequestException(
        emailResult?.reason ||
          'Unable to send OTP email. Please verify SMTP settings.',
      );
    }

    return {
      success: true,
      message: 'A 6-digit OTP has been sent to your email address.',
    };
  }

  private async assertValidOtp(email: string, otp: string) {
    const cleanOtp = (otp || '').trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
      throw new BadRequestException('Please enter a valid 6-digit OTP');
    }

    const user = await this.findUserByEmail(email);
    if (
      !user ||
      !user.isActive ||
      !user.resetToken ||
      !user.resetToken.startsWith('otp:') ||
      !user.resetTokenExpiry ||
      user.resetTokenExpiry < new Date()
    ) {
      throw new UnauthorizedException(
        'OTP is invalid or has expired. Please request a new OTP.',
      );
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
        throw new UnauthorizedException(
          'Too many incorrect OTP attempts. Please request a new OTP.',
        );
      }
      this.otpAttempts.set(user.id, nextAttempts);
      throw new UnauthorizedException('Incorrect OTP. Please try again.');
    }

    return user;
  }

  async verifyResetOtp(email: string, otp: string) {
    await this.assertValidOtp(email, otp);
    return { success: true, message: 'OTP verified successfully' };
  }

  async resetPassword(data: any) {
    const newPassword = data?.newPassword || data?.password;
    if (!newPassword || String(newPassword).length < 6) {
      throw new BadRequestException(
        'New password must be at least 6 characters long',
      );
    }

    let user: any = null;
    if (data?.email && data?.otp) {
      user = await this.assertValidOtp(data.email, data.otp);
    } else if (data?.token) {
      user = await this.prisma.user.findFirst({
        where: {
          resetToken: data.token,
          resetTokenExpiry: { gt: new Date() },
        },
      });
      if (!user) {
        throw new UnauthorizedException('Invalid or expired reset token');
      }
    } else {
      throw new BadRequestException('Email and OTP are required');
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
}
