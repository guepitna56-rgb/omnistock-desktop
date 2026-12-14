import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('CUSTOMERS_VIEW', auth.user);

    const { id } = await params;
    const addresses = Database.getCustomerAddresses(auth.org.id, id);

    return NextResponse.json({ addresses });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao listar endereços do cliente' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 500 }
    );
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('CUSTOMERS_EDIT', auth.user);

    const { id } = await params;
    const body = await req.json();

    const newAddress = Database.createCustomerAddress(
      auth.org.id,
      id,
      body,
      { id: auth.user.id, nome: auth.user.nome }
    );

    return NextResponse.json({ address: newAddress, success: true }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao adicionar endereço' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
