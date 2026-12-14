import { 
  DatabaseSchema, 
  StockReliabilityItem, 
  StockReliabilitySummary, 
  InventorySession, 
  InventoryItem, 
  StockMovement,
  DivergenceType,
  ReliabilityStatus,
  WarehouseLocation
} from './types';
import { Database } from './database';

export class StockReliabilityService {
  private static getDb(): DatabaseSchema {
    return Database.getDbInstance();
  }

  private static saveDb(): void {
    Database.saveDbInstance();
  }

  /**
   * Calcula as métricas consolidadas e o extrato de confiabilidade de cada item do estoque
   */
  static getStockReliabilityData(
    orgId: string,
    filters?: {
      search?: string;
      status?: string;
      sort?: string;
    }
  ): { summary: StockReliabilitySummary; items: StockReliabilityItem[] } {
    const db = this.getDb();
    const products = (db.products || []).filter(p => p.organization_id === orgId && p.status === 'ATIVO');
    const categories = (db.categories || []).filter(c => c.organization_id === orgId);
    const balances = (db.stock_balances || []).filter(b => b.organization_id === orgId);
    const movements = (db.stock_movements || []).filter(m => m.organization_id === orgId);
    const inventoryItems = (db.inventory_items || []).filter(i => i.organization_id === orgId);
    const warehouses = (db.warehouses || []).filter(w => w.organization_id === orgId);
    const locations = (db.warehouse_locations || []).filter(l => l.organization_id === orgId);

    const now = new Date();
    const dayMs = 24 * 60 * 60 * 1000;

    // 1. Mapear contagens mais recentes por produto
    // Agrupa por produto pegando o item de contagem mais recente com quantidade_contada definida
    const latestCountByProduct: { [productId: string]: InventoryItem } = {};
    for (const it of inventoryItems) {
      if (it.quantidade_contada !== undefined && it.quantidade_contada !== null) {
        const existing = latestCountByProduct[it.product_id];
        if (!existing || new Date(it.updated_at) > new Date(existing.updated_at)) {
          latestCountByProduct[it.product_id] = it;
        }
      }
    }

    // 2. Mapear última movimentação por produto
    const latestMovementByProduct: { [productId: string]: StockMovement } = {};
    for (const mov of movements) {
      const existing = latestMovementByProduct[mov.product_id];
      if (!existing || new Date(mov.created_at) > new Date(existing.created_at)) {
        latestMovementByProduct[mov.product_id] = mov;
      }
    }

    // 3. Processar cada produto
    const allProcessedItems: StockReliabilityItem[] = [];

    let totalEstoqueSistemaValor = 0;
    let totalValorFaltas = 0;
    let totalValorSobras = 0;
    let countConferidos = 0;
    let countDivergentes = 0;
    let countConciliados = 0;
    let countPendentes = 0;

    for (const prod of products) {
      const cat = categories.find(c => c.id === prod.categoria_id);
      const prodBalances = balances.filter(b => b.product_id === prod.id);
      const estoqueSistema = prodBalances.reduce((acc, b) => acc + b.quantity, 0);

      // Depósito e localização com maior saldo (ou padrão)
      const primaryBal = prodBalances.sort((a, b) => b.quantity - a.quantity)[0];
      const primaryWh = primaryBal ? warehouses.find(w => w.id === primaryBal.warehouse_id) : warehouses[0];
      const primaryLoc = primaryBal ? locations.find(l => l.id === primaryBal.location_id) : undefined;

      const lastCount = latestCountByProduct[prod.id];
      const lastMov = latestMovementByProduct[prod.id];

      let estoqueContado: number | null = null;
      let divergencia = 0;
      let divergenciaTipo: DivergenceType = 'SEM_CONTAGEM';
      let statusConfiabilidade: ReliabilityStatus = 'PENDENTE_CONFERENCIA';
      let diasSemContagem = 999;
      let ultimaContagemData: string | undefined = undefined;

      if (lastCount && lastCount.quantidade_contada !== undefined) {
        estoqueContado = lastCount.quantidade_contada;
        ultimaContagemData = lastCount.updated_at;
        diasSemContagem = Math.max(0, Math.floor((now.getTime() - new Date(lastCount.updated_at).getTime()) / dayMs));

        divergencia = estoqueContado - estoqueSistema;
        if (divergencia === 0) {
          divergenciaTipo = 'ZERADA';
          statusConfiabilidade = 'CONCILIADO';
          countConciliados++;
        } else if (divergencia < 0) {
          divergenciaTipo = 'FALTA';
          statusConfiabilidade = 'DIVERGENTE';
          countDivergentes++;
          totalValorFaltas += Math.abs(divergencia) * prod.custo;
        } else {
          divergenciaTipo = 'SOBRA';
          statusConfiabilidade = 'DIVERGENTE';
          countDivergentes++;
          totalValorSobras += divergencia * prod.custo;
        }
        countConferidos++;
      } else {
        countPendentes++;
      }

      // Se foi contado há mais de 30 dias, entra também no radar de atenção periódica
      if (diasSemContagem > 30 && statusConfiabilidade === 'CONCILIADO') {
        // Permanece conciliado mas entra em pendência de recontagem preventiva
        countPendentes++;
      }

      const impactoFinanceiro = Math.abs(divergencia) * prod.custo;
      totalEstoqueSistemaValor += estoqueSistema * prod.custo;

      const item: StockReliabilityItem = {
        product_id: prod.id,
        sku: prod.sku,
        codigo_barras: prod.codigo_barras,
        nome: prod.nome,
        categoria_nome: cat?.nome || 'Geral',
        unidade: prod.unidade || 'UN',
        custo: prod.custo || 0,
        preco_venda: prod.preco_venda || 0,
        estoque_sistema: estoqueSistema,
        estoque_contado: estoqueContado,
        divergencia,
        divergencia_tipo: divergenciaTipo,
        impacto_financeiro: impactoFinanceiro,
        status_confiabilidade: statusConfiabilidade,
        ultima_contagem_data: ultimaContagemData,
        dias_sem_contagem: diasSemContagem,
        sessao_inventario_id: lastCount?.session_id,
        ultima_movimentacao_data: lastMov?.created_at,
        ultima_movimentacao_tipo: lastMov?.tipo,
        ultima_movimentacao_quantidade: lastMov?.quantidade,
        ultima_movimentacao_usuario: lastMov?.user_nome || (lastMov ? 'Sistema' : undefined),
        ultima_movimentacao_motivo: lastMov?.motivo || (lastMov?.observacao ? lastMov.observacao : undefined),
        warehouse_id: primaryWh?.id,
        warehouse_nome: primaryWh?.nome,
        location_id: primaryLoc?.id,
        location_codigo: primaryLoc?.codigo,
      };

      allProcessedItems.push(item);
    }

    // 4. Calcular Precisão Atual (%)
    // Se temos itens conferidos: (conciliados / conferidos) * 100
    // Se nenhum conferido ainda: 0% ou baseado no total
    let precisaoAtualPercent = 100;
    if (countConferidos > 0) {
      precisaoAtualPercent = Number(((countConciliados / countConferidos) * 100).toFixed(1));
    } else if (products.length > 0) {
      precisaoAtualPercent = 0; // ainda sem nenhuma contagem
    }

    // Top divergências para destaque rápido
    const topDivergencias = [...allProcessedItems]
      .filter(i => i.divergencia !== 0 && i.estoque_contado !== null)
      .sort((a, b) => Math.abs(b.divergencia) - Math.abs(a.divergencia))
      .slice(0, 5);

    // Alerta em destaque conforme especificação do usuário
    let alertaDestaque = 'Estoque 100% conciliado e sincronizado';
    const totalPrecisaConferencia = countDivergentes + countPendentes;
    if (countDivergentes > 0) {
      alertaDestaque = `⚠ ${countDivergentes} produto${countDivergentes > 1 ? 's' : ''} com divergência identificada precisam de conferência`;
    } else if (countPendentes > 0) {
      alertaDestaque = `⚠ ${countPendentes} produto${countPendentes > 1 ? 's' : ''} precisam de conferência periódica no armazém`;
    }

    const summary: StockReliabilitySummary = {
      produtos_cadastrados: products.length,
      produtos_conferidos: countConferidos,
      produtos_divergentes: countDivergentes,
      produtos_conciliados: countConciliados,
      produtos_pendentes_conferencia: countPendentes,
      precisao_atual_percent: precisaoAtualPercent,
      valor_total_estoque_sistema: totalEstoqueSistemaValor,
      valor_faltas_em_risco: totalValorFaltas,
      valor_sobras_descontroladas: totalValorSobras,
      alerta_destaque: alertaDestaque,
      top_divergencias: topDivergencias,
    };

    // 5. Aplicar Filtros da Requisição
    let filteredItems = [...allProcessedItems];

    if (filters?.search && filters.search.trim()) {
      const q = filters.search.trim().toLowerCase();
      filteredItems = filteredItems.filter(i => 
        i.nome.toLowerCase().includes(q) ||
        i.sku.toLowerCase().includes(q) ||
        (i.codigo_barras && i.codigo_barras.toLowerCase().includes(q)) ||
        i.categoria_nome.toLowerCase().includes(q)
      );
    }

    if (filters?.status && filters.status !== 'TODOS') {
      switch (filters.status) {
        case 'DIVERGENTES':
          filteredItems = filteredItems.filter(i => i.status_confiabilidade === 'DIVERGENTE');
          break;
        case 'FALTA':
          filteredItems = filteredItems.filter(i => i.divergencia_tipo === 'FALTA');
          break;
        case 'SOBRA':
          filteredItems = filteredItems.filter(i => i.divergencia_tipo === 'SOBRA');
          break;
        case 'PENDENTES':
          filteredItems = filteredItems.filter(i => i.status_confiabilidade === 'PENDENTE_CONFERENCIA' || i.dias_sem_contagem > 30);
          break;
        case 'CONCILIADOS':
          filteredItems = filteredItems.filter(i => i.status_confiabilidade === 'CONCILIADO');
          break;
      }
    }

    // 6. Ordenação
    const sort = filters?.sort || 'divergencia_desc';
    if (sort === 'divergencia_desc') {
      filteredItems.sort((a, b) => Math.abs(b.divergencia) - Math.abs(a.divergencia));
    } else if (sort === 'impacto_desc') {
      filteredItems.sort((a, b) => b.impacto_financeiro - a.impacto_financeiro);
    } else if (sort === 'dias_desc') {
      filteredItems.sort((a, b) => b.dias_sem_contagem - a.dias_sem_contagem);
    } else if (sort === 'nome_asc') {
      filteredItems.sort((a, b) => a.nome.localeCompare(b.nome));
    }

    return {
      summary,
      items: filteredItems,
    };
  }

  /**
   * Conciliação Imediata com 1 Clique:
   * Ajusta o saldo físico no sistema para bater 100% com a contagem real,
   * gerando movimentação auditada e registrando no log com justificativa obrigatória.
   */
  static reconcileProductStock(
    orgId: string,
    params: {
      product_id: string;
      quantidade_real: number;
      motivo: string;
      user_id: string;
      user_nome: string;
      warehouse_id?: string;
      location_id?: string;
    }
  ): { success: boolean; diferenca: number; novo_saldo: number } {
    const db = this.getDb();
    const product = db.products.find(p => p.id === params.product_id && p.organization_id === orgId);
    if (!product) throw new Error('Produto não encontrado');

    let warehouseId = params.warehouse_id || db.warehouses.find(w => w.organization_id === orgId && w.status === 'ATIVO')?.id;
    if (!warehouseId) {
      let wh = db.warehouses.find(w => w.organization_id === orgId);
      if (!wh) {
        wh = Database.createWarehouse({
          organization_id: orgId,
          codigo: 'GALPAO-01',
          nome: 'Galpão Principal',
          status: 'ATIVO',
        }, { id: params.user_id, nome: params.user_nome });
      }
      warehouseId = wh.id;
    }

    // Localização padrão válida
    let finalLocationId: string = '';
    const loc = params.location_id ? db.warehouse_locations.find(l => l.id === params.location_id && l.organization_id === orgId && l.status === 'ATIVO') : undefined;
    if (loc) {
      finalLocationId = loc.id;
    } else {
      const existingLoc = db.warehouse_locations.find(l => l.organization_id === orgId && l.warehouse_id === warehouseId && l.status === 'ATIVO');
      if (existingLoc) {
        finalLocationId = existingLoc.id;
      } else {
        const newLocation: WarehouseLocation = {
          id: `loc-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          organization_id: orgId,
          warehouse_id: warehouseId,
          codigo: 'A-01',
          nome: 'Área Padrão de Armazenagem',
          tipo: 'armazenagem',
          status: 'ATIVO',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        };
        db.warehouse_locations.push(newLocation);
        finalLocationId = newLocation.id;
      }
    }

    // Obter saldo atual do produto na localização ou no depósito
    let balance = db.stock_balances.find(
      b => b.organization_id === orgId && b.product_id === params.product_id && b.warehouse_id === warehouseId
    );

    const saldoAnterior = balance ? balance.quantity : 0;
    const novaQuantidade = Number(params.quantidade_real);
    const diferenca = novaQuantidade - saldoAnterior;

    // Se houve diferença, grava movimentação formal de ajuste auditável
    if (diferenca !== 0) {
      Database.recordStockMovement({
        organization_id: orgId,
        product_id: params.product_id,
        warehouse_id: warehouseId,
        location_id: finalLocationId,
        tipo: 'INVENTARIO',
        quantidade: diferenca,
        motivo: `Conciliação via Central de Confiabilidade: ${params.motivo}`,
        observacao: `Saldo corrigido de ${saldoAnterior} para ${novaQuantidade} ${product.unidade}. Ajuste: ${diferenca > 0 ? '+' : ''}${diferenca}`,
        referencia: `CONCIL-${Date.now()}`,
        user_id: params.user_id,
        user_nome: params.user_nome,
      });
    }

    // Atualiza ou insere item de conferência recente para marcar como 100% auditado
    let invItem = (db.inventory_items || []).find(
      i => i.organization_id === orgId && i.product_id === params.product_id
    );

    const nowIso = new Date().toISOString();
    if (invItem) {
      invItem.quantidade_sistema = novaQuantidade;
      invItem.quantidade_contada = novaQuantidade;
      invItem.diferenca = 0;
      invItem.status_contagem = 'CONTADO';
      invItem.updated_at = nowIso;
    } else {
      if (!db.inventory_items) db.inventory_items = [];
      db.inventory_items.push({
        id: `invit-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        session_id: 'conciliacao-direta',
        organization_id: orgId,
        product_id: params.product_id,
        warehouse_id: warehouseId,
        location_id: finalLocationId,
        quantidade_sistema: novaQuantidade,
        quantidade_contada: novaQuantidade,
        diferenca: 0,
        status_contagem: 'CONTADO',
        updated_at: nowIso,
      });
    }

    Database.logAudit({
      organization_id: orgId,
      user_id: params.user_id,
      user_nome: params.user_nome,
      acao: 'AJUSTE',
      entidade: 'INVENTARIO',
      entidade_id: params.product_id,
      detalhes: `Conciliação de confiabilidade: Produto ${product.nome} (SKU: ${product.sku}) ajustado para ${novaQuantidade} unidades. Motivo: ${params.motivo}`,
    });

    this.saveDb();

    return {
      success: true,
      diferenca,
      novo_saldo: novaQuantidade,
    };
  }

  /**
   * Gera uma Missão de Recontagem / Inventário Cíclico direcionada:
   * Cria uma sessão de contagem em lote contendo exatamente os produtos com divergência
   * para que a equipe de armazém possa abrir o coletor móvel (/operador) e bipar na hora!
   */
  static createRecheckMission(
    orgId: string,
    params: {
      product_ids?: string[];
      warehouse_id?: string;
      nome?: string;
      user_id: string;
      user_nome: string;
    }
  ): { session: InventorySession; total_itens_incluidos: number } {
    const db = this.getDb();
    const warehouseId = params.warehouse_id || db.warehouses.find(w => w.organization_id === orgId)?.id;
    if (!warehouseId) throw new Error('Nenhum depósito cadastrado para criar a missão de contagem');

    // Se produtos específicos não forem passados, seleciona todos os divergentes ou pendentes
    let targetProductIds = params.product_ids;
    if (!targetProductIds || targetProductIds.length === 0) {
      const reliability = this.getStockReliabilityData(orgId);
      targetProductIds = reliability.items
        .filter(i => i.status_confiabilidade === 'DIVERGENTE' || i.status_confiabilidade === 'PENDENTE_CONFERENCIA')
        .map(i => i.product_id);
    }

    if (!targetProductIds || targetProductIds.length === 0) {
      // Se ainda vazio, pega os primeiros produtos do depósito
      targetProductIds = db.products.filter(p => p.organization_id === orgId).map(p => p.id);
    }

    const sessionNome = params.nome || `Missão Confiabilidade — Recontagem (${new Date().toLocaleDateString('pt-BR')})`;

    // Cria a sessão de inventário através do método oficial da Database
    const result = Database.createInventorySession({
      organization_id: orgId,
      nome: sessionNome,
      warehouse_id: warehouseId,
      responsavel_id: params.user_id,
      responsavel_nome: params.user_nome,
      tipo: 'PARCIAL',
      observacao: 'Missão gerada automaticamente a partir da Central de Confiabilidade do Estoque para sanar divergências.',
    });

    return {
      session: result.session,
      total_itens_incluidos: result.itemsCount,
    };
  }
}
