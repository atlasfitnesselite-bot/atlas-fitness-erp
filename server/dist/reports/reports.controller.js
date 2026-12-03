"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReportsController = void 0;
const common_1 = require("@nestjs/common");
const reports_service_1 = require("./reports.service");
const passport_1 = require("@nestjs/passport");
const roles_guard_1 = require("../rbac/guards/roles.guard");
const roles_decorator_1 = require("../rbac/decorators/roles.decorator");
let ReportsController = class ReportsController {
    reportsService;
    constructor(reportsService) {
        this.reportsService = reportsService;
    }
    getSalesOverview(range, startDate, endDate) {
        return this.reportsService.getSalesOverview({ range, startDate, endDate });
    }
    async exportSalesCsv(res, range, startDate, endDate) {
        const { csv, filename } = await this.reportsService.exportSalesCsv({
            range,
            startDate,
            endDate,
        });
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename=${filename}`);
        res.send(csv);
    }
    async exportSalesDocx(res, range, startDate, endDate) {
        const { buffer, filename } = await this.reportsService.exportSalesDocx({
            range,
            startDate,
            endDate,
        });
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
        res.setHeader('Content-Disposition', `attachment; filename=${filename}`);
        res.setHeader('Content-Length', buffer.length);
        res.end(buffer);
    }
    async exportSalesPdf(res, range, startDate, endDate) {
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
    getComprehensiveReport(timeframe, date) {
        return this.reportsService.generateComprehensiveReport(timeframe || 'monthly', date || new Date().toISOString());
    }
    getAuditorReport(timeframe, date, startDate, endDate, month, fy, year, purpose) {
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
    async exportAuditorDocx(res, timeframe, date, startDate, endDate, month, fy, year, purpose) {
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
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
        res.setHeader('Content-Disposition', `attachment; filename=${filename}`);
        res.setHeader('Content-Length', buffer.length);
        res.end(buffer);
    }
    async exportAuditorCsv(res, timeframe, date, startDate, endDate, month, fy, year, purpose) {
        const queryParams = { timeframe, date, startDate, endDate, month, fy, year, purpose };
        const csv = await this.reportsService.exportAuditorCsv(queryParams);
        const filename = this.reportsService.getAuditorExportFilename(queryParams, 'csv');
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename=${filename}`);
        res.send(csv);
    }
    async exportAuditorPdf(res, timeframe, date, startDate, endDate, month, fy, year, purpose) {
        const queryParams = { timeframe, date, startDate, endDate, month, fy, year, purpose };
        const buffer = await this.reportsService.exportAuditorPdf(queryParams);
        const filename = this.getAuditorFilename(queryParams);
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename=${filename}`);
        res.setHeader('Content-Length', buffer.length);
        res.end(buffer);
    }
    getAuditorFilename(params) {
        return this.reportsService.getAuditorExportFilename(params, 'pdf');
    }
};
exports.ReportsController = ReportsController;
__decorate([
    (0, common_1.Get)('sales'),
    (0, roles_decorator_1.Roles)('OWNER', 'MANAGER'),
    __param(0, (0, common_1.Query)('range')),
    __param(1, (0, common_1.Query)('startDate')),
    __param(2, (0, common_1.Query)('endDate')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", void 0)
], ReportsController.prototype, "getSalesOverview", null);
__decorate([
    (0, common_1.Get)('sales/export/csv'),
    (0, roles_decorator_1.Roles)('OWNER', 'MANAGER', 'ADMIN'),
    __param(0, (0, common_1.Res)()),
    __param(1, (0, common_1.Query)('range')),
    __param(2, (0, common_1.Query)('startDate')),
    __param(3, (0, common_1.Query)('endDate')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, String]),
    __metadata("design:returntype", Promise)
], ReportsController.prototype, "exportSalesCsv", null);
__decorate([
    (0, common_1.Get)('sales/export/docx'),
    (0, roles_decorator_1.Roles)('OWNER', 'MANAGER', 'ADMIN'),
    __param(0, (0, common_1.Res)()),
    __param(1, (0, common_1.Query)('range')),
    __param(2, (0, common_1.Query)('startDate')),
    __param(3, (0, common_1.Query)('endDate')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, String]),
    __metadata("design:returntype", Promise)
], ReportsController.prototype, "exportSalesDocx", null);
__decorate([
    (0, common_1.Get)('sales/export/pdf'),
    (0, roles_decorator_1.Roles)('OWNER', 'MANAGER', 'ADMIN'),
    __param(0, (0, common_1.Res)()),
    __param(1, (0, common_1.Query)('range')),
    __param(2, (0, common_1.Query)('startDate')),
    __param(3, (0, common_1.Query)('endDate')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, String]),
    __metadata("design:returntype", Promise)
], ReportsController.prototype, "exportSalesPdf", null);
__decorate([
    (0, common_1.Get)('comprehensive'),
    (0, roles_decorator_1.Roles)('OWNER', 'MANAGER', 'ADMIN'),
    __param(0, (0, common_1.Query)('timeframe')),
    __param(1, (0, common_1.Query)('date')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], ReportsController.prototype, "getComprehensiveReport", null);
__decorate([
    (0, common_1.Get)('auditor'),
    (0, roles_decorator_1.Roles)('OWNER', 'MANAGER', 'ADMIN'),
    __param(0, (0, common_1.Query)('timeframe')),
    __param(1, (0, common_1.Query)('date')),
    __param(2, (0, common_1.Query)('startDate')),
    __param(3, (0, common_1.Query)('endDate')),
    __param(4, (0, common_1.Query)('month')),
    __param(5, (0, common_1.Query)('fy')),
    __param(6, (0, common_1.Query)('year')),
    __param(7, (0, common_1.Query)('purpose')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String, String, String, String, String]),
    __metadata("design:returntype", void 0)
], ReportsController.prototype, "getAuditorReport", null);
__decorate([
    (0, common_1.Get)('auditor/export/docx'),
    (0, roles_decorator_1.Roles)('OWNER', 'MANAGER', 'ADMIN'),
    __param(0, (0, common_1.Res)()),
    __param(1, (0, common_1.Query)('timeframe')),
    __param(2, (0, common_1.Query)('date')),
    __param(3, (0, common_1.Query)('startDate')),
    __param(4, (0, common_1.Query)('endDate')),
    __param(5, (0, common_1.Query)('month')),
    __param(6, (0, common_1.Query)('fy')),
    __param(7, (0, common_1.Query)('year')),
    __param(8, (0, common_1.Query)('purpose')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, String, String, String, String, String, String]),
    __metadata("design:returntype", Promise)
], ReportsController.prototype, "exportAuditorDocx", null);
__decorate([
    (0, common_1.Get)('auditor/export/csv'),
    (0, roles_decorator_1.Roles)('OWNER', 'MANAGER', 'ADMIN'),
    __param(0, (0, common_1.Res)()),
    __param(1, (0, common_1.Query)('timeframe')),
    __param(2, (0, common_1.Query)('date')),
    __param(3, (0, common_1.Query)('startDate')),
    __param(4, (0, common_1.Query)('endDate')),
    __param(5, (0, common_1.Query)('month')),
    __param(6, (0, common_1.Query)('fy')),
    __param(7, (0, common_1.Query)('year')),
    __param(8, (0, common_1.Query)('purpose')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, String, String, String, String, String, String]),
    __metadata("design:returntype", Promise)
], ReportsController.prototype, "exportAuditorCsv", null);
__decorate([
    (0, common_1.Get)('auditor/export/pdf'),
    (0, roles_decorator_1.Roles)('OWNER', 'MANAGER', 'ADMIN'),
    __param(0, (0, common_1.Res)()),
    __param(1, (0, common_1.Query)('timeframe')),
    __param(2, (0, common_1.Query)('date')),
    __param(3, (0, common_1.Query)('startDate')),
    __param(4, (0, common_1.Query)('endDate')),
    __param(5, (0, common_1.Query)('month')),
    __param(6, (0, common_1.Query)('fy')),
    __param(7, (0, common_1.Query)('year')),
    __param(8, (0, common_1.Query)('purpose')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, String, String, String, String, String, String]),
    __metadata("design:returntype", Promise)
], ReportsController.prototype, "exportAuditorPdf", null);
exports.ReportsController = ReportsController = __decorate([
    (0, common_1.Controller)('reports'),
    (0, common_1.UseGuards)((0, passport_1.AuthGuard)('jwt'), roles_guard_1.RolesGuard),
    __metadata("design:paramtypes", [reports_service_1.ReportsService])
], ReportsController);
//# sourceMappingURL=reports.controller.js.map