import { ClassesService } from './classes.service';
export declare class ClassesController {
    private readonly classesService;
    constructor(classesService: ClassesService);
    create(createClassDto: any): import("@prisma/client").Prisma.Prisma__GroupClassClient<{
        id: string;
        name: string;
        status: string;
        date: Date;
        startTime: string;
        endTime: string;
        instructorId: string;
        capacity: number;
    }, never, import("@prisma/client/runtime/library").DefaultArgs, import("@prisma/client").Prisma.PrismaClientOptions>;
    findToday(): Promise<({
        _count: {
            bookings: number;
        };
        instructor: {
            id: string;
            email: string;
            createdAt: Date;
            updatedAt: Date;
            userId: string | null;
            firstName: string;
            lastName: string;
            mobile: string | null;
            status: string;
            profilePicture: string | null;
            gender: string | null;
            dateOfBirth: Date | null;
            bloodGroup: string | null;
            nationality: string | null;
            joiningDate: Date;
            maritalStatus: string | null;
            employeeId: string;
            departmentId: string | null;
            designationId: string | null;
            employmentTypeId: string | null;
            probationEnd: Date | null;
            confirmationDate: Date | null;
            managerId: string | null;
            workLocation: string | null;
            hashedPin: string | null;
        };
    } & {
        id: string;
        name: string;
        status: string;
        date: Date;
        startTime: string;
        endTime: string;
        instructorId: string;
        capacity: number;
    })[]>;
    bookClass(body: {
        classId: string;
        memberId: string;
    }): Promise<{
        id: string;
        createdAt: Date;
        memberId: string;
        status: string;
        classId: string;
    }>;
}
