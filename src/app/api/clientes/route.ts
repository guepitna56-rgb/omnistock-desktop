import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('CUSTOMERS_VIEW', auth.user);

    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') || undefined;
    const status = (searchParams.get('status') as any) || undefined;
    const seller_id = searchParams.get('seller_id') || undefined;
    const city = searchParams.get('city') || undefined;

    const customers = Database.getCustomers(auth.org.id, {
      search,
      status,
      seller_id,
      city,
    });

    return NextResponse.json({ customers, total: customers.length });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao listar clientes' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('CUSTOMERS_CREATE', auth.user);

    const body = await req.json();
    const documentStr = (body.document || body.cnpj_cpf || body.cnpj || body.cpf || '').trim();
    const cleanDoc = documentStr.replace(/\D/g, '');
    const documentType = body.document_type || (cleanDoc.length > 11 ? 'CNPJ' : 'CPF');

    const customerData = {
      name: (body.name || body.razao_social || '').trim(),
      trade_name: (body.trade_name || body.nome_fantasia || '').trim() || undefined,
      document_type: documentType,
      document: documentStr,
      state_registration: body.state_registration || body.inscricao_estadual,
      email: (body.email || '').trim(),
      phone: (body.phone || body.telefone || body.celular || '').trim(),
      mobile: body.mobile || body.celular,
      status: body.status || 'ATIVO',
      credit_limit: body.credit_limit !== undefined ? Number(body.credit_limit) : body.limite_credito !== undefined ? Number(body.limite_credito) : undefined,
      payment_terms: body.payment_terms || body.condicoes_pagamento,
      assigned_seller_id: body.assigned_seller_id || body.vendedor_id,
      notes: body.notes || body.observacoes,
      initial_address: body.initial_address || (body.cep || body.cidade ? {
        zip_code: body.cep || '',
        street: body.endereco || body.logradouro || '',
        number: body.numero || 'S/N',
        complement: body.complemento,
        neighborhood: body.bairro || '',
        city: body.cidade || '',
        state: body.estado || '',
      } : undefined),
    };

    const customer = Database.createCustomer(
      auth.org.id,
      customerData as any,
      { id: auth.user.id, nome: auth.user.nome }
    );

    return NextResponse.json({ customer, success: true, ...customer }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao cadastrar cliente' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
