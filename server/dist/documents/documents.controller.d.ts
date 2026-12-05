import { DocumentsService } from './documents.service';
export declare class DocumentsController {
    private readonly documentsService;
    constructor(documentsService: DocumentsService);
    getAllDocuments(req: any): Promise<{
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
    uploadDocument(file: Express.Multer.File, body: any, req: any): Promise<{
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
    deleteDocument(type: 'COMPANY' | 'EMPLOYEE' | 'MEMBER', id: string): Promise<{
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
