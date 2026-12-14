import { NextResponse } from 'next/server';
import { clearSessionCookie, getSession } from '@/lib/auth/session';
import { Database } from '@/lib/db/database';

export async function POST() {
  try {
    const session = await getSession();
    if (session) {
      Database.logAudit({
        organization_id: session.organization_id,
        user_id: session.user_id,
        user_nome: session.nome,
        acao: 'LOGOUT',
        entidade: 'AUTENTICACAO',
        entidade_id: session.user_id,
        detalhes: 'Usuário encerrou a sessão',
      });
    }

    await clearSessionCookie();
    return NextResponse.json({ success: true });
  } catch (error: any) {
    try {
      await clearSessionCookie();
    } catch {}
    return NextResponse.json({ success: true });
  }
}
