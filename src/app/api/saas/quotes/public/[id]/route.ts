import { NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const quote = Database.getSaaSQuoteById(id);

    if (!quote) {
      return NextResponse.json(
        { error: `Proposta comercial com ID ${id} não encontrada ou expirada.` },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      quote,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Erro ao carregar proposta comercial' },
      { status: 500 }
    );
  }
}
