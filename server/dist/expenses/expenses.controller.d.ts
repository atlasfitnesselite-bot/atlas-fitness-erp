import { ExpensesService } from './expenses.service';
import { CreateExpenseCategoryDto, CreateExpenseDto, UpdateExpenseDto } from './dto/expenses.dto';
export declare class ExpensesController {
    private readonly expensesService;
    constructor(expensesService: ExpensesService);
    getCategories(): Promise<{
        id: string;
        name: string;
        description: string | null;
    }[]>;
    createCategory(dto: CreateExpenseCategoryDto): Promise<{
        id: string;
        name: string;
        description: string | null;
    }>;
    getExpenses(): Promise<({
        category: {
            id: string;
            name: string;
            description: string | null;
        };
        recordedBy: {
            name: string;
        };
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        description: string;
        amount: number;
        date: Date;
        categoryId: string;
        recordedById: string;
    })[]>;
    createExpense(dto: CreateExpenseDto, req: {
        user: {
            id: string;
            email: string;
            roles: string[];
        };
    }): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        description: string;
        amount: number;
        date: Date;
        categoryId: string;
        recordedById: string;
    }>;
    updateExpense(id: string, dto: UpdateExpenseDto): Promise<{
        category: {
            id: string;
            name: string;
            description: string | null;
        };
        recordedBy: {
            name: string;
        };
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        description: string;
        amount: number;
        date: Date;
        categoryId: string;
        recordedById: string;
    }>;
    deleteExpense(id: string): Promise<{
        deleted: boolean;
        id: string;
    }>;
}
