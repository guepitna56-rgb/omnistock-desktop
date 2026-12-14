import { NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg } from '@/lib/auth/session';

export async function GET() {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
    }

    const stats = Database.getOperatorStats(auth.org.id, auth.user.id);
    return NextResponse.json({
      user: {
        id: auth.user.id,
        nome: auth.user.nome,
        cargo: auth.user.cargo,
        perfil: auth.user.perfil,
      },
      organization: {
        id: auth.org.id,
        nome_fantasia: auth.org.nome_fantasia || auth.org.razao_social,
      },
      stats,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao carregar estatísticas do operador' },
      { status: 500 }
    );
  }
}
