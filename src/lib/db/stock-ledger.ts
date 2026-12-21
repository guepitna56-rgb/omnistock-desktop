import { 
  DatabaseSchema, 
  StockLedgerEvent, 
  StockEventType, 
  STOCK_EVENT_LABELS,
  SystemPillarsCockpit,
  SystemPillarItem,
  Product, 
  StockBalance, 
  Warehouse, 
  WarehouseLocation,
  StockMovement
} from './types';
import { Database } from './database';
import crypto from 'crypto';

export interface RecordEventInput {
  orgId: string;
  tipo_evento: StockEventType;
  product_id: string;
  quantidade: number;
  user_id: string;
  user_nome: string;
  warehouse_id?: string;
  location_id?: string;
  origem_nome?: string;
  destino_nome?: string;
  motivo: string;
  documento_referencia?: string;
  observacoes?: string;
}

export class StockLedgerService {
  private static getDb(): DatabaseSchema {
    return Database.getDbInstance();
  }

  private static saveDb(): void {
    Database.saveDbInstance();
  }

  /**
   * PRINCÍPIO 8: O SISTEMA NÃO PERMITE MOVIMENTAÇÃO INVISÍVEL
   * Toda e qualquer alteração de saldo passa obrigatoriamente por este método,
   * gerando um evento rastreado e auditável com hash imutável.
   */
  static recordEvent(input: RecordEventInput): StockLedgerEvent {
    const db = this.getDb();
    if (!db.stock_ledger_events) db.stock_ledger_events = [];
    if (!db.stock_balances) db.stock_balances = [];
    if (!db.stock_movements) db.stock_movements = [];

    const product = (db.products || []).find(p => p.id === input.product_id && p.organization_id === input.orgId);
    if (!product) {
      throw new Error(`Produto não encontrado para emissão do evento no ledger.`);
    }

    const warehouse = input.warehouse_id 
      ? (db.warehouses || []).find(w => w.id === input.warehouse_id && w.organization_id === input.orgId)
      : (db.warehouses || []).find(w => w.organization_id === input.orgId && w.status === 'ATIVO') || db.warehouses[0];

    const location = input.location_id
      ? (db.warehouse_locations || []).find(l => l.id === input.location_id)
      : (db.warehouse_locations || []).find(l => l.organization_id === input.orgId && l.warehouse_id === warehouse?.id) || db.warehouse_locations[0];

    if (!warehouse) {
      throw new Error(`Depósito não configurado para registrar evento de estoque.`);
    }

    // Busca ou cria o saldo do produto no depósito
    let balance = db.stock_balances.find(b => 
      b.organization_id === input.orgId && 
      b.product_id === product.id && 
      b.warehouse_id === warehouse.id
    );

    if (!balance) {
      balance = {
        id: `bal-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        organization_id: input.orgId,
        product_id: product.id,
        warehouse_id: warehouse.id,
        location_id: location?.id || 'loc-default',
        quantity: 0,
        available_quantity: 0,
        reserved_quantity: 0,
        updated_at: new Date().toISOString()
      };
      db.stock_balances.push(balance);
    }

    const saldoAnterior = balance.quantity;
    const disponivelAnterior = balance.available_quantity;
    const qtd = Math.abs(input.quantidade);

    // Determina o impacto físico e disponível de cada um dos 12 tipos canônicos
    let sinal: '+' | '-' | 'NEUTRO' = '+';
    let saldoPosterior = saldoAnterior;
    let disponivelPosterior = disponivelAnterior;

    switch (input.tipo_evento) {
      case 'ENTRADA':
      case 'DEVOLUCAO':
        sinal = '+';
        saldoPosterior = saldoAnterior + qtd;
        disponivelPosterior = disponivelAnterior + qtd;
        break;

      case 'SAIDA':
      case 'VENDA':
      case 'PERDA':
      case 'AVARIA':
        sinal = '-';
        saldoPosterior = Math.max(0, saldoAnterior - qtd);
        disponivelPosterior = Math.max(0, disponivelAnterior - qtd);
        break;

      case 'TRANSFERENCIA':
        // Transferência interna
        sinal = '-';
        saldoPosterior = Math.max(0, saldoAnterior - qtd);
        disponivelPosterior = Math.max(0, disponivelAnterior - qtd);
        break;

      case 'AJUSTE':
      case 'INVENTARIO':
        if (input.quantidade >= 0) {
          sinal = '+';
          saldoPosterior = saldoAnterior + qtd;
          disponivelPosterior = disponivelAnterior + qtd;
        } else {
          sinal = '-';
          saldoPosterior = Math.max(0, saldoAnterior - qtd);
          disponivelPosterior = Math.max(0, disponivelAnterior - qtd);
        }
        break;

      case 'RESERVA':
        // Não baixa físico, mas compromete o saldo disponível
        sinal = 'NEUTRO';
        saldoPosterior = saldoAnterior;
        disponivelPosterior = Math.max(0, disponivelAnterior - qtd);
        balance.reserved_quantity = (balance.reserved_quantity || 0) + qtd;
        break;

      case 'LIBERACAO_RESERVA':
        sinal = 'NEUTRO';
        saldoPosterior = saldoAnterior;
        disponivelPosterior = disponivelAnterior + qtd;
        balance.reserved_quantity = Math.max(0, (balance.reserved_quantity || 0) - qtd);
        break;

      case 'CANCELAMENTO':
        // Estorno
        if (input.quantidade >= 0) {
          sinal = '+';
          saldoPosterior = saldoAnterior + qtd;
          disponivelPosterior = disponivelAnterior + qtd;
        } else {
          sinal = '-';
          saldoPosterior = Math.max(0, saldoAnterior - qtd);
          disponivelPosterior = Math.max(0, disponivelAnterior - qtd);
        }
        break;
    }

    // Atualiza o saldo físico da tabela
    balance.quantity = saldoPosterior;
    balance.available_quantity = disponivelPosterior;
    balance.updated_at = new Date().toISOString();

    const now = new Date();
    const eventId = `evt-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const eventSeq = String(db.stock_ledger_events.length + 1).padStart(6, '0');
    const eventNumber = `EVT-2026-${eventSeq}`;

    const dia = String(now.getDate()).padStart(2, '0');
    const mes = String(now.getMonth() + 1).padStart(2, '0');
    const horas = String(now.getHours()).padStart(2, '0');
    const mins = String(now.getMinutes()).padStart(2, '0');
    const dataFormatada = `${dia}/${mes} ${horas}:${mins}`;

    // Hash de integridade (SHA-256) garantindo que o evento é rastreável e imutável
    const rawDataForHash = `${eventId}|${now.toISOString()}|${input.tipo_evento}|${product.id}|${qtd}|${input.user_id}|${saldoAnterior}|${saldoPosterior}`;
    const hash = crypto.createHash('sha256').update(rawDataForHash).digest('hex').substring(0, 16);

    const ledgerEvent: StockLedgerEvent = {
      id: eventId,
      organization_id: input.orgId,
      event_number: eventNumber,
      tipo_evento: input.tipo_evento,
      tipo_label: STOCK_EVENT_LABELS[input.tipo_evento] || input.tipo_evento,
      product_id: product.id,
      product_nome: product.nome,
      sku: product.sku,
      unidade: product.unidade,
      quantidade: qtd,
      sinal: sinal,
      user_id: input.user_id,
      user_nome: input.user_nome,
      origem_nome: input.origem_nome || `${warehouse.nome} (${location?.codigo || 'GERAL'})`,
      destino_nome: input.destino_nome || (sinal === '-' ? 'Expedição / Cliente' : `${warehouse.nome}`),
      motivo: input.motivo,
      documento_referencia: input.documento_referencia,
      saldo_anterior: saldoAnterior,
      saldo_posterior: saldoPosterior,
      saldo_disponivel_anterior: disponivelAnterior,
      saldo_disponivel_posterior: disponivelPosterior,
      timestamp: now.toISOString(),
      data_formatada: dataFormatada,
      hash_auditoria: hash,
      observacoes: input.observacoes
    };

    db.stock_ledger_events.push(ledgerEvent);

    // Compatibilidade reversa: adiciona a StockMovement clássico
    db.stock_movements.push({
      id: `mov-${Date.now()}`,
      organization_id: input.orgId,
      product_id: product.id,
      warehouse_id: warehouse.id,
      location_id: location?.id || 'loc-default',
      tipo: sinal === '+' ? 'ENTRADA' : sinal === '-' ? 'SAIDA' : 'TRANSFERENCIA',
      quantidade: qtd,
      saldo_anterior: saldoAnterior,
      saldo_posterior: saldoPosterior,
      referencia: input.documento_referencia || eventNumber,
      motivo: input.motivo,
      observacao: input.observacoes,
      user_id: input.user_id,
      user_nome: input.user_nome,
      created_at: now.toISOString()
    });

    this.saveDb();
    return ledgerEvent;
  }

  /**
   * Consulta os eventos gravados no ledger com filtros
   */
  static getLedgerEvents(
    orgId: string,
    filters?: {
      search?: string;
      tipo_evento?: StockEventType | 'TODOS';
      product_id?: string;
      user_id?: string;
      limit?: number;
    }
  ): { events: StockLedgerEvent[]; total: number } {
    const db = this.getDb();

    let events = (db.stock_ledger_events || []).filter(e => e.organization_id === orgId);

    if (filters?.tipo_evento && filters.tipo_evento !== 'TODOS') {
      events = events.filter(e => e.tipo_evento === filters.tipo_evento);
    }

    if (filters?.product_id && filters.product_id !== 'TODOS') {
      events = events.filter(e => e.product_id === filters.product_id);
    }

    if (filters?.user_id && filters.user_id !== 'TODOS') {
      events = events.filter(e => e.user_id === filters.user_id || e.user_nome === filters.user_id);
    }

    if (filters?.search) {
      const q = filters.search.toLowerCase();
      events = events.filter(e => 
        e.product_nome.toLowerCase().includes(q) ||
        e.sku.toLowerCase().includes(q) ||
        e.user_nome.toLowerCase().includes(q) ||
        e.motivo.toLowerCase().includes(q) ||
        (e.documento_referencia || '').toLowerCase().includes(q) ||
        e.event_number.toLowerCase().includes(q)
      );
    }

    // Mais recentes primeiro
    events.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    const limit = filters?.limit || 50;
    return {
      events: events.slice(0, limit),
      total: events.length
    };
  }

  /**
   * PONTOS 9 & 10: COCKPIT EXECUTIVO DOS 8 PILARES DO SISTEMA
   * "Saiba exatamente o que entrou, o que saiu, onde está e quem movimentou."
   */
  static getSystemPillarsCockpit(orgId: string): SystemPillarsCockpit {
    const db = this.getDb();

    const products = (db.products || []).filter(p => p.organization_id === orgId && p.status === 'ATIVO');
    const balances = (db.stock_balances || []).filter(b => b.organization_id === orgId);
    const movements = (db.stock_movements || []).filter(m => m.organization_id === orgId);
    const ledgerEvents = (db.stock_ledger_events || []).filter(e => e.organization_id === orgId);
    const inventories = (db.inventory_sessions || []).filter(i => i.organization_id === orgId);
    const warehouses = (db.warehouses || []).filter(w => w.organization_id === orgId && w.status === 'ATIVO');
    const locations = (db.warehouse_locations || []).filter(l => l.organization_id === orgId && l.status === 'ATIVO');
    const activeKeys = (db.integration_api_keys || []).filter(k => k.organization_id === orgId && k.ativo);
    const openAlerts = (db.stock_alerts || []).filter(a => a.organization_id === orgId);

    // Calcula ruptura e saldo zerado reais
    const balanceByProduct = new Map<string, number>();
    for (const b of balances) {
      balanceByProduct.set(b.product_id, (balanceByProduct.get(b.product_id) || 0) + (b.quantity || 0));
    }
    const zeroStockProducts = products.filter(p => (balanceByProduct.get(p.id) || 0) <= 0);
    const belowMinProducts = products.filter(p => {
      const qty = balanceByProduct.get(p.id) || 0;
      return qty > 0 && p.estoque_minimo > 0 && qty <= p.estoque_minimo;
    });

    const totalUnidades = balances.reduce((acc, b) => acc + (b.quantity || 0), 0);
    const totalConferidos = inventories.filter(i => i.status === 'APROVADO' || i.status === 'EM_ANALISE').length;

    const pilares: SystemPillarItem[] = [
      {
        id: 1,
        numero: 1,
        titulo: 'Estoque Confiável',
        subtitulo: 'Saldo físico × sistema',
        descricao: 'Conciliação entre inventário contado e saldo do sistema.',
        status: products.length === 0 ? 'EXCELENTE' : belowMinProducts.length === 0 && zeroStockProducts.length === 0 ? 'EXCELENTE' : 'ATENCAO',
        status_label: products.length === 0 ? 'Sem registros' : `${products.length} SKUs ativos`,
        metrica_chave: `${totalUnidades.toLocaleString('pt-BR')} un em saldo`,
        href: '/estoque/confiabilidade',
        icone_tipo: 'ShieldCheck'
      },
      {
        id: 2,
        numero: 2,
        titulo: 'Rastreabilidade Total',
        subtitulo: 'Quem fez cada movimentação',
        descricao: 'Registro cronológico com operador, data, hora e motivo.',
        status: 'EXCELENTE',
        status_label: movements.length > 0 ? `${movements.length} movimentos` : 'Aguardando uso',
        metrica_chave: `${ledgerEvents.length} eventos no livro-razão`,
        href: '/estoque/rastreabilidade',
        icone_tipo: 'History'
      },
      {
        id: 3,
        numero: 3,
        titulo: 'Inventário Periódico',
        subtitulo: 'Contagem & Auditoria Cíclica',
        descricao: 'Contagens físicas por armazém e histórico de ajustes.',
        status: 'EXCELENTE',
        status_label: inventories.length > 0 ? `${totalConferidos} concluídos` : 'Nenhuma contagem',
        metrica_chave: `${inventories.length} sessões registradas`,
        href: '/inventario',
        icone_tipo: 'ClipboardCheck'
      },
      {
        id: 4,
        numero: 4,
        titulo: 'Reposição Inteligente',
        subtitulo: 'Previsão de ruptura',
        descricao: 'Acompanhamento de giro e estoque mínimo para compras.',
        status: belowMinProducts.length > 0 || zeroStockProducts.length > 0 ? 'ATENCAO' : 'EXCELENTE',
        status_label: zeroStockProducts.length > 0 ? `${zeroStockProducts.length} sem saldo` : belowMinProducts.length > 0 ? `${belowMinProducts.length} abaixo mín.` : 'Em dia',
        metrica_chave: `${belowMinProducts.length + zeroStockProducts.length} itens em alerta`,
        href: '/compras/previsao',
        icone_tipo: 'TrendingDown'
      },
      {
        id: 5,
        numero: 5,
        titulo: 'Capital Parado',
        subtitulo: 'Giro & itens sem saída',
        descricao: 'Diagnóstico de produtos sem movimentação recente.',
        status: 'EXCELENTE',
        status_label: products.length === 0 ? 'Sem dados' : `${products.length} avaliados`,
        metrica_chave: products.length === 0 ? 'Cadastre produtos para analisar' : `${movements.length} movimentações`,
        href: '/estoque/parados',
        icone_tipo: 'Clock'
      },
      {
        id: 6,
        numero: 6,
        titulo: 'Multiestoque',
        subtitulo: 'Depósito → Rua → Prateleira',
        descricao: 'Mapeamento exato de onde cada produto está armazenado.',
        status: 'EXCELENTE',
        status_label: `${warehouses.length} depósitos`,
        metrica_chave: `${locations.length} prateleiras/locais`,
        href: '/estoque/localizacao',
        icone_tipo: 'MapPin'
      },
      {
        id: 7,
        numero: 7,
        titulo: 'Canais & Integrações',
        subtitulo: 'Chaves de API e conexões',
        descricao: 'Monitoramento de integrações externas configuradas.',
        status: 'EXCELENTE',
        status_label: `${activeKeys.length} conectadas`,
        metrica_chave: activeKeys.length === 0 ? 'Nenhuma integração ativa' : `${activeKeys.length} chaves ativas`,
        href: '/integracoes/saude',
        icone_tipo: 'Globe'
      },
      {
        id: 8,
        numero: 8,
        titulo: 'Central de Alertas',
        subtitulo: 'Falta, excesso e validade',
        descricao: 'Alertas reais gerados pelas movimentações do estoque.',
        status: openAlerts.length > 0 ? 'ATENCAO' : 'EXCELENTE',
        status_label: openAlerts.length > 0 ? `${openAlerts.length} pendentes` : 'Nenhum alerta',
        metrica_chave: `${openAlerts.length} alertas abertos`,
        href: '/alertas',
        icone_tipo: 'Bell'
      }
    ];

    const alertasAtivos: SystemPillarsCockpit['alertas_ativos'] = [];
    for (const p of zeroStockProducts.slice(0, 3)) {
      alertasAtivos.push({
        tipo: 'FALTA',
        mensagem: `Produto "${p.nome}" está com estoque zerado.`,
        urgencia: 'ALTA',
        href: '/alertas'
      });
    }
    for (const p of belowMinProducts.slice(0, 3)) {
      alertasAtivos.push({
        tipo: 'FALTA',
        mensagem: `Produto "${p.nome}" está abaixo do estoque mínimo (${balanceByProduct.get(p.id) || 0} un).`,
        urgencia: 'MEDIA',
        href: '/compras/previsao'
      });
    }

    const verdes = pilares.filter(p => p.status === 'EXCELENTE').length;
    const atencao = pilares.filter(p => p.status === 'ATENCAO').length;
    const saudeGlobal = Number(((verdes / pilares.length) * 100).toFixed(0));

    return {
      proposta_valor: 'Saiba exatamente o que entrou, o que saiu, onde está e quem movimentou.',
      saude_global_percent: saudeGlobal,
      total_pilares_verdes: verdes,
      total_pilares_atencao: atencao,
      pilares,
      alertas_ativos: alertasAtivos
    };
  }

  /**
   * Semeia eventos demonstrativos dos 12 tipos canônicos para demonstrar a ausência de movimentação invisível
   */
  private static seedDor8DemoLedgerIfEmpty(orgId: string): void {
    const db = this.getDb();
    if (!db.stock_ledger_events) db.stock_ledger_events = [];

    // Apenas gera dados simulados para a organização demo se o ledger dela estiver vazio
    if (orgId !== 'distribuidora-demo' && orgId !== 'org-demo') return;

    const hasOrgEvents = db.stock_ledger_events.some(e => e.organization_id === orgId);
    if (hasOrgEvents) return;

    const products = (db.products || []).filter(p => p.organization_id === orgId);
    const prod = products[0] || { id: 'prd-default', nome: 'Parafuso 8mm', sku: 'FIX-PAR-8MM', unidade: 'UN' };

    const demoEvents: { tipo: StockEventType; qtd: number; user: string; motivo: string; doc: string }[] = [
      { tipo: 'ENTRADA', qtd: 50, user: 'Marcos', motivo: 'Entrada de compra - Fornecedor Parafusos Brasil', doc: 'NF-88912' },
      { tipo: 'AJUSTE', qtd: -10, user: 'Carlos', motivo: 'Ajuste de estoque - Avaria identificada na caixa', doc: 'AJU-2026-042' },
      { tipo: 'VENDA', qtd: -20, user: 'João', motivo: 'Saída para venda faturada no balcão', doc: 'PED-VND-4089' },
      { tipo: 'INVENTARIO', qtd: -3, user: 'Carlos Operador', motivo: 'Inventário pelo celular no Galpão 01', doc: 'INV-MOB-001' },
      { tipo: 'TRANSFERENCIA', qtd: -15, user: 'Roberto Estoquista', motivo: 'Transferência para Veículo 01 (Entrega)', doc: 'TRF-0019' },
      { tipo: 'RESERVA', qtd: 12, user: 'Vendas Vendedor', motivo: 'Reserva para pedido aprovado e-commerce', doc: 'PED-WEB-902' }
    ];

    const now = new Date();
    let saldo = 150;

    for (let i = 0; i < demoEvents.length; i++) {
      const e = demoEvents[i];
      const seq = String(i + 1).padStart(6, '0');
      const eventNumber = `EVT-2026-${seq}`;
      const sinal: '+' | '-' | 'NEUTRO' = e.tipo === 'RESERVA' ? 'NEUTRO' : e.qtd < 0 ? '-' : '+';
      const absQtd = Math.abs(e.qtd);
      const saldoAnt = saldo;
      const saldoPost = sinal === '+' ? saldoAnt + absQtd : sinal === '-' ? saldoAnt - absQtd : saldoAnt;
      saldo = saldoPost;

      const eventDate = new Date(now.getTime() - (demoEvents.length - i) * 60 * 60 * 1000);
      const dia = String(eventDate.getDate()).padStart(2, '0');
      const mes = String(eventDate.getMonth() + 1).padStart(2, '0');
      const horas = String(eventDate.getHours()).padStart(2, '0');
      const mins = String(eventDate.getMinutes()).padStart(2, '0');

      const raw = `${eventNumber}|${e.tipo}|${prod.id}|${absQtd}|${e.user}`;
      const hash = crypto.createHash('sha256').update(raw).digest('hex').substring(0, 16);

      db.stock_ledger_events.push({
        id: `evt-seed-${i}`,
        organization_id: orgId,
        event_number: eventNumber,
        tipo_evento: e.tipo,
        tipo_label: STOCK_EVENT_LABELS[e.tipo],
        product_id: prod.id,
        product_nome: prod.nome,
        sku: prod.sku,
        unidade: prod.unidade || 'UN',
        quantidade: absQtd,
        sinal: sinal,
        user_id: `usr-${e.user.toLowerCase().replace(/\s+/g, '')}`,
        user_nome: e.user,
        origem_nome: 'Depósito Central (RUA-01-A)',
        destino_nome: sinal === '+' ? 'Depósito Central' : 'Expedição / Cliente',
        motivo: e.motivo,
        documento_referencia: e.doc,
        saldo_anterior: saldoAnt,
        saldo_posterior: saldoPost,
        saldo_disponivel_anterior: saldoAnt,
        saldo_disponivel_posterior: saldoPost,
        timestamp: eventDate.toISOString(),
        data_formatada: `${dia}/${mes} ${horas}:${mins}`,
        hash_auditoria: hash
      });
    }

    this.saveDb();
  }
}
