import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';
import { CarrierStatus } from '@/lib/db/types';

export async function GET(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('CARRIERS_VIEW', auth.user);

    const { searchParams } = new URL(req.url);
    const status = (searchParams.get('status') as CarrierStatus) || undefined;

    const carriers = Database.getCarriers(auth.org.id, status);
    return NextResponse.json(carriers);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao consultar transportadoras' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('CARRIERS_CREATE', auth.user);

    const body = await req.json();
    if (!body.razao_social || body.razao_social.trim() === '') {
      return NextResponse.json({ error: 'Razão social é obrigatória' }, { status: 400 });
    }

    const carrier = Database.createCarrier(
      auth.org.id,
      {
        razao_social: body.razao_social.trim(),
        nome_fantasia: body.nome_fantasia?.trim(),
        cnpj: body.cnpj?.trim(),
        inscricao_estadual: body.inscricao_estadual?.trim(),
        telefone: body.telefone?.trim(),
        email: body.email?.trim(),
        responsavel: body.responsavel?.trim(),
        endereco: body.endereco?.trim(),
        status: body.status || 'ATIVO',
      },
      auth.user.id
    );

    return NextResponse.json(carrier, { status: 201 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao cadastrar transportadora' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
