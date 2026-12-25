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
Object.defineProperty(exports, "__esModule", { value: true });
exports.PrismaService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
function buildPooledDatabaseUrl() {
    const raw = process.env.DATABASE_URL;
    if (!raw)
        return raw;
    try {
        const parsed = new URL(raw);
        const currentLimit = Number(parsed.searchParams.get('connection_limit') || 0);
        if (!currentLimit || currentLimit < 15) {
            parsed.searchParams.set('connection_limit', '15');
        }
        const currentPoolTimeout = Number(parsed.searchParams.get('pool_timeout') || 0);
        if (!currentPoolTimeout || currentPoolTimeout < 20) {
            parsed.searchParams.set('pool_timeout', '20');
        }
        const currentConnectTimeout = Number(parsed.searchParams.get('connect_timeout') || 0);
        if (!currentConnectTimeout || currentConnectTimeout < 15) {
            parsed.searchParams.set('connect_timeout', '15');
        }
        return parsed.toString();
    }
    catch {
        return raw;
    }
}
let PrismaService = class PrismaService extends client_1.PrismaClient {
    keepAliveTimer = null;
    constructor() {
        const url = buildPooledDatabaseUrl();
        super(url ? { datasources: { db: { url } } } : undefined);
    }
    async onModuleInit() {
        const maxAttempts = 3;
        for (let attempt = 1; attempt <= maxAttempts; attempt++) {
            try {
                await this.$connect();
                await this.$queryRaw `SELECT 1`;
                break;
            }
            catch (err) {
                if (attempt === maxAttempts)
                    throw err;
                await new Promise((r) => setTimeout(r, 1500 * attempt));
            }
        }
        if (process.env.ENABLE_DB_KEEPALIVE === 'true') {
            this.keepAliveTimer = setInterval(() => {
                this.$queryRaw `SELECT 1`.catch(() => {
                    this.$connect().catch(() => { });
                });
            }, 4 * 60 * 1000);
        }
    }
    async onModuleDestroy() {
        if (this.keepAliveTimer) {
            clearInterval(this.keepAliveTimer);
        }
        await this.$disconnect();
    }
};
exports.PrismaService = PrismaService;
exports.PrismaService = PrismaService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [])
], PrismaService);
//# sourceMappingURL=prisma.service.js.map