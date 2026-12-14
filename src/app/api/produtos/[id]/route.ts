import { NextResponse } from 'next/server';
import { assertPermission } from '@/lib/auth/session';
import { Database } from '@/lib/db/database';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { org } = await assertPermission('PRODUCTS_VIEW');
    const product = Database.getProductById(org.id, id);
    if (!product) {
      return NextResponse.json({ error: 'Produto não encontrado' }, { status: 404 });
    }
    return NextResponse.json({
      product: {
        ...product,
        name: product.nome,
        nome: product.nome,
        barcode: product.codigo_barras || '',
        codigo_barras: product.codigo_barras || '',
        description: product.descricao || '',
        descricao: product.descricao || '',
        category_id: product.categoria_id || '',
        categoria_id: product.categoria_id || '',
        unit: product.unidade,
        unidade: product.unidade,
        cost_price: product.custo ?? 0,
        custo: product.custo ?? 0,
        sale_price: product.preco_venda ?? 0,
        preco_venda: product.preco_venda ?? 0,
        min_stock: product.estoque_minimo ?? 0,
        estoque_minimo: product.estoque_minimo ?? 0,
        max_stock: product.estoque_maximo,
        estoque_maximo: product.estoque_maximo,
        active: product.status === 'ATIVO',
        status: product.status,
      },
    });
  } catch (error: any) {
    const status = error.message.includes('Não autenticado') ? 401 : 403;
    return NextResponse.json({ error: error.message }, { status });
  }
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();

    const isStatusToggle = body.status !== undefined || body.active !== undefined;
    const requiredPermission = isStatusToggle ? 'PRODUCTS_ACTIVATE' : 'PRODUCTS_EDIT';
    const { user, org } = await assertPermission(requiredPermission);

    const nome = (body.nome || body.name)?.trim();
    const codigo_barras = body.codigo_barras !== undefined 
      ? (body.codigo_barras.trim() || undefined) 
      : (body.barcode !== undefined ? (body.barcode.trim() || undefined) : undefined);
    const descricao = body.descricao !== undefined 
      ? body.descricao.trim() 
      : (body.description !== undefined ? body.description.trim() : undefined);
    const categoria_id = body.categoria_id !== undefined 
      ? (body.categoria_id || undefined) 
      : (body.category_id !== undefined ? (body.category_id || undefined) : undefined);
    const marca = body.marca !== undefined 
      ? body.marca.trim() 
      : (body.brand !== undefined ? body.brand.trim() : undefined);
    const unidade = body.unidade || body.unit;
    const custo = body.custo !== undefined 
      ? Number(body.custo) 
      : (body.cost_price !== undefined ? Number(body.cost_price) : undefined);
    const preco_venda = body.preco_venda !== undefined 
      ? Number(body.preco_venda) 
      : (body.sale_price !== undefined ? Number(body.sale_price) : undefined);
    const preco_minimo = body.preco_minimo !== undefined 
      ? (body.preco_minimo ? Number(body.preco_minimo) : undefined) 
      : undefined;
    const estoque_minimo = body.estoque_minimo !== undefined 
      ? Number(body.estoque_minimo) 
      : (body.min_stock !== undefined ? Number(body.min_stock) : undefined);
    const estoque_maximo = body.estoque_maximo !== undefined 
      ? (body.estoque_maximo !== '' ? Number(body.estoque_maximo) : undefined) 
      : (body.max_stock !== undefined ? (body.max_stock !== '' ? Number(body.max_stock) : undefined) : undefined);
    const statusVal = body.status !== undefined 
      ? body.status 
      : (body.active !== undefined ? (body.active ? 'ATIVO' : 'INATIVO') : undefined);

    const updated = Database.updateProduct(
      org.id,
      id,
      {
        sku: body.sku?.trim().toUpperCase(),
        codigo_barras,
        nome,
        descricao,
        categoria_id,
        marca,
        unidade,
        custo,
        preco_venda,
        preco_minimo,
        estoque_minimo,
        estoque_maximo,
        status: statusVal,
      },
      { id: user.id, nome: user.nome }
    );

    return NextResponse.json({
      success: true,
      product: {
        ...updated,
        name: updated.nome,
        nome: updated.nome,
        barcode: updated.codigo_barras || '',
        codigo_barras: updated.codigo_barras || '',
        description: updated.descricao || '',
        descricao: updated.descricao || '',
        category_id: updated.categoria_id || '',
        categoria_id: updated.categoria_id || '',
        unit: updated.unidade,
        unidade: updated.unidade,
        cost_price: updated.custo ?? 0,
        custo: updated.custo ?? 0,
        sale_price: updated.preco_venda ?? 0,
        preco_venda: updated.preco_venda ?? 0,
        min_stock: updated.estoque_minimo ?? 0,
        estoque_minimo: updated.estoque_minimo ?? 0,
        max_stock: updated.estoque_maximo,
        estoque_maximo: updated.estoque_maximo,
        active: updated.status === 'ATIVO',
        status: updated.status,
      },
    });
  } catch (error: any) {
    const status = error.message.includes('Não autenticado')
      ? 401
      : error.message.includes('Permissão negada')
      ? 403
      : 400;
    return NextResponse.json({ error: error.message }, { status });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { user, org } = await assertPermission('PRODUCTS_DELETE');

    Database.deleteProduct(org.id, id, { id: user.id, nome: user.nome });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    const status = error.message.includes('Não autenticado')
      ? 401
      : error.message.includes('Permissão negada')
      ? 403
      : 400;
    return NextResponse.json({ error: error.message }, { status });
  }
}
