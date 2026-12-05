import { PrismaService } from '../prisma/prisma.service';
export declare class DocumentsService {
    private prisma;
    constructor(prisma: PrismaService);
    getAllDocuments(userId: string, role: string): Promise<{
        companyDocs: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            description: string | null;
            title: string;
            category: string;
            fileUrl: string;
            fileSize: number;
            mimeType: string;
            fileName: string;
            uploadedBy: string | null;
        }[];
        employeeDocs: ({
            employee: {
                id: string;
                email: string;
                userId: string | null;
                firstName: string;
                lastName: string;
                mobile: string | null;
                status: string;
                employeeId: string;
            };
        } & {
            id: string;
            name: string;
            createdAt: Date;
            updatedAt: Date;
            category: string;
            employeeId: string;
            version: number;
            fileUrl: string;
            fileSize: number;
            mimeType: string;
            fileName: string;
        })[];
        memberDocs: ({
            member: {
                id: string;
                email: string | null;
                memberId: string;
                firstName: string;
                lastName: string;
                mobile: string;
                status: string;
                altMobile: string | null;
            };
        } & {
            id: string;
            createdAt: Date;
            memberId: string;
            title: string;
            category: string;
            type: string;
            fileUrl: string;
            fileSize: number | null;
            mimeType: string | null;
            uploadedById: string | null;
        })[];
    }>;
    uploadDocument(file: Express.Multer.File, userId: string, data: {
        type: 'COMPANY' | 'EMPLOYEE' | 'MEMBER';
        ownerId?: string;
        title: string;
        category: string;
        description?: string;
    }): Promise<{
        id: string;
        createdAt: Date;
        memberId: string;
        title: string;
        category: string;
        type: string;
        fileUrl: string;
        fileSize: number | null;
        mimeType: string | null;
        uploadedById: string | null;
    } | {
        id: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        category: string;
        employeeId: string;
        version: number;
        fileUrl: string;
        fileSize: number;
        mimeType: string;
        fileName: string;
    } | {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        description: string | null;
        title: string;
        category: string;
        fileUrl: string;
        fileSize: number;
        mimeType: string;
        fileName: string;
        uploadedBy: string | null;
    }>;
    deleteDocument(id: string, type: 'COMPANY' | 'EMPLOYEE' | 'MEMBER'): Promise<{
        id: string;
        createdAt: Date;
        memberId: string;
        title: string;
        category: string;
        type: string;
        fileUrl: string;
        fileSize: number | null;
        mimeType: string | null;
        uploadedById: string | null;
    } | {
        id: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        category: string;
        employeeId: string;
        version: number;
        fileUrl: string;
        fileSize: number;
        mimeType: string;
        fileName: string;
    } | {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        description: string | null;
        title: string;
        category: string;
        fileUrl: string;
        fileSize: number;
        mimeType: string;
        fileName: string;
        uploadedBy: string | null;
    }>;
}
