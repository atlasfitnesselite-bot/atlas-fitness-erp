import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

function buildPooledDatabaseUrl(): string | undefined {
  const raw = process.env.DATABASE_URL;
  if (!raw) return raw;
  const paramsToAdd: string[] = [];
  if (!raw.includes('connection_limit=')) paramsToAdd.push('connection_limit=15');
  if (!raw.includes('pool_timeout=')) paramsToAdd.push('pool_timeout=20');
  if (!raw.includes('connect_timeout=')) paramsToAdd.push('connect_timeout=15');
  if (paramsToAdd.length === 0) return raw;
  const sep = raw.includes('?') ? '&' : '?';
  return `${raw}${sep}${paramsToAdd.join('&')}`;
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
        break;
      } catch (err) {
        if (attempt === maxAttempts) throw err;
        await new Promise((r) => setTimeout(r, 1500 * attempt));
      }
    }
    // Keep Neon serverless PostgreSQL connection warm every 4 minutes
    this.keepAliveTimer = setInterval(() => {
      this.$queryRaw`SELECT 1`.catch(() => {
        this.$connect().catch(() => {});
      });
    }, 4 * 60 * 1000);
  }

  async onModuleDestroy() {
    if (this.keepAliveTimer) {
      clearInterval(this.keepAliveTimer);
    }
    await this.$disconnect();
  }
}
