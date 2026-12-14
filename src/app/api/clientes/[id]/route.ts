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
    const customer = Database.getCustomerById(auth.org.id, id);
    if (!customer) {
      return NextResponse.json({ error: 'Cliente não encontrado' }, { status: 404 });
    }

    return NextResponse.json({ customer });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao obter dados do cliente' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 500 }
    );
  }
}

export async function PUT(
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

    const updated = Database.updateCustomer(
      auth.org.id,
      id,
      body,
      { id: auth.user.id, nome: auth.user.nome }
    );

    return NextResponse.json({ customer: updated, success: true });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao atualizar cliente' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('CUSTOMERS_DISABLE', auth.user);

    const { id } = await params;
    Database.deleteCustomer(auth.org.id, id, { id: auth.user.id, nome: auth.user.nome });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao excluir/inativar cliente' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
