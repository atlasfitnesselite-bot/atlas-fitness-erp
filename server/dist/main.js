"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const core_1 = require("@nestjs/core");
const common_1 = require("@nestjs/common");
const app_module_1 = require("./app.module");
const path_1 = require("path");
const express_1 = require("express");
const compression_1 = __importDefault(require("compression"));
const cors_1 = require("./common/cors");
async function bootstrap() {
    const app = await core_1.NestFactory.create(app_module_1.AppModule);
    app.use((0, compression_1.default)({ threshold: 1024 }));
    app.setGlobalPrefix('api');
    app.enableCors((0, cors_1.getCorsConfig)());
    app.useGlobalPipes(new common_1.ValidationPipe({
        whitelist: true,
        transform: true,
    }));
    app.use((0, express_1.json)({ limit: '10mb' }));
    app.use((0, express_1.urlencoded)({ extended: true, limit: '10mb' }));
    app.useStaticAssets((0, path_1.join)(__dirname, '..', 'uploads'), {
        prefix: '/uploads/',
        maxAge: '7d',
    });
    const server = await app.listen(process.env.PORT ?? 3000);
    server.keepAliveTimeout = 65000;
    server.headersTimeout = 66000;
}
bootstrap().catch((err) => {
    console.error(err);
});
//# sourceMappingURL=main.js.map