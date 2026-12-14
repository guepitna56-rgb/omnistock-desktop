import { NextResponse } from 'next/server';
import fs from 'fs';
import { getCurrentUserAndOrg } from '@/lib/auth/session';
import { getDatabasePaths } from '@/lib/db/database';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const current = await getCurrentUserAndOrg();
    if (!current) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
    }

    const { dbFile } = getDatabasePaths();
    if (!fs.existsSync(dbFile)) {
      return NextResponse.json({ error: 'Arquivo de banco de dados não encontrado.' }, { status: 404 });
    }

    const content = fs.readFileSync(dbFile, 'utf8');
    const dateStr = new Date().toISOString().slice(0, 10);

    return new NextResponse(content, {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="omnistock-backup-${dateStr}.json"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    console.error('Erro ao exportar backup:', err);
    return NextResponse.json({ error: 'Erro interno ao exportar backup.' }, { status: 500 });
  }
}
