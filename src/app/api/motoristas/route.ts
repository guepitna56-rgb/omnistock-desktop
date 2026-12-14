import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';
import { DriverStatus } from '@/lib/db/types';

export async function GET(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('DRIVERS_VIEW', auth.user);

    const { searchParams } = new URL(req.url);
    const status = (searchParams.get('status') as DriverStatus) || undefined;

    const drivers = Database.getDrivers(auth.org.id, status);
    return NextResponse.json(drivers);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao consultar motoristas' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('DRIVERS_CREATE', auth.user);

    const body = await req.json();
    if (!body.nome || !body.cpf || !body.cnh || !body.cnh_validade || !body.telefone) {
      return NextResponse.json(
        { error: 'Nome, CPF, CNH, Validade da CNH e Telefone são campos obrigatórios' },
        { status: 400 }
      );
    }

    const driver = Database.createDriver(
      auth.org.id,
      {
        nome: body.nome.trim(),
        cpf: body.cpf.trim(),
        cnh: body.cnh.trim(),
        cnh_categoria: body.cnh_categoria?.trim() || 'B',
        cnh_validade: body.cnh_validade,
        telefone: body.telefone.trim(),
        carrier_id: body.carrier_id || undefined,
        user_id: body.user_id || undefined,
        status: body.status || 'DISPONIVEL',
        observacoes: body.observacoes?.trim(),
      },
      auth.user.id
    );

    return NextResponse.json(driver, { status: 201 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao cadastrar motorista' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
