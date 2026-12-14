import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg } from '@/lib/auth/session';

export async function GET() {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
    }

    const records = Database.getDamageRecords(auth.org.id);
    return NextResponse.json({ records });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao listar avarias' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
    }

    const body = await req.json();
    const { product_id, warehouse_id, location_id, quantidade, motivo, observacao, foto_base64 } = body;

    if (!product_id || !warehouse_id) {
      return NextResponse.json({ error: 'Produto e depósito são obrigatórios' }, { status: 400 });
    }

    const qtd = Number(quantidade);
    if (isNaN(qtd) || qtd <= 0) {
      return NextResponse.json({ error: 'Quantidade avariada deve ser maior que zero' }, { status: 400 });
    }

    if (!motivo || !motivo.trim()) {
      return NextResponse.json({ error: 'Motivo da avaria é obrigatório' }, { status: 400 });
    }

    const record = Database.registerDamageRecord(auth.org.id, {
      product_id,
      warehouse_id,
      location_id: location_id || undefined,
      quantidade: qtd,
      motivo: motivo.trim(),
      observacao: observacao?.trim() || undefined,
      foto_base64: foto_base64 || undefined,
      user_id: auth.user.id,
      user_nome: auth.user.nome,
    });

    return NextResponse.json({
      success: true,
      record,
      message: 'Avaria registrada com sucesso e estoque atualizado!',
    }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao registrar avaria' },
      { status: 400 }
    );
  }
}
