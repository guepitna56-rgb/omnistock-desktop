import { NextResponse } from 'next/server';
import { assertPermission } from '@/lib/auth/session';
import { Database } from '@/lib/db/database';

export async function GET(req: Request) {
  try {
    const { org } = await assertPermission('PRODUCTS_VIEW');
    const { searchParams } = new URL(req.url);

    const search = searchParams.get('search') || undefined;
    const categoria_id = searchParams.get('categoria_id') || undefined;
    const status = searchParams.get('status') || undefined;
    const unidade = searchParams.get('unidade') || undefined;
    const sortBy = (searchParams.get('sortBy') as any) || 'created_at';
    const sortOrder = (searchParams.get('sortOrder') as any) || 'desc';
    const page = parseInt(searchParams.get('page') || '1', 10);
    const pageSize = parseInt(searchParams.get('pageSize') || '10', 10);

    const result = Database.getProductsByOrganization(org.id, {
      search,
      categoria_id,
      status,
      unidade,
      sortBy,
      sortOrder,
      page,
      pageSize,
    });

    const mappedProducts = result.products.map((p) => ({
      ...p,
      name: p.nome,
      nome: p.nome,
      barcode: p.codigo_barras || '',
      codigo_barras: p.codigo_barras || '',
      description: p.descricao || '',
      descricao: p.descricao || '',
      category_id: p.categoria_id || '',
      categoria_id: p.categoria_id || '',
      unit: p.unidade,
      unidade: p.unidade,
      cost_price: p.custo ?? 0,
      custo: p.custo ?? 0,
      sale_price: p.preco_venda ?? 0,
      preco_venda: p.preco_venda ?? 0,
      min_stock: p.estoque_minimo ?? 0,
      estoque_minimo: p.estoque_minimo ?? 0,
      max_stock: p.estoque_maximo,
      estoque_maximo: p.estoque_maximo,
      active: p.status === 'ATIVO',
      status: p.status,
    }));

    return NextResponse.json({
      ...result,
      products: mappedProducts,
    });
  } catch (error: any) {
    const status = error.message.includes('Não autenticado') ? 401 : 403;
    return NextResponse.json({ error: error.message }, { status });
  }
}

export async function POST(req: Request) {
  try {
    const { user, org } = await assertPermission('PRODUCTS_CREATE');
    const body = await req.json();

    const nome = (body.nome || body.name)?.trim();
    const sku = body.sku?.trim().toUpperCase();
    const codigo_barras = (body.codigo_barras || body.barcode)?.trim() || undefined;
    const descricao = (body.descricao !== undefined ? body.descricao : body.description)?.trim() || '';
    let categoria_id = (body.categoria_id || body.category_id)?.trim() || undefined;
    const marca = (body.marca || body.brand)?.trim() || '';
    const unidade = body.unidade || body.unit || 'UN';
    const custo = Number(body.custo !== undefined ? body.custo : (body.cost_price || 0));
    const preco_venda = Number(body.preco_venda !== undefined ? body.preco_venda : (body.sale_price || 0));
    const preco_minimo = body.preco_minimo !== undefined ? Number(body.preco_minimo) : undefined;
    const estoque_minimo = Number(body.estoque_minimo !== undefined ? body.estoque_minimo : (body.min_stock || 0));
    const estoque_maximo = body.estoque_maximo !== undefined && body.estoque_maximo !== ''
      ? Number(body.estoque_maximo)
      : (body.max_stock !== undefined && body.max_stock !== '' ? Number(body.max_stock) : undefined);
    const statusVal = body.status || (body.active !== undefined ? (body.active ? 'ATIVO' : 'INATIVO') : 'ATIVO');

    if (!nome) {
      return NextResponse.json({ error: 'O nome do produto é obrigatório' }, { status: 400 });
    }
    if (!sku) {
      return NextResponse.json({ error: 'O código SKU é obrigatório' }, { status: 400 });
    }
    if (!unidade) {
      return NextResponse.json({ error: 'A unidade de medida é obrigatória' }, { status: 400 });
    }

    // Se nenhuma categoria foi vinculada, busca a primeira existente ou provisiona 'Geral'
    if (!categoria_id) {
      const existingCats = Database.getCategoriesByOrganization(org.id);
      if (existingCats.length > 0) {
        categoria_id = existingCats[0].id;
      } else {
        const defaultCat = Database.createCategory(
          {
            organization_id: org.id,
            nome: 'Geral',
            descricao: 'Categoria padrão automática do catálogo',
            status: 'ATIVO',
          },
          { id: user.id, nome: user.nome }
        );
        categoria_id = defaultCat.id;
      }
    }

    const newProduct = Database.createProduct(
      {
        organization_id: org.id,
        sku,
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
        ...newProduct,
        name: newProduct.nome,
        nome: newProduct.nome,
        barcode: newProduct.codigo_barras || '',
        codigo_barras: newProduct.codigo_barras || '',
        description: newProduct.descricao || '',
        descricao: newProduct.descricao || '',
        category_id: newProduct.categoria_id || '',
        categoria_id: newProduct.categoria_id || '',
        unit: newProduct.unidade,
        unidade: newProduct.unidade,
        cost_price: newProduct.custo ?? 0,
        custo: newProduct.custo ?? 0,
        sale_price: newProduct.preco_venda ?? 0,
        preco_venda: newProduct.preco_venda ?? 0,
        min_stock: newProduct.estoque_minimo ?? 0,
        estoque_minimo: newProduct.estoque_minimo ?? 0,
        max_stock: newProduct.estoque_maximo,
        estoque_maximo: newProduct.estoque_maximo,
        active: newProduct.status === 'ATIVO',
        status: newProduct.status,
      },
    }, { status: 201 });
  } catch (error: any) {
    const status = error.message.includes('Não autenticado')
      ? 401
      : error.message.includes('Permissão negada')
      ? 403
      : 400;
    return NextResponse.json({ error: error.message }, { status });
  }
}
