import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; addrId: string }> }
) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('CUSTOMERS_EDIT', auth.user);

    const { addrId } = await params;
    const body = await req.json();

    const updated = Database.updateCustomerAddress(
      auth.org.id,
      addrId,
      body,
      { id: auth.user.id, nome: auth.user.nome }
    );

    return NextResponse.json({ address: updated, success: true });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao atualizar endereço' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; addrId: string }> }
) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('CUSTOMERS_EDIT', auth.user);

    const { addrId } = await params;
    Database.deleteCustomerAddress(auth.org.id, addrId, { id: auth.user.id, nome: auth.user.nome });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao remover endereço' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
