import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { getCurrentUserAndOrg } from '@/lib/auth/session';
import { getDatabasePaths } from '@/lib/db/database';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const current = await getCurrentUserAndOrg();
    if (!current) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
    }

    const { dataDir, dbFile } = getDatabasePaths();
    let readWriteOk = false;
    let errorDetail: string | null = null;

    try {
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }
      const probeFile = path.join(dataDir, `.healthcheck-${Date.now()}.tmp`);
      fs.writeFileSync(probeFile, 'ok', 'utf8');
      const readBack = fs.readFileSync(probeFile, 'utf8');
      fs.unlinkSync(probeFile);
      readWriteOk = readBack === 'ok' && fs.existsSync(dbFile);
    } catch (e: any) {
      errorDetail = e?.message || 'Falha de leitura/escrita';
    }

    let counts: Record<string, number> = {};
    let isDefaultCredentials = false;
    let dbSizeBytes = 0;

    if (fs.existsSync(dbFile)) {
      const stat = fs.statSync(dbFile);
      dbSizeBytes = stat.size;
      const db = JSON.parse(fs.readFileSync(dbFile, 'utf8'));
      const keysToCount = [
        'users',
        'products',
        'categories',
        'warehouses',
        'warehouse_locations',
        'customers',
        'suppliers',
        'sales_orders',
        'purchase_orders',
        'stock_movements',
      ];
      for (const k of keysToCount) {
        counts[k] = Array.isArray(db[k]) ? db[k].length : 0;
      }
      isDefaultCredentials = Array.isArray(db.users)
        ? db.users.some((u: any) => u.is_default_credentials === true)
        : false;
    }

    return NextResponse.json({
      readWriteOk,
      errorDetail,
      dataDir,
      dbFile,
      dbSizeBytes,
      isDefaultCredentials,
      counts,
    });
  } catch (err) {
    console.error('Erro no health-check:', err);
    return NextResponse.json({ error: 'Erro ao verificar banco de dados.' }, { status: 500 });
  }
}
