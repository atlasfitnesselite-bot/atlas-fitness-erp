import { ProfileService } from './profile.service';
import { UpdateProfileDto, ChangePasswordDto, UpdatePreferencesDto } from './dto/update-profile.dto';
export declare class ProfileController {
    private readonly profileService;
    constructor(profileService: ProfileService);
    getProfile(req: {
        user: {
            id: string;
            email: string;
            roles: string[];
        };
    }): Promise<{
        themeSettings: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            userId: string;
            mode: string;
            primaryColor: string;
            secondaryColor: string;
        } | null;
        userPreferences: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            userId: string;
            language: string;
            emailAlerts: boolean;
            pushAlerts: boolean;
        } | null;
        employee: {
            department: {
                id: string;
                name: string;
                createdAt: Date;
                updatedAt: Date;
                description: string | null;
                status: string;
                managerId: string | null;
                code: string;
            } | null;
            designation: {
                id: string;
                name: string;
                createdAt: Date;
                updatedAt: Date;
                description: string | null;
                status: string;
                level: string | null;
            } | null;
            profilePicture: string | null;
        } | null;
        id: string;
        email: string;
        name: string;
        isActive: boolean;
        createdAt: Date;
        userRoles: ({
            role: {
                name: string;
            };
        } & {
            id: string;
            createdAt: Date;
            userId: string;
            roleId: string;
        })[];
    }>;
    updateProfile(req: {
        user: {
            id: string;
            email: string;
            roles: string[];
        };
    }, dto: UpdateProfileDto): Promise<{
        id: string;
        email: string;
        name: string;
    }>;
    changePassword(req: {
        user: {
            id: string;
            email: string;
            roles: string[];
        };
    }, dto: ChangePasswordDto): Promise<{
        message: string;
    }>;
    updatePreferences(req: {
        user: {
            id: string;
            email: string;
            roles: string[];
        };
    }, dto: UpdatePreferencesDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        language: string;
        emailAlerts: boolean;
        pushAlerts: boolean;
    }>;
}
