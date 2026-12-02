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
            category: string;
            fileName: string;
            fileUrl: string;
            fileSize: number;
            mimeType: string;
            title: string;
            uploadedBy: string | null;
        }[];
        employeeDocs: ({
            employee: {
                id: string;
                email: string;
                userId: string | null;
                employeeId: string;
                firstName: string;
                lastName: string;
                mobile: string | null;
                status: string;
            };
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            name: string;
            version: number;
            employeeId: string;
            category: string;
            fileName: string;
            fileUrl: string;
            fileSize: number;
            mimeType: string;
        })[];
        memberDocs: ({
            member: {
                id: string;
                email: string | null;
                firstName: string;
                lastName: string;
                mobile: string;
                status: string;
                memberId: string;
                altMobile: string | null;
            };
        } & {
            id: string;
            createdAt: Date;
            type: string;
            category: string;
            fileUrl: string;
            fileSize: number | null;
            mimeType: string | null;
            memberId: string;
            title: string;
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
        updatedAt: Date;
        name: string;
        version: number;
        employeeId: string;
        category: string;
        fileName: string;
        fileUrl: string;
        fileSize: number;
        mimeType: string;
    } | {
        id: string;
        createdAt: Date;
        type: string;
        category: string;
        fileUrl: string;
        fileSize: number | null;
        mimeType: string | null;
        memberId: string;
        title: string;
        uploadedById: string | null;
    } | {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        description: string | null;
        category: string;
        fileName: string;
        fileUrl: string;
        fileSize: number;
        mimeType: string;
        title: string;
        uploadedBy: string | null;
    }>;
    deleteDocument(id: string, type: 'COMPANY' | 'EMPLOYEE' | 'MEMBER'): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        version: number;
        employeeId: string;
        category: string;
        fileName: string;
        fileUrl: string;
        fileSize: number;
        mimeType: string;
    } | {
        id: string;
        createdAt: Date;
        type: string;
        category: string;
        fileUrl: string;
        fileSize: number | null;
        mimeType: string | null;
        memberId: string;
        title: string;
        uploadedById: string | null;
    } | {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        description: string | null;
        category: string;
        fileName: string;
        fileUrl: string;
        fileSize: number;
        mimeType: string;
        title: string;
        uploadedBy: string | null;
    }>;
}
