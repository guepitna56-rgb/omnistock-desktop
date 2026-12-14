import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';
import { ProofType } from '@/lib/db/types';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('DELIVERIES_CONFIRM', auth.user);
    const { id } = await context.params;
    const body = await req.json();

    if (!body.recebedor_nome || !body.recebedor_documento) {
      return NextResponse.json(
        { error: 'Nome e Documento do recebedor são obrigatórios' },
        { status: 400 }
      );
    }

    // REGRA ABSOLUTA: NÃO GERA MOVIMENTAÇÃO DE ESTOQUE!
    // A baixa física ocorreu na Fase 5 (Expedição).
    const delivery = Database.confirmDelivery(
      auth.org.id,
      id,
      {
        tipo: (body.tipo as ProofType) || 'NOME_DOCUMENTO',
        recebedor_nome: body.recebedor_nome.trim(),
        recebedor_documento: body.recebedor_documento.trim(),
        foto_url: body.foto_url?.trim(),
        assinatura_url: body.assinatura_url?.trim(),
        observacoes: body.observacoes?.trim(),
      },
      body.idempotency_key,
      auth.user.id
    );

    return NextResponse.json(delivery);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao confirmar entrega' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
