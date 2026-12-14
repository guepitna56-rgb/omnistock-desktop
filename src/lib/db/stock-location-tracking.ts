import { 
  DatabaseSchema, 
  ProductStockLocationBreakdown, 
  StockLocationItemDetail, 
  StockLocationsOverviewSummary, 
  StockLocationCategory 
} from './types';
import { Database } from './database';

export class StockLocationTrackingService {
  private static getDb(): DatabaseSchema {
    return Database.getDbInstance();
  }

  /**
   * Retorna o Raio-X completo e detalhado da distribuição física de um produto específico
   * informando exatamente onde cada unidade está (Depósito Principal, Depósito 2, Veículo 01, Área de Separação).
   */
  static getProductLocationBreakdown(orgId: string, productId: string): ProductStockLocationBreakdown | null {
    const db = this.getDb();
    const product = (db.products || []).find(p => p.id === productId && p.organization_id === orgId);
    if (!product) return null;

    const category = (db.categories || []).find(c => c.id === product.categoria_id);
    const balances = (db.stock_balances || []).filter(b => b.organization_id === orgId && b.product_id === productId && b.quantity > 0);
    const warehouses = (db.warehouses || []).filter(w => w.organization_id === orgId);
    const locations = (db.warehouse_locations || []).filter(l => l.organization_id === orgId);
    const vehicles = (db.vehicles || []).filter(v => v.organization_id === orgId);
    const manifests = (db.delivery_manifests || []).filter(m => m.organization_id === orgId && m.status === 'EM_ROTA');
    const drivers = (db.drivers || []).filter(d => d.organization_id === orgId);

    const locais: StockLocationItemDetail[] = [];

    // 1. Processar saldos de estoque registrados no armazém
    for (const b of balances) {
      const wh = warehouses.find(w => w.id === b.warehouse_id);
      const loc = locations.find(l => l.id === b.location_id);

      let cat: StockLocationCategory = 'DEPOSITO_FISICO';
      let nomeLocal = wh?.nome || 'Depósito Desconhecido';
      let tipoDetalhe = loc ? `Localização ${loc.codigo} (${loc.nome})` : 'Área Geral de Armazenagem';
      let disponivel = true;

      // Se o depósito é um veículo móvel (ex: van de pronta entrega)
      if (wh?.tipo_deposito === 'VEICULO' || wh?.vehicle_id) {
        cat = 'VEICULO';
        const v = vehicles.find(vec => vec.id === wh.vehicle_id);
        nomeLocal = v ? `${v.modelo} (Placa ${v.placa})` : (wh.nome || 'Veículo Operacional');
        tipoDetalhe = 'Estoque Embarcado / Pronta-Entrega';
        disponivel = false; // em trânsito
      } else if (loc) {
        // Se a localização interna é de tipo operacional WMS
        if (loc.tipo === 'separacao') {
          cat = 'AREA_SEPARACAO';
          nomeLocal = `Área de Separação (${wh?.nome || 'Galpão'})`;
          tipoDetalhe = `Bancada Picking / Box ${loc.codigo}`;
          disponivel = false;
        } else if (loc.tipo === 'recebimento') {
          cat = 'AREA_RECEBIMENTO';
          nomeLocal = `Área de Recebimento (${wh?.nome || 'Doca'})`;
          tipoDetalhe = `Doca de Entrada / Conferência`;
          disponivel = false;
        } else if (loc.tipo === 'expedicao') {
          cat = 'AREA_EXPEDICAO';
          nomeLocal = `Área de Expedição (${wh?.nome || 'Doca'})`;
          tipoDetalhe = `Pallet de Carregamento`;
          disponivel = false;
        } else if (loc.tipo === 'quarentena' || loc.tipo === 'avaria') {
          cat = 'QUARENTENA_AVARIA';
          nomeLocal = `Quarentena & Avarias (${wh?.nome || 'Galpão'})`;
          tipoDetalhe = `Item Bloqueado para Análise`;
          disponivel = false;
        }
      }

      locais.push({
        id: b.id,
        categoria: cat,
        nome_local: nomeLocal,
        tipo_detalhe: tipoDetalhe,
        codigo: loc?.codigo || wh?.codigo || 'LOC',
        quantidade: b.quantity,
        unidade: product.unidade || 'UN',
        disponivel_para_venda: disponivel,
        warehouse_id: wh?.id,
        warehouse_nome: wh?.nome,
        location_id: loc?.id,
        location_codigo: loc?.codigo,
        location_tipo: loc?.tipo,
      });
    }

    // 2. Processar cargas que estão embarcadas em veículos em rota (Romaneios EM_ROTA)
    for (const m of manifests) {
      if (!m.vehicle_id) continue;
      const vehicle = vehicles.find(v => v.id === m.vehicle_id);
      const driver = drivers.find(d => d.id === m.driver_id);

      // Pedidos contidos neste romaneio
      const manifestOrderIds = (db.delivery_manifest_orders || [])
        .filter(dmo => dmo.manifest_id === m.id)
        .map(dmo => dmo.sales_order_id);

      let qtdNoVeiculo = 0;
      for (const orderId of manifestOrderIds) {
        const items = (db.sales_order_items || []).filter(
          soi => soi.sales_order_id === orderId && soi.product_id === productId
        );
        for (const it of items) {
          qtdNoVeiculo += it.quantity;
        }
      }

      // Se há unidades deste produto carregadas neste veículo em trânsito
      if (qtdNoVeiculo > 0) {
        locais.push({
          id: `vec-trans-${m.id}-${productId}`,
          categoria: 'VEICULO',
          nome_local: vehicle ? `${vehicle.modelo} (Placa ${vehicle.placa})` : `Veículo de Entrega #${m.vehicle_id.slice(-4)}`,
          tipo_detalhe: `Romaneio ${m.manifest_number} • Motorista: ${driver?.nome || 'Em rota'}`,
          codigo: vehicle?.placa || 'FROTA',
          quantidade: qtdNoVeiculo,
          unidade: product.unidade || 'UN',
          disponivel_para_venda: false,
          vehicle_id: vehicle?.id,
          vehicle_placa: vehicle?.placa,
          vehicle_modelo: vehicle?.modelo,
          manifest_id: m.id,
          manifest_number: m.manifest_number,
          motorista_nome: driver?.nome,
        });
      }
    }

    // 3. Totais consolidados
    let totalDepositos = 0;
    let totalVeiculos = 0;
    let totalSeparacao = 0;
    let totalOutros = 0;

    for (const l of locais) {
      if (l.categoria === 'DEPOSITO_FISICO') totalDepositos += l.quantidade;
      else if (l.categoria === 'VEICULO') totalVeiculos += l.quantidade;
      else if (l.categoria === 'AREA_SEPARACAO') totalSeparacao += l.quantidade;
      else totalOutros += l.quantidade;
    }

    const estoqueTotal = totalDepositos + totalVeiculos + totalSeparacao + totalOutros;

    // 4. Resumos compactos agrupados por ponto físico (para pills rápidos na UI)
    const depositosMap: { [nome: string]: { quantidade: number; codigo: string } } = {};
    for (const l of locais.filter(loc => loc.categoria === 'DEPOSITO_FISICO')) {
      if (!depositosMap[l.nome_local]) {
        depositosMap[l.nome_local] = { quantidade: 0, codigo: l.codigo };
      }
      depositosMap[l.nome_local].quantidade += l.quantidade;
    }
    const depositosResumo = Object.entries(depositosMap).map(([nome, d]) => ({
      nome,
      quantidade: d.quantidade,
      codigo: d.codigo
    }));

    const veiculosMap: { [nome: string]: { quantidade: number; placa?: string } } = {};
    for (const l of locais.filter(loc => loc.categoria === 'VEICULO')) {
      if (!veiculosMap[l.nome_local]) {
        veiculosMap[l.nome_local] = { quantidade: 0, placa: l.vehicle_placa };
      }
      veiculosMap[l.nome_local].quantidade += l.quantidade;
    }
    const veiculosResumo = Object.entries(veiculosMap).map(([nome, v]) => ({
      nome,
      quantidade: v.quantidade,
      placa: v.placa
    }));

    const areasMap: { [nome: string]: { quantidade: number; tipo: string } } = {};
    for (const l of locais.filter(loc => loc.categoria !== 'DEPOSITO_FISICO' && loc.categoria !== 'VEICULO')) {
      if (!areasMap[l.nome_local]) {
        areasMap[l.nome_local] = { quantidade: 0, tipo: l.categoria };
      }
      areasMap[l.nome_local].quantidade += l.quantidade;
    }
    const areasResumo = Object.entries(areasMap).map(([nome, a]) => ({
      nome,
      quantidade: a.quantidade,
      tipo: a.tipo
    }));

    return {
      product_id: product.id,
      sku: product.sku,
      codigo_barras: product.codigo_barras,
      nome: product.nome,
      categoria_nome: category?.nome || 'Geral',
      unidade: product.unidade || 'UN',
      preco_venda: product.preco_venda || 0,
      custo: product.custo || 0,
      estoque_total: estoqueTotal,
      disponivel_venda: totalDepositos, // apenas mercadorias em estoque fixo sem reserva
      locais_count: locais.length,
      total_em_depositos_fixos: totalDepositos,
      total_em_veiculos: totalVeiculos,
      total_em_separacao: totalSeparacao,
      total_outros: totalOutros,
      locais,
      depositos_resumo: depositosResumo,
      veiculos_resumo: veiculosResumo,
      areas_operacionais_resumo: areasResumo,
    };
  }

  /**
   * Retorna a listagem completa de todos os produtos com seu raio-x de localização física,
   * permitindo buscas por produto, por depósito ou por veículo.
   */
  static getAllProductsLocationBreakdown(
    orgId: string,
    filters?: {
      search?: string;
      warehouse_id?: string;
      category_filter?: 'TODOS' | 'MULTI_LOCAL' | 'EM_VEICULO' | 'EM_SEPARACAO' | 'DEPOSITO_UNICO';
      sort?: string;
    }
  ): {
    summary: StockLocationsOverviewSummary;
    products: ProductStockLocationBreakdown[];
  } {
    const db = this.getDb();
    const products = (db.products || []).filter(p => p.organization_id === orgId && p.status === 'ATIVO');

    const allBreakdowns: ProductStockLocationBreakdown[] = [];

    let totalUnidadesGlobal = 0;
    let totalDepositosGlobal = 0;
    let totalVeiculosGlobal = 0;
    let totalSeparacaoGlobal = 0;
    let skusMultiLocalCount = 0;

    const distinctPointsSet = new Set<string>();
    const vehiclesWithStockSet = new Set<string>();

    for (const p of products) {
      const breakdown = this.getProductLocationBreakdown(orgId, p.id);
      if (!breakdown) continue;

      if (breakdown.locais_count > 1) {
        skusMultiLocalCount++;
      }

      totalUnidadesGlobal += breakdown.estoque_total;
      totalDepositosGlobal += breakdown.total_em_depositos_fixos;
      totalVeiculosGlobal += breakdown.total_em_veiculos;
      totalSeparacaoGlobal += breakdown.total_em_separacao;

      for (const loc of breakdown.locais) {
        distinctPointsSet.add(loc.nome_local);
        if (loc.categoria === 'VEICULO') {
          vehiclesWithStockSet.add(loc.nome_local);
        }
      }

      allBreakdowns.push(breakdown);
    }

    const totalSkus = products.length;
    const percentualMultiLocal = totalSkus > 0 ? Number(((skusMultiLocalCount / totalSkus) * 100).toFixed(1)) : 0;

    const summary: StockLocationsOverviewSummary = {
      total_skus: totalSkus,
      total_unidades_estoque: totalUnidadesGlobal,
      skus_multi_local: skusMultiLocalCount,
      percentual_multi_local: percentualMultiLocal,
      total_em_depositos_fixos: totalDepositosGlobal,
      total_em_veiculos: totalVeiculosGlobal,
      total_em_separacao_operacional: totalSeparacaoGlobal,
      total_pontos_armazenagem: distinctPointsSet.size,
      veiculos_com_estoque_count: vehiclesWithStockSet.size,
    };

    // Aplicar Filtros
    let filtered = [...allBreakdowns];

    if (filters?.search && filters.search.trim()) {
      const q = filters.search.trim().toLowerCase();
      filtered = filtered.filter(p => 
        p.nome.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.codigo_barras && p.codigo_barras.toLowerCase().includes(q)) ||
        p.locais.some(l => 
          l.nome_local.toLowerCase().includes(q) ||
          l.tipo_detalhe.toLowerCase().includes(q) ||
          (l.vehicle_placa && l.vehicle_placa.toLowerCase().includes(q))
        )
      );
    }

    if (filters?.warehouse_id && filters.warehouse_id !== 'all') {
      filtered = filtered.filter(p => 
        p.locais.some(l => l.warehouse_id === filters.warehouse_id)
      );
    }

    if (filters?.category_filter && filters.category_filter !== 'TODOS') {
      switch (filters.category_filter) {
        case 'MULTI_LOCAL':
          filtered = filtered.filter(p => p.locais_count > 1);
          break;
        case 'EM_VEICULO':
          filtered = filtered.filter(p => p.total_em_veiculos > 0);
          break;
        case 'EM_SEPARACAO':
          filtered = filtered.filter(p => p.total_em_separacao > 0);
          break;
        case 'DEPOSITO_UNICO':
          filtered = filtered.filter(p => p.locais_count <= 1);
          break;
      }
    }

    // Ordenação
    const sort = filters?.sort || 'total_desc';
    if (sort === 'total_desc') {
      filtered.sort((a, b) => b.estoque_total - a.estoque_total);
    } else if (sort === 'locais_desc') {
      filtered.sort((a, b) => b.locais_count - a.locais_count);
    } else if (sort === 'veiculo_desc') {
      filtered.sort((a, b) => b.total_em_veiculos - a.total_em_veiculos);
    } else if (sort === 'nome_asc') {
      filtered.sort((a, b) => a.nome.localeCompare(b.nome));
    }

    return {
      summary,
      products: filtered,
    };
  }
}
