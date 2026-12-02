import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

function buildPooledDatabaseUrl(): string | undefined {
  const raw = process.env.DATABASE_URL;
  if (!raw || raw.includes('connection_limit=')) return raw;
  const sep = raw.includes('?') ? '&' : '?';
  return `${raw}${sep}connection_limit=15&pool_timeout=20`;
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
    await this.$connect();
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
