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
    const paramsToAdd = [];
    if (!raw.includes('connection_limit='))
        paramsToAdd.push('connection_limit=15');
    if (!raw.includes('pool_timeout='))
        paramsToAdd.push('pool_timeout=20');
    if (!raw.includes('connect_timeout='))
        paramsToAdd.push('connect_timeout=15');
    if (paramsToAdd.length === 0)
        return raw;
    const sep = raw.includes('?') ? '&' : '?';
    return `${raw}${sep}${paramsToAdd.join('&')}`;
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
                break;
            }
            catch (err) {
                if (attempt === maxAttempts)
                    throw err;
                await new Promise((r) => setTimeout(r, 1500 * attempt));
            }
        }
        this.keepAliveTimer = setInterval(() => {
            this.$queryRaw `SELECT 1`.catch(() => {
                this.$connect().catch(() => { });
            });
        }, 4 * 60 * 1000);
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