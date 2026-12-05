import { VisitorService } from './visitor.service';
import { CreateVisitorDto } from './dto/create-visitor.dto';
import { UpdateVisitorDto } from './dto/update-visitor.dto';
export declare class VisitorController {
    private readonly visitorService;
    constructor(visitorService: VisitorService);
    create(createVisitorDto: CreateVisitorDto, req: any): import("@prisma/client").Prisma.Prisma__VisitorEntryClient<{
        id: string;
        name: string;
        phone: string;
        checkIn: Date;
        checkOut: Date | null;
        purpose: string | null;
        preferredDate: Date | null;
        callStatus: string;
        callNotes: string | null;
        handledBy: string | null;
        lastCalledAt: Date | null;
    }, never, import("@prisma/client/runtime/library").DefaultArgs, import("@prisma/client").Prisma.PrismaClientOptions>;
    findAll(status?: string, purpose?: string, search?: string): import("@prisma/client").Prisma.PrismaPromise<{
        id: string;
        name: string;
        phone: string;
        checkIn: Date;
        checkOut: Date | null;
        purpose: string | null;
        preferredDate: Date | null;
        callStatus: string;
        callNotes: string | null;
        handledBy: string | null;
        lastCalledAt: Date | null;
    }[]>;
    findToday(): import("@prisma/client").Prisma.PrismaPromise<{
        id: string;
        name: string;
        phone: string;
        checkIn: Date;
        checkOut: Date | null;
        purpose: string | null;
        preferredDate: Date | null;
        callStatus: string;
        callNotes: string | null;
        handledBy: string | null;
        lastCalledAt: Date | null;
    }[]>;
    updatePatch(id: string, updateVisitorDto: UpdateVisitorDto): Promise<{
        id: string;
        name: string;
        phone: string;
        checkIn: Date;
        checkOut: Date | null;
        purpose: string | null;
        preferredDate: Date | null;
        callStatus: string;
        callNotes: string | null;
        handledBy: string | null;
        lastCalledAt: Date | null;
    }>;
    updatePut(id: string, updateVisitorDto: UpdateVisitorDto): Promise<{
        id: string;
        name: string;
        phone: string;
        checkIn: Date;
        checkOut: Date | null;
        purpose: string | null;
        preferredDate: Date | null;
        callStatus: string;
        callNotes: string | null;
        handledBy: string | null;
        lastCalledAt: Date | null;
    }>;
    checkout(id: string): import("@prisma/client").Prisma.Prisma__VisitorEntryClient<{
        id: string;
        name: string;
        phone: string;
        checkIn: Date;
        checkOut: Date | null;
        purpose: string | null;
        preferredDate: Date | null;
        callStatus: string;
        callNotes: string | null;
        handledBy: string | null;
        lastCalledAt: Date | null;
    }, never, import("@prisma/client/runtime/library").DefaultArgs, import("@prisma/client").Prisma.PrismaClientOptions>;
    remove(id: string): Promise<{
        id: string;
        name: string;
        phone: string;
        checkIn: Date;
        checkOut: Date | null;
        purpose: string | null;
        preferredDate: Date | null;
        callStatus: string;
        callNotes: string | null;
        handledBy: string | null;
        lastCalledAt: Date | null;
    }>;
}
