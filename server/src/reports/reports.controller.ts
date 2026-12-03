import { Controller, Get, Query, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import { ReportsService } from './reports.service';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '../rbac/guards/roles.guard';
import { Roles } from '../rbac/decorators/roles.decorator';

@Controller('reports')
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('sales')
  @Roles('OWNER', 'MANAGER')
  getSalesOverview(
    @Query('range') range?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.reportsService.getSalesOverview({ range, startDate, endDate });
  }

  @Get('sales/export/csv')
  @Roles('OWNER', 'MANAGER', 'ADMIN')
  async exportSalesCsv(
    @Res() res: Response,
    @Query('range') range?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const { csv, filename } = await this.reportsService.exportSalesCsv({
      range,
      startDate,
      endDate,
    });
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename=${filename}`);
    res.send(csv);
  }

  @Get('sales/export/docx')
  @Roles('OWNER', 'MANAGER', 'ADMIN')
  async exportSalesDocx(
    @Res() res: Response,
    @Query('range') range?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const { buffer, filename } = await this.reportsService.exportSalesDocx({
      range,
      startDate,
      endDate,
    });
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    );
    res.setHeader('Content-Disposition', `attachment; filename=${filename}`);
    res.setHeader('Content-Length', buffer.length);
    res.end(buffer);
  }

  @Get('sales/export/pdf')
  @Roles('OWNER', 'MANAGER', 'ADMIN')
  async exportSalesPdf(
    @Res() res: Response,
    @Query('range') range?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const { buffer, filename } = await this.reportsService.exportSalesPdf({
      range,
      startDate,
      endDate,
    });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=${filename}`);
    res.setHeader('Content-Length', buffer.length);
    res.end(buffer);
  }

  @Get('comprehensive')
  @Roles('OWNER', 'MANAGER', 'ADMIN')
  getComprehensiveReport(
    @Query('timeframe') timeframe: 'daily' | 'weekly' | 'monthly' | 'yearly',
    @Query('date') date: string,
  ) {
    return this.reportsService.generateComprehensiveReport(
      timeframe || 'monthly',
      date || new Date().toISOString(),
    );
  }

  @Get('auditor')
  @Roles('OWNER', 'MANAGER', 'ADMIN')
  getAuditorReport(
    @Query('timeframe') timeframe?: string,
    @Query('date') date?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('month') month?: string,
    @Query('fy') fy?: string,
    @Query('year') year?: string,
    @Query('purpose') purpose?: string,
  ) {
    return this.reportsService.getAuditorReport({
      timeframe,
      date,
      startDate,
      endDate,
      month,
      fy,
      year,
      purpose,
    });
  }

  @Get('auditor/export/docx')
  @Roles('OWNER', 'MANAGER', 'ADMIN')
  async exportAuditorDocx(
    @Res() res: Response,
    @Query('timeframe') timeframe?: string,
    @Query('date') date?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('month') month?: string,
    @Query('fy') fy?: string,
    @Query('year') year?: string,
    @Query('purpose') purpose?: string,
  ) {
    const { buffer, filename } = await this.reportsService.exportAuditorDocx({
      timeframe,
      date,
      startDate,
      endDate,
      month,
      fy,
      year,
      purpose,
    });
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    );
    res.setHeader('Content-Disposition', `attachment; filename=${filename}`);
    res.setHeader('Content-Length', buffer.length);
    res.end(buffer);
  }

  @Get('auditor/export/csv')
  @Roles('OWNER', 'MANAGER', 'ADMIN')
  async exportAuditorCsv(
    @Res() res: Response,
    @Query('timeframe') timeframe?: string,
    @Query('date') date?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('month') month?: string,
    @Query('fy') fy?: string,
    @Query('year') year?: string,
    @Query('purpose') purpose?: string,
  ) {
    const queryParams = { timeframe, date, startDate, endDate, month, fy, year, purpose };
    const csv = await this.reportsService.exportAuditorCsv(queryParams);
    const filename = this.reportsService.getAuditorExportFilename(queryParams, 'csv');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename=${filename}`);
    res.send(csv);
  }

  @Get('auditor/export/pdf')
  @Roles('OWNER', 'MANAGER', 'ADMIN')
  async exportAuditorPdf(
    @Res() res: Response,
    @Query('timeframe') timeframe?: string,
    @Query('date') date?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('month') month?: string,
    @Query('fy') fy?: string,
    @Query('year') year?: string,
    @Query('purpose') purpose?: string,
  ) {
    const queryParams = { timeframe, date, startDate, endDate, month, fy, year, purpose };
    const buffer = await this.reportsService.exportAuditorPdf(queryParams);
    const filename = this.getAuditorFilename(queryParams);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=${filename}`);
    res.setHeader('Content-Length', buffer.length);
    res.end(buffer);
  }

  private getAuditorFilename(params: {
    timeframe?: string;
    date?: string;
    startDate?: string;
    endDate?: string;
    month?: string;
    fy?: string;
    year?: string;
    purpose?: string;
  }) {
    return this.reportsService.getAuditorExportFilename(params, 'pdf');
  }
}
