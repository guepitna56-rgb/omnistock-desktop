import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('STOCK_VIEW', auth.user);

    const data = Database.getIntegrationHealth(auth.org.id);

    return NextResponse.json(data);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao carregar saúde das integrações' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('STOCK_VIEW', auth.user);

    const body = await req.json();
    const { action, channel_id, product_id } = body;

    if (action === 'FORCE_CHANNEL_SYNC') {
      if (!channel_id) {
        return NextResponse.json({ error: 'ID do canal é obrigatório' }, { status: 400 });
      }
      const result = Database.forceChannelSync(auth.org.id, channel_id);
      return NextResponse.json(result);
    }

    if (action === 'RECONCILE_TO_CHANNELS') {
      if (!product_id) {
        return NextResponse.json({ error: 'ID do produto é obrigatório' }, { status: 400 });
      }
      const result = Database.reconcileDiscrepancyToChannels(auth.org.id, product_id);
      return NextResponse.json(result);
    }

    return NextResponse.json({ error: 'Ação inválida' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao processar sincronização de integração' },
      { status: 500 }
    );
  }
}
