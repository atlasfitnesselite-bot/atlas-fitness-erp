import { OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateVisitorDto } from './dto/create-visitor.dto';
import { UpdateVisitorDto } from './dto/update-visitor.dto';
export declare class VisitorService implements OnModuleInit {
    private prisma;
    constructor(prisma: PrismaService);
    onModuleInit(): Promise<void>;
    create(dto: CreateVisitorDto, employeeId?: string): import("@prisma/client").Prisma.Prisma__VisitorEntryClient<{
        id: string;
        name: string;
        checkIn: Date;
        checkOut: Date | null;
        phone: string;
        purpose: string | null;
        preferredDate: Date | null;
        callStatus: string;
        callNotes: string | null;
        handledBy: string | null;
        lastCalledAt: Date | null;
    }, never, import("@prisma/client/runtime/library").DefaultArgs, import("@prisma/client").Prisma.PrismaClientOptions>;
    findAll(filters?: {
        status?: string;
        purpose?: string;
        search?: string;
    }): import("@prisma/client").Prisma.PrismaPromise<{
        id: string;
        name: string;
        checkIn: Date;
        checkOut: Date | null;
        phone: string;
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
        checkIn: Date;
        checkOut: Date | null;
        phone: string;
        purpose: string | null;
        preferredDate: Date | null;
        callStatus: string;
        callNotes: string | null;
        handledBy: string | null;
        lastCalledAt: Date | null;
    }[]>;
    update(id: string, dto: UpdateVisitorDto): Promise<{
        id: string;
        name: string;
        checkIn: Date;
        checkOut: Date | null;
        phone: string;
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
        checkIn: Date;
        checkOut: Date | null;
        phone: string;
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
        checkIn: Date;
        checkOut: Date | null;
        phone: string;
        purpose: string | null;
        preferredDate: Date | null;
        callStatus: string;
        callNotes: string | null;
        handledBy: string | null;
        lastCalledAt: Date | null;
    }>;
}
