import { NextResponse } from 'next/server';
import fs from 'fs';
import { getCurrentUserAndOrg } from '@/lib/auth/session';
import { getDatabasePaths, invalidateDatabaseCache } from '@/lib/db/database';

export async function POST(req: Request) {
  try {
    const current = await getCurrentUserAndOrg();
    if (!current || current.user.perfil !== 'ADMIN') {
      return NextResponse.json({ error: 'Apenas administradores podem restaurar backups.' }, { status: 403 });
    }

    const payload = await req.json();
    if (!payload || typeof payload !== 'object' || !Array.isArray(payload.organizations) || !Array.isArray(payload.users)) {
      return NextResponse.json({ error: 'Arquivo de backup inválido. Estrutura esperada não encontrada.' }, { status: 400 });
    }

    const { dataDir, dbFile } = getDatabasePaths();
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    // Cria uma cópia de segurança antes de sobrescrever
    if (fs.existsSync(dbFile)) {
      fs.copyFileSync(dbFile, `${dbFile}.bak`);
    }

    fs.writeFileSync(dbFile, JSON.stringify(payload, null, 2), 'utf8');
    invalidateDatabaseCache();

    return NextResponse.json({ success: true, message: 'Backup restaurado com sucesso!' });
  } catch (err) {
    console.error('Erro ao importar backup:', err);
    return NextResponse.json({ error: 'Erro ao processar arquivo de backup.' }, { status: 500 });
  }
}
