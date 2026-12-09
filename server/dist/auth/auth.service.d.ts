import { OnModuleInit } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { EmailService } from '../billing/email.service';
interface LoginUser {
    id: string;
    email: string;
    name?: string;
    employee?: {
        profilePicture?: string | null;
    } | null;
    userRoles?: {
        role: {
            name: string;
        };
    }[];
}
interface RegisterDto {
    email: string;
    password?: string;
    name?: string;
    role?: string;
}
export declare class AuthService implements OnModuleInit {
    private prisma;
    private jwtService;
    private emailService;
    private readonly otpAttempts;
    constructor(prisma: PrismaService, jwtService: JwtService, emailService: EmailService);
    onModuleInit(): Promise<void>;
    private hashOtp;
    ensureOwnerAccount(): Promise<void>;
    validateUser(email: string, pass: string): Promise<any>;
    authenticateForLogin(email: string, pass: string): Promise<{
        user: any | null;
        failedUserId?: string;
    }>;
    findUserByEmail(email: string): Promise<{
        id: string;
        email: string;
        password: string;
        name: string;
        isActive: boolean;
        resetToken: string | null;
        resetTokenExpiry: Date | null;
        createdAt: Date;
        updatedAt: Date;
    } | null>;
    private findUserWithRelations;
    login(user: LoginUser): {
        access_token: string;
        user: {
            id: string;
            email: string;
            name: string | undefined;
            avatar: string | null;
            roles: string[];
        };
    };
    recordLogin(userId: string, ipAddress: string, userAgent: string, status: string): Promise<void>;
    register(data: RegisterDto): Promise<{
        id: string;
        email: string;
        name: string;
        isActive: boolean;
        resetToken: string | null;
        resetTokenExpiry: Date | null;
        createdAt: Date;
        updatedAt: Date;
    }>;
    launchKiosk(deviceCode: string): Promise<{
        access_token: string;
        device: {
            id: string;
            name: string;
            createdAt: Date;
            branch: string | null;
            status: string;
            code: string;
            lastActive: Date | null;
            managerExitPin: string | null;
        };
    }>;
    logout(userId: string): Promise<{
        success: boolean;
    }>;
    refreshToken(token: string): Promise<{
        success: boolean;
        access_token: string;
    }>;
    forgotPassword(email: string): Promise<{
        success: boolean;
        message: string;
    }>;
    private assertValidOtp;
    verifyResetOtp(email: string, otp: string): Promise<{
        success: boolean;
        message: string;
    }>;
    resetPassword(data: any): Promise<{
        success: boolean;
        message: string;
    }>;
}
export {};
