import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const TARGET_TABLES = [
  'Member',
  'MemberSubscription',
  'Invoice',
  'AuditLog',
  'LoginHistory',
  'MemberCheckIn',
  'PTSession',
  'Expense',
  'CafeOrder',
  'MaintenanceTicket',
  'CleaningChecklist',
  'Notification',
];

async function pingServerEndpoint(baseUrl, path) {
  const url = `${baseUrl.replace(/\/+$/, '')}${path}`;
  const start = Date.now();
  try {
    const res = await fetch(url, { method: 'GET', signal: AbortSignal.timeout(15000) });
    const body = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, ms: Date.now() - start, body };
  } catch (err) {
    return { ok: false, status: 0, ms: Date.now() - start, error: err?.message || String(err) };
  }
}

async function runMaintenancePass() {
  const results = {
    startedAt: new Date().toISOString(),
    analyzedTables: 0,
    dbAnalyzeMs: null,
    httpHealth: null,
    httpWarmup: null,
  };

  if (process.env.DATABASE_URL) {
    const prisma = new PrismaClient();
    const t0 = Date.now();
    try {
      for (const table of TARGET_TABLES) {
        await prisma.$executeRawUnsafe(`ANALYZE "${table}"`);
        results.analyzedTables += 1;
      }
      results.dbAnalyzeMs = Date.now() - t0;
    } finally {
      await prisma.$disconnect();
    }
  }

  const baseUrl = process.env.API_URL || process.env.BACKEND_URL || 'http://localhost:3000';
  results.httpHealth = await pingServerEndpoint(baseUrl, '/api/health');
  results.httpWarmup = await pingServerEndpoint(baseUrl, '/api/health/warmup');

  console.log(JSON.stringify(results, null, 2));
}

const isLoop = process.argv.includes('--loop');
const intervalMs = Math.max(60_000, Number(process.env.INTERVAL_MS || 240_000));

(async () => {
  await runMaintenancePass();
  if (isLoop) {
    setInterval(() => {
      runMaintenancePass().catch((err) => {
        console.error('Speed maintenance pass failed:', err?.message || err);
      });
    }, intervalMs);
  }
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
