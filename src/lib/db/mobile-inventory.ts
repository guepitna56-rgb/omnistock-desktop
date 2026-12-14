import { 
  DatabaseSchema, 
  InventoryItem, 
  InventoryDivergenceReason, 
  INVENTORY_REASON_LABELS,
  INVENTORY_REASON_DETAILS,
  StockMovement, 
  WarehouseLocation,
  DamageRecord,
  AuditLog
} from './types';
import { Database } from './database';

export interface MobileCountResult {
  success: boolean;
  product_id: string;
  product_nome: string;
  sku: string;
  codigo_barras?: string;
  unidade: string;
  warehouse_id: string;
  warehouse_nome: string;
  location_id: string;
  location_codigo: string;
  quantidade_sistema: number;
  quantidade_contada: number;
  divergencia: number;
  houve_divergencia: boolean;
  motivo_divergencia?: InventoryDivergenceReason;
  motivo_label?: string;
  observacao?: string;
  movimento_id?: string;
  mensagem: string;
  contado_em: string;
}

export class MobileInventoryService {
  private static getDb(): DatabaseSchema {
    return Database.getDbInstance();
  }

  private static saveDb(): void {
    Database.saveDbInstance();
  }

  /**
   * Busca um produto por ID, SKU ou Código de Barras e retorna seu saldo atual no sistema
   */
  static getProductForMobileCount(orgId: string, identifier: string, warehouseId?: string) {
    const db = this.getDb();
    const cleanId = identifier.trim().toLowerCase();

    const product = db.products.find(p => 
      p.organization_id === orgId && 
      (p.id === identifier || 
       p.sku.toLowerCase() === cleanId || 
       (p.codigo_barras && p.codigo_barras.toLowerCase() === cleanId) ||
       p.nome.toLowerCase().includes(cleanId))
    );

    if (!product) {
      return null;
    }

    // Identificar depósito alvo
    let wh = warehouseId 
      ? db.warehouses.find(w => w.organization_id === orgId && w.id === warehouseId && w.status === 'ATIVO')
      : db.warehouses.find(w => w.organization_id === orgId && w.status === 'ATIVO');

    if (!wh) {
      wh = {
        id: `wh-${Date.now()}`,
        organization_id: orgId,
        nome: 'Galpão Principal',
        codigo: 'GALPAO-01',
        tipo_deposito: 'FISICO',
        status: 'ATIVO',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      db.warehouses.push(wh);
    }

    // Identificar localização ativa
    let loc = db.warehouse_locations.find(
      l => l.organization_id === orgId && l.warehouse_id === wh.id && l.status === 'ATIVO'
    );

    if (!loc) {
      loc = {
        id: `loc-${Date.now()}`,
        organization_id: orgId,
        warehouse_id: wh.id,
        codigo: 'A-01',
        nome: 'Área Padrão de Armazenagem',
        tipo: 'armazenagem',
        status: 'ATIVO',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      db.warehouse_locations.push(loc);
    }

    // Obter saldo atual consolidado do produto no depósito
    const balance = db.stock_balances.find(
      b => b.organization_id === orgId && b.product_id === product.id && b.warehouse_id === wh.id
    );

    const quantidadeSistema = balance ? balance.quantity : 0;

    // Buscar última contagem recente
    const lastItem = (db.inventory_items || [])
      .filter(i => i.organization_id === orgId && i.product_id === product.id && i.status_contagem === 'CONTADO')
      .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())[0];

    return {
      product: {
        id: product.id,
        nome: product.nome,
        sku: product.sku,
        codigo_barras: product.codigo_barras,
        unidade: product.unidade,
        custo: product.custo,
        preco_venda: product.preco_venda,
      },
      warehouse: {
        id: wh.id,
        nome: wh.nome,
        codigo: wh.codigo,
      },
      location: {
        id: loc.id,
        codigo: loc.codigo,
        nome: loc.nome,
      },
      quantidade_sistema: quantidadeSistema,
      ultima_contagem: lastItem ? {
        data: lastItem.contado_em || lastItem.updated_at,
        quantidade_contada: lastItem.quantidade_contada,
        diferenca: lastItem.diferenca,
        motivo: lastItem.motivo_divergencia,
        motivo_label: lastItem.motivo_divergencia ? INVENTORY_REASON_LABELS[lastItem.motivo_divergencia] : undefined,
        contado_por: lastItem.contado_por_nome
      } : null
    };
  }

  /**
   * Registra a contagem de inventário pelo celular com cálculo imediato de divergência
   * e gravação automática no histórico auditável
   */
  static recordQuickMobileCount(params: {
    organization_id: string;
    product_id: string;
    quantidade_contada: number;
    warehouse_id?: string;
    location_id?: string;
    session_id?: string;
    motivo_divergencia?: InventoryDivergenceReason;
    observacao?: string;
    user_id: string;
    user_nome: string;
  }): MobileCountResult {
    const db = this.getDb();
    const orgId = params.organization_id;

    const product = db.products.find(p => p.organization_id === orgId && p.id === params.product_id);
    if (!product) {
      throw new Error('Produto não encontrado');
    }

    const quantidadeContada = Number(params.quantidade_contada);
    if (isNaN(quantidadeContada) || quantidadeContada < 0) {
      throw new Error('Quantidade contada inválida. Informe um valor maior ou igual a zero.');
    }

    // Identificar depósito
    let wh = params.warehouse_id 
      ? db.warehouses.find(w => w.organization_id === orgId && w.id === params.warehouse_id && w.status === 'ATIVO')
      : db.warehouses.find(w => w.organization_id === orgId && w.status === 'ATIVO');

    if (!wh) {
      wh = {
        id: `wh-${Date.now()}`,
        organization_id: orgId,
        nome: 'Galpão Principal',
        codigo: 'GALPAO-01',
        tipo_deposito: 'FISICO',
        status: 'ATIVO',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      db.warehouses.push(wh);
    }

    // Identificar localização
    let finalLocationId = '';
    const loc = params.location_id 
      ? db.warehouse_locations.find(l => l.id === params.location_id && l.organization_id === orgId && l.status === 'ATIVO')
      : undefined;

    if (loc) {
      finalLocationId = loc.id;
    } else {
      const existingLoc = db.warehouse_locations.find(
        l => l.organization_id === orgId && l.warehouse_id === wh.id && l.status === 'ATIVO'
      );
      if (existingLoc) {
        finalLocationId = existingLoc.id;
      } else {
        const newLocation: WarehouseLocation = {
          id: `loc-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          organization_id: orgId,
          warehouse_id: wh.id,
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

    const locObj = db.warehouse_locations.find(l => l.id === finalLocationId);
    const locationCodigo = locObj ? locObj.codigo : 'A-01';

    // Obter saldo atual no sistema
    let balance = db.stock_balances.find(
      b => b.organization_id === orgId && b.product_id === product.id && b.warehouse_id === wh.id
    );

    const quantidadeSistema = balance ? balance.quantity : 0;
    const divergencia = quantidadeContada - quantidadeSistema;
    const houveDivergencia = divergencia !== 0;

    const motivo = houveDivergencia 
      ? (params.motivo_divergencia || 'NAO_IDENTIFICADO')
      : undefined;

    const motivoLabel = motivo ? INVENTORY_REASON_LABELS[motivo] : undefined;
    const nowIso = new Date().toISOString();
    let movimentoId: string | undefined = undefined;

    // Se houve divergência, gera imediatamente a movimentação formal auditável de ajuste
    if (houveDivergencia) {
      const labelDesc = motivoLabel || 'Ajuste de Inventário';
      const obsTexto = params.observacao 
        ? `${params.observacao} (Contagem Mobile por ${params.user_nome})`
        : `Contagem mobile confirmada por ${params.user_nome}. Motivo: ${labelDesc}. Sistema: ${quantidadeSistema}, Contado: ${quantidadeContada}`;

      const mov = Database.recordStockMovement({
        organization_id: orgId,
        product_id: product.id,
        warehouse_id: wh.id,
        location_id: finalLocationId,
        tipo: 'INVENTARIO',
        quantidade: divergencia, // Ex: -3 ou +5
        motivo: `Inventário Mobile: ${labelDesc} (Divergência: ${divergencia > 0 ? '+' : ''}${divergencia} ${product.unidade})`,
        observacao: obsTexto,
        referencia: `INV-MOB-${Date.now()}`,
        user_id: params.user_id,
        user_nome: params.user_nome,
      });

      movimentoId = mov.id;

      // Se o motivo for AVARIA e a quantidade reduziu, registra também em damage_records
      if (motivo === 'AVARIA' && divergencia < 0) {
        if (!db.damage_records) db.damage_records = [];
        db.damage_records.push({
          id: `dam-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          organization_id: orgId,
          product_id: product.id,
          product_nome: product.nome,
          sku: product.sku,
          warehouse_id: wh.id,
          warehouse_nome: wh.nome,
          location_id: finalLocationId,
          location_codigo: locationCodigo,
          quantidade: Math.abs(divergencia),
          motivo: 'Avaria constatada em conferência de inventário mobile',
          observacao: params.observacao,
          user_id: params.user_id,
          user_nome: params.user_nome,
          created_at: nowIso,
        });
      }
    } else {
      // Quando não há divergência, garante que o saldo do balance está coerente
      if (balance) {
        balance.updated_at = nowIso;
      }
    }

    // Atualiza ou insere o item de inventário para a sessão
    if (!db.inventory_items) db.inventory_items = [];

    const sessionId = params.session_id || 'inventario-mobile-continuo';

    let invItem = db.inventory_items.find(
      i => i.organization_id === orgId && i.product_id === product.id && i.session_id === sessionId
    );

    if (invItem) {
      invItem.quantidade_sistema = quantidadeSistema;
      invItem.quantidade_contada = quantidadeContada;
      invItem.diferenca = divergencia;
      invItem.motivo_divergencia = motivo;
      invItem.observacao = params.observacao;
      invItem.status_contagem = 'CONTADO';
      invItem.contado_por_id = params.user_id;
      invItem.contado_por_nome = params.user_nome;
      invItem.contado_em = nowIso;
      invItem.ajuste_movimento_id = movimentoId;
      invItem.updated_at = nowIso;
    } else {
      db.inventory_items.push({
        id: `invit-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        session_id: sessionId,
        organization_id: orgId,
        product_id: product.id,
        warehouse_id: wh.id,
        location_id: finalLocationId,
        quantidade_sistema: quantidadeSistema,
        quantidade_contada: quantidadeContada,
        diferenca: divergencia,
        motivo_divergencia: motivo,
        observacao: params.observacao,
        status_contagem: 'CONTADO',
        contado_por_id: params.user_id,
        contado_por_nome: params.user_nome,
        contado_em: nowIso,
        ajuste_movimento_id: movimentoId,
        updated_at: nowIso,
      });
    }

    // Registra no Audit Log Global
    Database.logAudit({
      organization_id: orgId,
      user_id: params.user_id,
      user_nome: params.user_nome,
      acao: houveDivergencia ? 'AJUSTE' : 'CONFERENCIA',
      entidade: 'INVENTARIO',
      entidade_id: product.id,
      detalhes: houveDivergencia 
        ? `Inventário Mobile: ${product.nome} (SKU: ${product.sku}) ajustado de ${quantidadeSistema} para ${quantidadeContada} ${product.unidade} (Divergência: ${divergencia}). Motivo: ${motivoLabel}.`
        : `Inventário Mobile: ${product.nome} (SKU: ${product.sku}) conferido com 100% de precisão (Saldo: ${quantidadeContada} ${product.unidade}).`,
    });

    this.saveDb();

    const mensagem = houveDivergencia
      ? `Contagem registrada! Divergência de ${divergencia > 0 ? '+' : ''}${divergencia} ${product.unidade} ajustada no estoque com motivo "${motivoLabel}". Histórico auditável gerado com sucesso.`
      : `Contagem perfeita! Saldo físico de ${quantidadeContada} ${product.unidade} confere 100% com o sistema.`;

    return {
      success: true,
      product_id: product.id,
      product_nome: product.nome,
      sku: product.sku,
      codigo_barras: product.codigo_barras,
      unidade: product.unidade,
      warehouse_id: wh.id,
      warehouse_nome: wh.nome,
      location_id: finalLocationId,
      location_codigo: locationCodigo,
      quantidade_sistema: quantidadeSistema,
      quantidade_contada: quantidadeContada,
      divergencia,
      houve_divergencia: houveDivergencia,
      motivo_divergencia: motivo,
      motivo_label: motivoLabel,
      observacao: params.observacao,
      movimento_id: movimentoId,
      mensagem,
      contado_em: nowIso
    };
  }

  /**
   * Retorna histórico recente de contagens mobile feitas na distribuidora
   */
  static getRecentMobileCounts(orgId: string, limit = 20) {
    const db = this.getDb();
    const items = (db.inventory_items || [])
      .filter(i => i.organization_id === orgId && i.status_contagem === 'CONTADO' && i.contado_em)
      .sort((a, b) => new Date(b.contado_em || b.updated_at).getTime() - new Date(a.contado_em || a.updated_at).getTime())
      .slice(0, limit);

    return items.map(item => {
      const product = db.products.find(p => p.id === item.product_id);
      const wh = db.warehouses.find(w => w.id === item.warehouse_id);
      const loc = db.warehouse_locations.find(l => l.id === item.location_id);

      return {
        id: item.id,
        product_id: item.product_id,
        product_nome: product ? product.nome : 'Produto não identificado',
        sku: product ? product.sku : 'N/A',
        unidade: product ? product.unidade : 'UN',
        warehouse_nome: wh ? wh.nome : 'Galpão',
        location_codigo: loc ? loc.codigo : 'A-01',
        quantidade_sistema: item.quantidade_sistema,
        quantidade_contada: item.quantidade_contada ?? 0,
        diferenca: item.diferenca ?? 0,
        motivo_divergencia: item.motivo_divergencia,
        motivo_label: item.motivo_divergencia ? INVENTORY_REASON_LABELS[item.motivo_divergencia] : undefined,
        observacao: item.observacao,
        contado_por_nome: item.contado_por_nome || 'Operador',
        contado_em: item.contado_em || item.updated_at,
        ajuste_movimento_id: item.ajuste_movimento_id
      };
    });
  }
}
