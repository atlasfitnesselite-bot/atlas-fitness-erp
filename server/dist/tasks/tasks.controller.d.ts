import { TasksService } from './tasks.service';
export declare class TasksController {
    private readonly tasksService;
    constructor(tasksService: TasksService);
    getMyTasks(req: {
        user?: {
            id?: string;
        };
    }): Promise<({
        assignee: {
            id: string;
            userId: string | null;
            firstName: string;
            lastName: string;
            employeeId: string;
        } | null;
        assigner: {
            id: string;
            email: string;
            name: string;
        } | null;
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        description: string | null;
        title: string;
        category: string;
        status: string;
        priority: string;
        assignedTo: string | null;
        dueDate: Date | null;
        assignedBy: string | null;
        completedAt: Date | null;
        photoProof: string | null;
        remarks: string | null;
    })[]>;
    getWaterCanOrders(): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        notes: string | null;
        completedAt: Date | null;
        isCompleted: boolean;
        weekStart: Date;
        weekEnd: Date | null;
        cansOrdered: number;
        cansDelivered: number;
        orderDate: Date;
        completedByName: string | null;
        createdById: string | null;
    }[]>;
    createWaterCanOrder(data: any, req: {
        user?: {
            id?: string;
            name?: string;
            email?: string;
        };
    }): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        notes: string | null;
        completedAt: Date | null;
        isCompleted: boolean;
        weekStart: Date;
        weekEnd: Date | null;
        cansOrdered: number;
        cansDelivered: number;
        orderDate: Date;
        completedByName: string | null;
        createdById: string | null;
    }>;
    updateWaterCanOrderPut(id: string, data: any, req: {
        user?: {
            id?: string;
            name?: string;
            email?: string;
        };
    }): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        notes: string | null;
        completedAt: Date | null;
        isCompleted: boolean;
        weekStart: Date;
        weekEnd: Date | null;
        cansOrdered: number;
        cansDelivered: number;
        orderDate: Date;
        completedByName: string | null;
        createdById: string | null;
    }>;
    updateWaterCanOrderPatch(id: string, data: any, req: {
        user?: {
            id?: string;
            name?: string;
            email?: string;
        };
    }): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        notes: string | null;
        completedAt: Date | null;
        isCompleted: boolean;
        weekStart: Date;
        weekEnd: Date | null;
        cansOrdered: number;
        cansDelivered: number;
        orderDate: Date;
        completedByName: string | null;
        createdById: string | null;
    }>;
    deleteWaterCanOrder(id: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        notes: string | null;
        completedAt: Date | null;
        isCompleted: boolean;
        weekStart: Date;
        weekEnd: Date | null;
        cansOrdered: number;
        cansDelivered: number;
        orderDate: Date;
        completedByName: string | null;
        createdById: string | null;
    }>;
    getTasks(status?: string, priority?: string, assignedTo?: string, category?: string): Promise<({
        assignee: {
            id: string;
            userId: string | null;
            firstName: string;
            lastName: string;
            employeeId: string;
        } | null;
        assigner: {
            id: string;
            email: string;
            name: string;
        } | null;
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        description: string | null;
        title: string;
        category: string;
        status: string;
        priority: string;
        assignedTo: string | null;
        dueDate: Date | null;
        assignedBy: string | null;
        completedAt: Date | null;
        photoProof: string | null;
        remarks: string | null;
    })[]>;
    createTask(data: any, req: {
        user?: {
            id?: string;
        };
    }): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        description: string | null;
        title: string;
        category: string;
        status: string;
        priority: string;
        assignedTo: string | null;
        dueDate: Date | null;
        assignedBy: string | null;
        completedAt: Date | null;
        photoProof: string | null;
        remarks: string | null;
    }>;
    updateTask(id: string, data: any): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        description: string | null;
        title: string;
        category: string;
        status: string;
        priority: string;
        assignedTo: string | null;
        dueDate: Date | null;
        assignedBy: string | null;
        completedAt: Date | null;
        photoProof: string | null;
        remarks: string | null;
    }>;
    completeTask(id: string, data: {
        remarks?: string;
    }, file: Express.Multer.File): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        description: string | null;
        title: string;
        category: string;
        status: string;
        priority: string;
        assignedTo: string | null;
        dueDate: Date | null;
        assignedBy: string | null;
        completedAt: Date | null;
        photoProof: string | null;
        remarks: string | null;
    }>;
    deleteTask(id: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        description: string | null;
        title: string;
        category: string;
        status: string;
        priority: string;
        assignedTo: string | null;
        dueDate: Date | null;
        assignedBy: string | null;
        completedAt: Date | null;
        photoProof: string | null;
        remarks: string | null;
    }>;
}
