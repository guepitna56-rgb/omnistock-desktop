import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('LOCATION_CREATE', auth.user);

    const { id } = await params;
    const body = await req.json();

    if (!body.locations || !Array.isArray(body.locations) || body.locations.length === 0) {
      return NextResponse.json(
        { error: 'A lista de localizações a serem geradas é obrigatória.' },
        { status: 400 }
      );
    }

    if (body.locations.length > 2000) {
      return NextResponse.json(
        { error: 'Limite máximo de 2.000 localizações por lote excedido.' },
        { status: 400 }
      );
    }

    const result = Database.createLocationsBatch(
      auth.org.id,
      id,
      body.locations,
      { id: auth.user.id, nome: auth.user.nome }
    );

    return NextResponse.json(
      {
        message: `${result.created.length} localizações geradas com sucesso!`,
        createdCount: result.created.length,
        skippedCount: result.skipped,
        created: result.created,
      },
      { status: 201 }
    );
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao processar criação de localizações em lote' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
