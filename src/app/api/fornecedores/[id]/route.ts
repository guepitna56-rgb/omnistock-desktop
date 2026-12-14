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

    assertPermission('SUPPLIERS_VIEW', auth.user);
    const { id } = await params;

    const detail = Database.getSupplierById(auth.org.id, id);
    if (!detail) {
      return NextResponse.json({ error: 'Fornecedor não encontrado' }, { status: 404 });
    }

    return NextResponse.json(detail);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao carregar fornecedor' },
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

    assertPermission('SUPPLIERS_EDIT', auth.user);
    const { id } = await params;
    const body = await req.json();

    const updated = Database.updateSupplier(
      auth.org.id,
      id,
      body,
      { id: auth.user.id, nome: auth.user.nome }
    );

    return NextResponse.json(updated);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao atualizar fornecedor' },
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

    assertPermission('SUPPLIERS_DISABLE', auth.user);
    const { id } = await params;

    Database.deleteSupplier(auth.org.id, id, { id: auth.user.id, nome: auth.user.nome });

    return NextResponse.json({ success: true, message: 'Fornecedor excluído com sucesso' });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao excluir fornecedor' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('SUPPLIERS_DISABLE', auth.user);
    const { id } = await params;

    const toggled = Database.toggleSupplierStatus(auth.org.id, id, { id: auth.user.id, nome: auth.user.nome });

    return NextResponse.json(toggled);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao alterar status do fornecedor' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
