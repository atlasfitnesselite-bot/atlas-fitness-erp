"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SpeedAutomationModule = void 0;
const common_1 = require("@nestjs/common");
const speed_automation_service_1 = require("./speed-automation.service");
const analytics_module_1 = require("../analytics/analytics.module");
const settings_module_1 = require("../settings/settings.module");
const subscriptions_module_1 = require("../subscriptions/subscriptions.module");
const members_module_1 = require("../members/members.module");
const billing_module_1 = require("../billing/billing.module");
const employees_module_1 = require("../employees/employees.module");
let SpeedAutomationModule = class SpeedAutomationModule {
};
exports.SpeedAutomationModule = SpeedAutomationModule;
exports.SpeedAutomationModule = SpeedAutomationModule = __decorate([
    (0, common_1.Module)({
        imports: [
            analytics_module_1.AnalyticsModule,
            settings_module_1.SettingsModule,
            subscriptions_module_1.SubscriptionsModule,
            members_module_1.MembersModule,
            billing_module_1.BillingModule,
            employees_module_1.EmployeesModule,
        ],
        providers: [speed_automation_service_1.SpeedAutomationService],
        exports: [speed_automation_service_1.SpeedAutomationService],
    })
], SpeedAutomationModule);
//# sourceMappingURL=speed-automation.module.js.map