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
exports.AppController = void 0;
const common_1 = require("@nestjs/common");
const passport_1 = require("@nestjs/passport");
const app_service_1 = require("./app.service");
const speed_automation_service_1 = require("./common/speed-automation.service");
const roles_guard_1 = require("./rbac/guards/roles.guard");
const roles_decorator_1 = require("./rbac/decorators/roles.decorator");
let AppController = class AppController {
    appService;
    speedAutomation;
    constructor(appService, speedAutomation) {
        this.appService = appService;
        this.speedAutomation = speedAutomation;
    }
    getHello() {
        return this.appService.getHello();
    }
    async getHealth() {
        if (this.speedAutomation) {
            return this.speedAutomation.getHealthStatus();
        }
        return { status: 'ok', timestamp: new Date().toISOString() };
    }
    async warmupCaches() {
        if (!this.speedAutomation) {
            return { warmed: [], timestamp: new Date().toISOString() };
        }
        return this.speedAutomation.warmHotCaches(false);
    }
    async clearAndWarmCaches() {
        if (!this.speedAutomation) {
            return { cleared: true, timestamp: new Date().toISOString() };
        }
        return this.speedAutomation.clearAndRewarm();
    }
};
exports.AppController = AppController;
__decorate([
    (0, common_1.Get)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", String)
], AppController.prototype, "getHello", null);
__decorate([
    (0, common_1.Get)('health'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], AppController.prototype, "getHealth", null);
__decorate([
    (0, common_1.Get)('health/warmup'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], AppController.prototype, "warmupCaches", null);
__decorate([
    (0, common_1.Post)('health/clear-cache'),
    (0, common_1.UseGuards)((0, passport_1.AuthGuard)('jwt'), roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)('OWNER', 'MANAGER'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], AppController.prototype, "clearAndWarmCaches", null);
exports.AppController = AppController = __decorate([
    (0, common_1.Controller)(),
    __param(1, (0, common_1.Optional)()),
    __metadata("design:paramtypes", [app_service_1.AppService,
        speed_automation_service_1.SpeedAutomationService])
], AppController);
//# sourceMappingURL=app.controller.js.map