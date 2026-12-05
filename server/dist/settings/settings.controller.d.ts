import { SettingsService } from './settings.service';
import { UpdateCompanySettingsDto, UpdateThemeSettingsDto, UpdateRolePermissionsDto } from './dto/settings.dto';
export declare class SettingsController {
    private readonly settingsService;
    constructor(settingsService: SettingsService);
    getCompanySettings(): Promise<{
        companyName: string;
        timezone: string;
        dateFormat: string;
        companyLogo: null;
        companyContact: string;
        address: string;
        gstNumber: string;
        email: string;
        hsnCode: string;
    } | {
        companyName: string;
        address: string;
        companyContact: string;
        email: string;
        gstNumber: string;
        hsnCode: string;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        companyLogo: string | null;
        emailNotifications: boolean;
        razorpayKeyId: string | null;
        razorpayKeySecret: string | null;
        smtpHost: string | null;
        smtpPort: number | null;
        smtpUser: string | null;
        smtpPass: string | null;
        timezone: string;
        dateFormat: string;
    }>;
    updateCompanySettings(req: {
        user: {
            id: string;
            email: string;
            roles: string[];
        };
    }, dto: UpdateCompanySettingsDto): Promise<{
        id: string;
        email: string | null;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        gstNumber: string | null;
        companyName: string;
        companyLogo: string | null;
        companyContact: string | null;
        address: string | null;
        emailNotifications: boolean;
        razorpayKeyId: string | null;
        razorpayKeySecret: string | null;
        smtpHost: string | null;
        smtpPort: number | null;
        smtpUser: string | null;
        smtpPass: string | null;
        timezone: string;
        dateFormat: string;
    }>;
    getThemeSettings(req: {
        user: {
            id: string;
            email: string;
            roles: string[];
        };
    }): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        mode: string;
        primaryColor: string;
        secondaryColor: string;
    }>;
    updateThemeSettings(req: {
        user: {
            id: string;
            email: string;
            roles: string[];
        };
    }, dto: UpdateThemeSettingsDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        mode: string;
        primaryColor: string;
        secondaryColor: string;
    }>;
    getAllRoles(): Promise<({
        permissions: ({
            permission: {
                id: string;
                createdAt: Date;
                description: string | null;
                action: string;
                resource: string;
            };
        } & {
            id: string;
            createdAt: Date;
            roleId: string;
            permissionId: string;
        })[];
    } & {
        id: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        description: string | null;
    })[]>;
    updateRolePermissions(id: string, dto: UpdateRolePermissionsDto): Promise<({
        permissions: ({
            permission: {
                id: string;
                createdAt: Date;
                description: string | null;
                action: string;
                resource: string;
            };
        } & {
            id: string;
            createdAt: Date;
            roleId: string;
            permissionId: string;
        })[];
    } & {
        id: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        description: string | null;
    }) | null>;
}
