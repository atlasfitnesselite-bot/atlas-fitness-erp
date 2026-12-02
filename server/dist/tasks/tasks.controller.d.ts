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
            employeeId: string;
            firstName: string;
            lastName: string;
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
        status: string;
        category: string;
        title: string;
        assignedTo: string | null;
        priority: string;
        assignedBy: string | null;
        dueDate: Date | null;
        completedAt: Date | null;
        photoProof: string | null;
        remarks: string | null;
    })[]>;
    getTasks(status?: string, priority?: string, assignedTo?: string, category?: string): Promise<({
        assignee: {
            id: string;
            userId: string | null;
            employeeId: string;
            firstName: string;
            lastName: string;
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
        status: string;
        category: string;
        title: string;
        assignedTo: string | null;
        priority: string;
        assignedBy: string | null;
        dueDate: Date | null;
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
        status: string;
        category: string;
        title: string;
        assignedTo: string | null;
        priority: string;
        assignedBy: string | null;
        dueDate: Date | null;
        completedAt: Date | null;
        photoProof: string | null;
        remarks: string | null;
    }>;
    updateTask(id: string, data: any): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        description: string | null;
        status: string;
        category: string;
        title: string;
        assignedTo: string | null;
        priority: string;
        assignedBy: string | null;
        dueDate: Date | null;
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
        status: string;
        category: string;
        title: string;
        assignedTo: string | null;
        priority: string;
        assignedBy: string | null;
        dueDate: Date | null;
        completedAt: Date | null;
        photoProof: string | null;
        remarks: string | null;
    }>;
    deleteTask(id: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        description: string | null;
        status: string;
        category: string;
        title: string;
        assignedTo: string | null;
        priority: string;
        assignedBy: string | null;
        dueDate: Date | null;
        completedAt: Date | null;
        photoProof: string | null;
        remarks: string | null;
    }>;
}
