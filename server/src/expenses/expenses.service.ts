import { Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateExpenseCategoryDto, CreateExpenseDto, UpdateExpenseDto } from './dto/expenses.dto';
import { EventsGateway } from '../events/events.gateway';

const DEFAULT_EXPENSE_CATEGORIES = [
  { name: 'Rent & Facility', description: 'Monthly gym rent, maintenance, and facility lease' },
  { name: 'Electricity & Utilities', description: 'Power, water, AC, and utility bills' },
  { name: 'Equipment & Maintenance', description: 'Gym machines, weights, servicing, and repairs' },
  { name: 'Cleaning & Supplies', description: 'Housekeeping, sanitizers, towels, and consumables' },
  { name: 'Staff & Welfare', description: 'Staff refreshments, uniforms, and team expenses' },
  { name: 'Marketing & Promotions', description: 'Social media, banners, print ads, and events' },
  { name: 'Software & Internet', description: 'Wi-Fi, ERP/software subscriptions, and phone bills' },
  { name: 'Electronics & Appliances', description: 'TV, audio systems, AC hardware, and IT assets' },
  { name: 'Miscellaneous', description: 'Other general operating expenses' },
];

@Injectable()
export class ExpensesService {
  constructor(
    private readonly prisma: PrismaService,
    private eventsGateway: EventsGateway,
  ) {}

  async getCategories() {
    try {
      let existing = await this.prisma.expenseCategory.findMany({
        orderBy: { name: 'asc' },
      });
      if (existing.length === 0) {
        await this.prisma.expenseCategory.createMany({
          data: DEFAULT_EXPENSE_CATEGORIES,
          skipDuplicates: true,
        });
        existing = await this.prisma.expenseCategory.findMany({
          orderBy: { name: 'asc' },
        });
      }
      return existing;
    } catch (error) {
      throw new InternalServerErrorException('Failed to fetch expense categories');
    }
  }

  async createCategory(dto: CreateExpenseCategoryDto) {
    try {
      return await this.prisma.expenseCategory.create({
        data: {
          name: dto.name,
          description: dto.description,
        },
      });
    } catch (error) {
      throw new InternalServerErrorException('Failed to create expense category');
    }
  }

  async getExpenses() {
    try {
      return await this.prisma.expense.findMany({
        include: {
          category: true,
          recordedBy: {
            select: {
              name: true,
            },
          },
        },
        orderBy: {
          date: 'desc',
        },
      });
    } catch (error) {
      throw new InternalServerErrorException('Failed to fetch expenses');
    }
  }

  async createExpense(dto: CreateExpenseDto, recordedById: string) {
    try {
      const expense = await this.prisma.expense.create({
        data: {
          categoryId: dto.categoryId,
          amount: dto.amount,
          description: dto.description,
          date: dto.date ? new Date(dto.date) : new Date(),
          recordedById,
        },
      });

      this.eventsGateway.server.emit('new_expense', { amount: dto.amount, description: dto.description });

      return expense;
    } catch (error) {
      throw new InternalServerErrorException('Failed to create expense');
    }
  }

  async updateExpense(id: string, dto: UpdateExpenseDto) {
    const existing = await this.prisma.expense.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Expense record not found');
    }
    return this.prisma.expense.update({
      where: { id },
      data: {
        ...(dto.categoryId !== undefined ? { categoryId: dto.categoryId } : {}),
        ...(dto.amount !== undefined ? { amount: Number(dto.amount) } : {}),
        ...(dto.description !== undefined ? { description: dto.description } : {}),
        ...(dto.date !== undefined ? { date: new Date(dto.date) } : {}),
      },
      include: {
        category: true,
        recordedBy: { select: { name: true } },
      },
    });
  }

  async deleteExpense(id: string) {
    const existing = await this.prisma.expense.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Expense record not found');
    }
    await this.prisma.expense.delete({ where: { id } });
    return { deleted: true, id };
  }
}
