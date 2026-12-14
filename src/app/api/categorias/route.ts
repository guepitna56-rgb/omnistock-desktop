import { NextResponse } from 'next/server';
import { assertPermission } from '@/lib/auth/session';
import { Database } from '@/lib/db/database';

export async function GET() {
  try {
    const { org } = await assertPermission('CATEGORIES_VIEW');
    const categories = Database.getCategoriesByOrganization(org.id);

    // Contar produtos por categoria em tempo real
    const allProducts = Database.getProductsByOrganization(org.id, { pageSize: 99999 }).products;
    const countMap: Record<string, number> = {};
    for (const p of allProducts) {
      if (p.categoria_id) {
        countMap[p.categoria_id] = (countMap[p.categoria_id] || 0) + 1;
      }
    }

    const categoriesWithCount = categories.map((c) => ({
      ...c,
      name: c.nome,
      description: c.descricao || '',
      active: c.status === 'ATIVO',
      product_count: countMap[c.id] || 0,
      productCount: countMap[c.id] || 0,
    }));

    return NextResponse.json({ categories: categoriesWithCount });
  } catch (error: any) {
    const status = error.message.includes('Não autenticado') ? 401 : 403;
    return NextResponse.json({ error: error.message }, { status });
  }
}

export async function POST(req: Request) {
  try {
    const { user, org } = await assertPermission('CATEGORIES_CREATE');
    const body = await req.json();

    // Criação em lote de pacote padrão recomendado para distribuidoras
    if (body.action === 'seed_defaults' || body.preset === 'default') {
      const defaultPresets = [
        { nome: 'Alimentos & Mercearia', descricao: 'Alimentos secos, grãos, enlatados e mercearia básica' },
        { nome: 'Bebidas', descricao: 'Refrigerantes, sucos, águas e destilados' },
        { nome: 'Higiene & Limpeza', descricao: 'Produtos de limpeza pesada, descartáveis e higiene pessoal' },
        { nome: 'Embalagens & Descartáveis', descricao: 'Caixas térmicas, sacolas, copos e fardos' },
        { nome: 'Geral', descricao: 'Categoria inicial padrão para mercadorias diversas' },
      ];

      const created: any[] = [];
      const existing = Database.getCategoriesByOrganization(org.id);
      const existingNames = new Set(existing.map((e) => e.nome.trim().toLowerCase()));

      for (const preset of defaultPresets) {
        if (!existingNames.has(preset.nome.toLowerCase())) {
          const cat = Database.createCategory(
            {
              organization_id: org.id,
              nome: preset.nome,
              descricao: preset.descricao,
              status: 'ATIVO',
            },
            { id: user.id, nome: user.nome }
          );
          created.push({
            ...cat,
            name: cat.nome,
            description: cat.descricao,
            active: true,
            product_count: 0,
            productCount: 0,
          });
        }
      }

      return NextResponse.json({
        success: true,
        message: `${created.length} categorias padrão provisionadas com sucesso!`,
        categories: created,
      }, { status: 201 });
    }

    const nome = (body.nome || body.name)?.trim();
    const descricao = (body.descricao !== undefined ? body.descricao : body.description)?.trim() || '';
    const statusVal = body.status || (body.active !== undefined ? (body.active ? 'ATIVO' : 'INATIVO') : 'ATIVO');

    if (!nome) {
      return NextResponse.json({ error: 'O nome da categoria é obrigatório' }, { status: 400 });
    }

    const newCategory = Database.createCategory(
      {
        organization_id: org.id,
        nome,
        descricao,
        status: statusVal,
      },
      { id: user.id, nome: user.nome }
    );

    return NextResponse.json({
      success: true,
      category: {
        ...newCategory,
        name: newCategory.nome,
        description: newCategory.descricao || '',
        active: newCategory.status === 'ATIVO',
        product_count: 0,
        productCount: 0,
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
