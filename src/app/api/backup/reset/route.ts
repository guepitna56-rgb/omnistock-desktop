import { NextResponse } from 'next/server';
import fs from 'fs';
import { getCurrentUserAndOrg } from '@/lib/auth/session';
import { getDatabasePaths, invalidateDatabaseCache } from '@/lib/db/database';

export async function POST() {
  try {
    const current = await getCurrentUserAndOrg();
    if (!current || current.user.perfil !== 'ADMIN') {
      return NextResponse.json({ error: 'Apenas administradores podem zerar os dados operacionais.' }, { status: 403 });
    }

    const { dbFile } = getDatabasePaths();
    if (!fs.existsSync(dbFile)) {
      return NextResponse.json({ error: 'Banco de dados não encontrado.' }, { status: 404 });
    }

    const raw = fs.readFileSync(dbFile, 'utf8');
    const db = JSON.parse(raw);

    // Backup automático de segurança antes de zerar
    fs.copyFileSync(dbFile, `${dbFile}.before-reset.bak`);

    const cleanDb: Record<string, any> = {};
    for (const key of Object.keys(db)) {
      cleanDb[key] = [];
    }

    // Preserva apenas a organização do cliente e os usuários ativos (não-demo)
    cleanDb.organizations = [current.org];
    cleanDb.users = (Array.isArray(db.users) ? db.users : []).filter(
      (u: any) => u.organization_id === current.org.id && !String(u.id).startsWith('usr-demo-') && !String(u.id).startsWith('usr-superadmin-')
    );

    fs.writeFileSync(dbFile, JSON.stringify(cleanDb, null, 2), 'utf8');
    invalidateDatabaseCache();

    return NextResponse.json({
      success: true,
      message: 'Todos os dados operacionais foram zerados! Sua empresa e usuários foram preservados.',
    });
  } catch (err) {
    console.error('Erro ao zerar dados:', err);
    return NextResponse.json({ error: 'Erro interno ao zerar banco de dados.' }, { status: 500 });
  }
}
