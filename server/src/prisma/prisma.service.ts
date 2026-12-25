import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

function buildPooledDatabaseUrl(): string | undefined {
  const raw = process.env.DATABASE_URL;
  if (!raw) return raw;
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
  } catch {
    return raw;
  }
}

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private keepAliveTimer: NodeJS.Timeout | null = null;

  constructor() {
    const url = buildPooledDatabaseUrl();
    super(url ? { datasources: { db: { url } } } : undefined);
  }

  async onModuleInit() {
    const maxAttempts = 3;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        await this.$connect();
        await this.$queryRaw`SELECT 1`;
        break;
      } catch (err) {
        if (attempt === maxAttempts) throw err;
        await new Promise((r) => setTimeout(r, 1500 * attempt));
      }
    }
    // Only keep Neon compute awake 24/7 when explicitly opted in via ENABLE_DB_KEEPALIVE=true.
    // Leaving this off lets Neon scale to zero when idle (~75-80% lower monthly bill).
    if (process.env.ENABLE_DB_KEEPALIVE === 'true') {
      this.keepAliveTimer = setInterval(() => {
        this.$queryRaw`SELECT 1`.catch(() => {
          this.$connect().catch(() => {});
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
}
