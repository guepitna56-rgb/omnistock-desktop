import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('CHECKING_EXECUTE', auth.user);

    const { id } = await params;
    const body = await req.json();

    const result = Database.checkItemBarcodeOrQuantity(
      auth.org.id,
      id,
      {
        item_id: body.item_id,
        barcode: body.barcode,
        quantity: body.quantity !== undefined ? Number(body.quantity) : undefined,
        increment: body.increment,
      },
      { id: auth.user.id, nome: auth.user.nome }
    );

    return NextResponse.json({ ...result, success: true });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao registrar conferência de item' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
