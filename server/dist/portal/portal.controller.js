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
exports.PortalController = void 0;
const common_1 = require("@nestjs/common");
const portal_service_1 = require("./portal.service");
const portal_dto_1 = require("./portal.dto");
let PortalController = class PortalController {
    portalService;
    constructor(portalService) {
        this.portalService = portalService;
    }
    bootstrap() {
        return this.portalService.getPublicBootstrap();
    }
    lookup(dto) {
        return this.portalService.lookupMember(dto.query);
    }
    renewOrder(dto) {
        return this.portalService.createRenewOrder(dto);
    }
    registerOrder(dto) {
        return this.portalService.createRegisterOrder(dto);
    }
    verifyPayment(dto) {
        return this.portalService.verifyAndCompletePayment(dto);
    }
};
exports.PortalController = PortalController;
__decorate([
    (0, common_1.Get)('bootstrap'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], PortalController.prototype, "bootstrap", null);
__decorate([
    (0, common_1.Post)('lookup'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [portal_dto_1.PortalLookupDto]),
    __metadata("design:returntype", void 0)
], PortalController.prototype, "lookup", null);
__decorate([
    (0, common_1.Post)('renew-order'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [portal_dto_1.PortalRenewOrderDto]),
    __metadata("design:returntype", void 0)
], PortalController.prototype, "renewOrder", null);
__decorate([
    (0, common_1.Post)('register-order'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [portal_dto_1.PortalRegisterOrderDto]),
    __metadata("design:returntype", void 0)
], PortalController.prototype, "registerOrder", null);
__decorate([
    (0, common_1.Post)('verify-payment'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [portal_dto_1.PortalVerifyPaymentDto]),
    __metadata("design:returntype", void 0)
], PortalController.prototype, "verifyPayment", null);
exports.PortalController = PortalController = __decorate([
    (0, common_1.Controller)('public-portal'),
    __metadata("design:paramtypes", [portal_service_1.PortalService])
], PortalController);
//# sourceMappingURL=portal.controller.js.map