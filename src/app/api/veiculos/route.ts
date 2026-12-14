import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';
import { VehicleStatus, VehicleType } from '@/lib/db/types';

export async function GET(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('VEHICLES_VIEW', auth.user);

    const { searchParams } = new URL(req.url);
    const status = (searchParams.get('status') as VehicleStatus) || undefined;

    const vehicles = Database.getVehicles(auth.org.id, status);
    return NextResponse.json(vehicles);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao consultar veículos' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('VEHICLES_CREATE', auth.user);

    const body = await req.json();
    if (!body.placa || !body.modelo || !body.marca || !body.capacidade_peso_kg) {
      return NextResponse.json(
        { error: 'Placa, modelo, marca e capacidade de peso em kg são obrigatórios' },
        { status: 400 }
      );
    }

    const vehicle = Database.createVehicle(
      auth.org.id,
      {
        placa: body.placa.trim().toUpperCase(),
        modelo: body.modelo.trim(),
        marca: body.marca.trim(),
        ano: body.ano ? Number(body.ano) : undefined,
        tipo: (body.tipo as VehicleType) || 'CAMINHAO_TOCO',
        capacidade_peso_kg: Number(body.capacidade_peso_kg),
        capacidade_volume_m3: body.capacidade_volume_m3 ? Number(body.capacidade_volume_m3) : undefined,
        carrier_id: body.carrier_id || undefined,
        status: body.status || 'DISPONIVEL',
        observacoes: body.observacoes?.trim(),
      },
      auth.user.id
    );

    return NextResponse.json(vehicle, { status: 201 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao cadastrar veículo' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
