import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const limit = Number(searchParams.get('limit')) || 20;

    const items = Database.getRecentMobileCounts(auth.org.id, limit);

    return NextResponse.json({ success: true, items });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao carregar histórico de contagens' },
      { status: 500 }
    );
  }
}
