import { 
  PaymentTerm,
  PaymentTermType,
  AccountReceivable,
  ReceivableStatus,
  ReceivablePayment,
  PaymentMethodType,
  AccountPayable,
  PayableStatus,
  PayablePayment,
  FinancialCategory,
  FinancialCategoryType,
  CostCenter,
  Expense,
  ExpenseStatus,
  SalesCommissionRule,
  CommissionBasis,
  SalesCommission,
  CommissionStatus,
  ProductCostHistory,
  SalesOrder,
  PurchaseOrder,
  Customer,
  Supplier,
  User,
  Product
} from './types';
import { Database } from './database';

// Helper para obter data de hoje no formato YYYY-MM-DD
export function getTodayDateString(): string {
  return new Date().toISOString().substring(0, 10);
}

// Helper para adicionar dias a uma data YYYY-MM-DD
export function addDaysToDate(dateStr: string, days: number): string {
  const d = new Date(dateStr + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().substring(0, 10);
}

export class FinancialService {
  // --------------------------------------------------------------------------
  // 1. CONDIÇÕES DE PAGAMENTO (PAYMENT TERMS)
  // --------------------------------------------------------------------------
  static getPaymentTerms(orgId: string): PaymentTerm[] {
    const db = (Database as any).getDbInstance();
    return (db.payment_terms || []).filter((t: PaymentTerm) => t.organization_id === orgId);
  }

  static getPaymentTermById(orgId: string, id: string): PaymentTerm | undefined {
    const db = (Database as any).getDbInstance();
    return (db.payment_terms || []).find((t: PaymentTerm) => t.organization_id === orgId && t.id === id);
  }

  static createPaymentTerm(
    orgId: string, 
    data: Omit<PaymentTerm, 'id' | 'organization_id' | 'created_at' | 'updated_at'>, 
    userId: string
  ): PaymentTerm {
    if (!data.name || !data.name.trim()) {
      throw new Error('O nome da condição de pagamento é obrigatório');
    }
    const installments = Number(data.installments) || 1;
    if (installments < 1) {
      throw new Error('A quantidade de parcelas deve ser de no mínimo 1');
    }
    const intervalDays = Number(data.interval_days) >= 0 ? Number(data.interval_days) : 30;
    const firstDueDays = Number(data.first_due_days) >= 0 ? Number(data.first_due_days) : 0;

    const db = (Database as any).getDbInstance();
    const now = new Date().toISOString();
    const id = `term-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

    const newTerm: PaymentTerm = {
      id,
      organization_id: orgId,
      name: data.name.trim(),
      description: data.description?.trim(),
      type: data.type || (installments === 1 && firstDueDays === 0 ? 'A_VISTA' : 'PARCELADO'),
      installments,
      interval_days: intervalDays,
      first_due_days: firstDueDays,
      active: data.active !== undefined ? data.active : true,
      created_at: now,
      updated_at: now,
    };

    if (!db.payment_terms) db.payment_terms = [];
    db.payment_terms.push(newTerm);
    (Database as any).saveDbInstance();

    const author = Database.getUserById(userId) || { id: userId, nome: 'Operador' };
    Database.logAudit({
      organization_id: orgId,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'CRIACAO',
      entidade: 'CONDICAO_PAGAMENTO',
      entidade_id: id,
      detalhes: `Condição de pagamento criada: "${newTerm.name}" (${newTerm.installments}x)`,
    });

    return newTerm;
  }

  static updatePaymentTerm(
    orgId: string, 
    id: string, 
    data: Partial<PaymentTerm>, 
    userId: string
  ): PaymentTerm {
    const db = (Database as any).getDbInstance();
    const term = (db.payment_terms || []).find((t: PaymentTerm) => t.organization_id === orgId && t.id === id);
    if (!term) throw new Error('Condição de pagamento não encontrada');

    if (data.name !== undefined) term.name = data.name.trim();
    if (data.description !== undefined) term.description = data.description?.trim();
    if (data.type !== undefined) term.type = data.type;
    if (data.installments !== undefined) term.installments = Number(data.installments);
    if (data.interval_days !== undefined) term.interval_days = Number(data.interval_days);
    if (data.first_due_days !== undefined) term.first_due_days = Number(data.first_due_days);
    if (data.active !== undefined) term.active = data.active;
    term.updated_at = new Date().toISOString();

    (Database as any).saveDbInstance();

    const author = Database.getUserById(userId) || { id: userId, nome: 'Operador' };
    Database.logAudit({
      organization_id: orgId,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'EDICAO',
      entidade: 'CONDICAO_PAGAMENTO',
      entidade_id: id,
      detalhes: `Condição de pagamento "${term.name}" atualizada`,
    });

    return term;
  }

  static disablePaymentTerm(orgId: string, id: string, userId: string): PaymentTerm {
    return this.updatePaymentTerm(orgId, id, { active: false }, userId);
  }

  static calculateInstallments(
    totalAmount: number, 
    paymentTerm: PaymentTerm, 
    baseDate?: string
  ): Array<{ installment_number: number; amount: number; due_date: string }> {
    const installmentsCount = Math.max(1, paymentTerm.installments || 1);
    const start = baseDate || getTodayDateString();
    
    // Divisão com arredondamento preciso para centavos
    const baseInstallmentAmount = Math.floor((totalAmount / installmentsCount) * 100) / 100;
    const remainder = Math.round((totalAmount - (baseInstallmentAmount * installmentsCount)) * 100) / 100;

    const result: Array<{ installment_number: number; amount: number; due_date: string }> = [];

    for (let i = 1; i <= installmentsCount; i++) {
      // Diferença de centavos fica na primeira parcela para somar exatamente totalAmount
      const amount = i === 1 ? Math.round((baseInstallmentAmount + remainder) * 100) / 100 : baseInstallmentAmount;
      const daysToAdd = (paymentTerm.first_due_days || 0) + ((i - 1) * (paymentTerm.interval_days || 30));
      const dueDate = addDaysToDate(start, daysToAdd);

      result.push({
        installment_number: i,
        amount,
        due_date: dueDate,
      });
    }

    return result;
  }

  // --------------------------------------------------------------------------
  // 2. CONTAS A RECEBER (ACCOUNTS RECEIVABLE)
  // --------------------------------------------------------------------------
  static generateReceivableNumber(orgId: string): string {
    const db = (Database as any).getDbInstance();
    const count = (db.accounts_receivable || []).filter((r: AccountReceivable) => r.organization_id === orgId).length + 1;
    return `REC-${count.toString().padStart(6, '0')}`;
  }

  static getAccountsReceivable(
    orgId: string, 
    filters?: { status?: string; customerId?: string; salesOrderId?: string; startDate?: string; endDate?: string }
  ): any[] {
    const db = (Database as any).getDbInstance();
    const today = getTodayDateString();
    let list: AccountReceivable[] = (db.accounts_receivable || []).filter((r: AccountReceivable) => r.organization_id === orgId);

    // Ajuste dinâmico de status VENCIDA para contas abertas/parciais cuja data de vencimento passou
    for (const r of list) {
      if ((r.status === 'ABERTA' || r.status === 'PARCIAL') && r.due_date < today) {
        r.status = 'VENCIDA';
      }
    }

    if (filters?.status && filters.status !== 'TODOS') {
      list = list.filter((r) => r.status === filters.status);
    }
    if (filters?.customerId) {
      list = list.filter((r) => r.customer_id === filters.customerId);
    }
    if (filters?.salesOrderId) {
      list = list.filter((r) => r.sales_order_id === filters.salesOrderId);
    }
    if (filters?.startDate) {
      list = list.filter((r) => r.due_date >= filters.startDate!);
    }
    if (filters?.endDate) {
      list = list.filter((r) => r.due_date <= filters.endDate!);
    }

    return list.map((r) => {
      const customer = (db.customers || []).find((c: Customer) => c.organization_id === orgId && c.id === r.customer_id);
      const order = (db.sales_orders || []).find((o: SalesOrder) => o.organization_id === orgId && o.id === r.sales_order_id);
      return {
        ...r,
        customer_name: customer?.name || 'Cliente Desconhecido',
        customer_document: customer?.document || '',
        order_number: order?.order_number || '',
        balance_due: Math.max(0, Math.round((r.final_amount - r.received_amount) * 100) / 100),
      };
    });
  }

  static getAccountReceivableById(orgId: string, id: string): any | undefined {
    const db = (Database as any).getDbInstance();
    const today = getTodayDateString();
    const r = (db.accounts_receivable || []).find((x: AccountReceivable) => x.organization_id === orgId && x.id === id);
    if (!r) return undefined;

    if ((r.status === 'ABERTA' || r.status === 'PARCIAL') && r.due_date < today) {
      r.status = 'VENCIDA';
    }

    const customer = (db.customers || []).find((c: Customer) => c.organization_id === orgId && c.id === r.customer_id);
    const order = (db.sales_orders || []).find((o: SalesOrder) => o.organization_id === orgId && o.id === r.sales_order_id);
    const payments = (db.receivable_payments || []).filter((p: ReceivablePayment) => p.organization_id === orgId && p.account_receivable_id === r.id);

    return {
      ...r,
      customer,
      order,
      payments,
      balance_due: Math.max(0, Math.round((r.final_amount - r.received_amount) * 100) / 100),
    };
  }

  static createAccountReceivable(
    orgId: string,
    data: Omit<AccountReceivable, 'id' | 'organization_id' | 'created_at' | 'updated_at'>,
    userId: string
  ): AccountReceivable {
    const db = (Database as any).getDbInstance();
    const now = new Date().toISOString();
    const id = `ar-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const docNumber = data.document_number || this.generateReceivableNumber(orgId);

    const original = Number(data.original_amount) || 0;
    const discount = Number(data.discount_amount) || 0;
    const interest = Number(data.interest_amount) || 0;
    const fine = Number(data.fine_amount) || 0;
    const finalAmount = Math.round((original - discount + interest + fine) * 100) / 100;

    const newReceivable: AccountReceivable = {
      id,
      organization_id: orgId,
      customer_id: data.customer_id,
      sales_order_id: data.sales_order_id,
      installment_number: data.installment_number || 1,
      total_installments: data.total_installments || 1,
      document_number: docNumber,
      description: data.description || `Parcela ${data.installment_number || 1}/${data.total_installments || 1}`,
      original_amount: original,
      discount_amount: discount,
      interest_amount: interest,
      fine_amount: fine,
      final_amount: finalAmount,
      due_date: data.due_date || getTodayDateString(),
      status: data.status || 'ABERTA',
      payment_method: data.payment_method,
      received_amount: 0,
      notes: data.notes,
      idempotency_key: data.idempotency_key,
      created_at: now,
      updated_at: now,
    };

    if (!db.accounts_receivable) db.accounts_receivable = [];
    db.accounts_receivable.push(newReceivable);
    (Database as any).saveDbInstance();

    const author = Database.getUserById(userId) || { id: userId, nome: 'Operador' };
    Database.logAudit({
      organization_id: orgId,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'CRIACAO',
      entidade: 'CONTA_RECEBER',
      entidade_id: id,
      detalhes: `Conta a receber ${newReceivable.document_number} gerada no valor de R$ ${newReceivable.final_amount.toFixed(2)}`,
    });

    return newReceivable;
  }

  static generateReceivablesFromSalesOrder(
    orgId: string,
    orderId: string,
    userId: string,
    paymentTermId?: string
  ): AccountReceivable[] {
    const db = (Database as any).getDbInstance();
    const order = (db.sales_orders || []).find((o: SalesOrder) => o.organization_id === orgId && o.id === orderId);
    if (!order) throw new Error('Pedido de venda não encontrado');

    // IDEMPOTÊNCIA: Se já existem parcelas ativas para este pedido, retorna as existentes sem duplicar
    const existing = (db.accounts_receivable || []).filter(
      (r: AccountReceivable) => r.organization_id === orgId && r.sales_order_id === orderId && r.status !== 'CANCELADA'
    );
    if (existing.length > 0) {
      return existing;
    }

    // Identificar a condição de pagamento
    let term: PaymentTerm | undefined;
    if (paymentTermId) {
      term = this.getPaymentTermById(orgId, paymentTermId);
    }
    if (!term && order.payment_terms) {
      term = (db.payment_terms || []).find((t: PaymentTerm) => t.organization_id === orgId && (t.id === order.payment_terms || t.name === order.payment_terms));
    }
    if (!term) {
      // Condição padrão: À vista (1 parcela com vencimento na data do pedido)
      term = {
        id: 'term-default-avista',
        organization_id: orgId,
        name: 'À Vista',
        type: 'A_VISTA',
        installments: 1,
        interval_days: 0,
        first_due_days: 0,
        active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
    }

    const baseDate = order.order_date ? order.order_date.substring(0, 10) : getTodayDateString();
    const installmentsData = this.calculateInstallments(order.total, term, baseDate);
    const created: AccountReceivable[] = [];

    for (const inst of installmentsData) {
      const rec = this.createAccountReceivable(
        orgId,
        {
          customer_id: order.customer_id,
          sales_order_id: order.id,
          installment_number: inst.installment_number,
          total_installments: installmentsData.length,
          document_number: `${order.order_number}-${inst.installment_number}/${installmentsData.length}`,
          description: `Venda ${order.order_number} - Parcela ${inst.installment_number}/${installmentsData.length}`,
          original_amount: inst.amount,
          discount_amount: 0,
          interest_amount: 0,
          fine_amount: 0,
          final_amount: inst.amount,
          due_date: inst.due_date,
          status: 'ABERTA',
          payment_method: order.payment_method,
          received_amount: 0,
        },
        userId
      );
      created.push(rec);
    }

    return created;
  }

  static cancelAccountReceivable(orgId: string, id: string, reason: string, userId: string): AccountReceivable {
    const db = (Database as any).getDbInstance();
    const receivable = (db.accounts_receivable || []).find((r: AccountReceivable) => r.organization_id === orgId && r.id === id);
    if (!receivable) throw new Error('Conta a receber não encontrada');

    if (receivable.received_amount > 0) {
      throw new Error(`Não é possível cancelar uma conta com recebimentos registrados (R$ ${receivable.received_amount.toFixed(2)} recebido). Realize o estorno dos recebimentos antes de cancelar.`);
    }

    receivable.status = 'CANCELADA';
    receivable.notes = (receivable.notes ? receivable.notes + ' | ' : '') + `Cancelada: ${reason}`;
    receivable.updated_at = new Date().toISOString();
    (Database as any).saveDbInstance();

    const author = Database.getUserById(userId) || { id: userId, nome: 'Operador' };
    Database.logAudit({
      organization_id: orgId,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'CANCELAMENTO',
      entidade: 'CONTA_RECEBER',
      entidade_id: id,
      detalhes: `Conta a receber ${receivable.document_number} cancelada. Motivo: ${reason}`,
    });

    return receivable;
  }

  // --------------------------------------------------------------------------
  // 3. RECEBIMENTOS (RECEIVABLE PAYMENTS)
  // --------------------------------------------------------------------------
  static recordReceivablePayment(
    orgId: string,
    data: {
      account_receivable_id: string;
      amount: number;
      payment_method: PaymentMethodType;
      payment_date?: string;
      reference?: string;
      notes?: string;
      discount_amount?: number;
      interest_amount?: number;
      fine_amount?: number;
      idempotency_key?: string;
    },
    userId: string
  ): ReceivablePayment {
    const db = (Database as any).getDbInstance();
    
    // IDEMPOTÊNCIA: Verifica se chave já foi processada
    if (data.idempotency_key) {
      const existing = (db.receivable_payments || []).find(
        (p: ReceivablePayment) => p.organization_id === orgId && p.idempotency_key === data.idempotency_key
      );
      if (existing) return existing;
    }

    const paymentAmount = Math.round(Number(data.amount) * 100) / 100;
    if (isNaN(paymentAmount) || paymentAmount <= 0) {
      throw new Error('O valor do recebimento deve ser maior que zero');
    }

    const receivable = (db.accounts_receivable || []).find(
      (r: AccountReceivable) => r.organization_id === orgId && r.id === data.account_receivable_id
    );
    if (!receivable) throw new Error('Conta a receber não encontrada');

    if (receivable.status === 'PAGA') {
      throw new Error('Esta conta a receber já está totalmente liquidada');
    }
    if (receivable.status === 'CANCELADA') {
      throw new Error('Não é possível receber em uma conta cancelada');
    }

    // Aplicação de descontos, juros ou multas opcionais
    if (data.discount_amount && data.discount_amount > 0) {
      receivable.discount_amount = (receivable.discount_amount || 0) + data.discount_amount;
    }
    if (data.interest_amount && data.interest_amount > 0) {
      receivable.interest_amount = (receivable.interest_amount || 0) + data.interest_amount;
    }
    if (data.fine_amount && data.fine_amount > 0) {
      receivable.fine_amount = (receivable.fine_amount || 0) + data.fine_amount;
    }

    receivable.final_amount = Math.round(
      (receivable.original_amount - receivable.discount_amount + receivable.interest_amount + receivable.fine_amount) * 100
    ) / 100;

    const remainingDue = Math.round((receivable.final_amount - receivable.received_amount) * 100) / 100;
    if (paymentAmount > remainingDue) {
      throw new Error(
        `O valor do recebimento (R$ ${paymentAmount.toFixed(2)}) excede o saldo em aberto (R$ ${remainingDue.toFixed(2)})`
      );
    }

    const now = new Date().toISOString();
    const paymentId = `rpm-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const payDate = data.payment_date || getTodayDateString();

    const payment: ReceivablePayment = {
      id: paymentId,
      organization_id: orgId,
      account_receivable_id: receivable.id,
      amount: paymentAmount,
      payment_method: data.payment_method,
      payment_date: payDate,
      reference: data.reference,
      notes: data.notes,
      is_reversal: false,
      idempotency_key: data.idempotency_key,
      created_by: userId,
      created_at: now,
    };

    if (!db.receivable_payments) db.receivable_payments = [];
    db.receivable_payments.push(payment);

    // Atualiza saldo recebido da conta
    receivable.received_amount = Math.round((receivable.received_amount + paymentAmount) * 100) / 100;
    receivable.updated_at = now;

    if (receivable.received_amount >= receivable.final_amount) {
      receivable.status = 'PAGA';
      receivable.received_at = payDate;
    } else {
      receivable.status = 'PARCIAL';
    }

    (Database as any).saveDbInstance();

    const author = Database.getUserById(userId) || { id: userId, nome: 'Operador' };
    Database.logAudit({
      organization_id: orgId,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'RECEBIMENTO',
      entidade: 'RECEBIMENTO_FINANCEIRO',
      entidade_id: paymentId,
      detalhes: `Recebimento de R$ ${paymentAmount.toFixed(2)} registrado na conta ${receivable.document_number} (${data.payment_method})`,
    });

    // Se comissão do vendedor for vinculada ao recebimento, gera a parcela correspondente da comissão
    try {
      this.calculatePaymentCommission(orgId, receivable.id, paymentAmount, userId);
    } catch (e) {
      console.error('Erro ao calcular comissão sobre recebimento:', e);
    }

    return payment;
  }

  static reverseReceivablePayment(orgId: string, paymentId: string, reason: string, userId: string): ReceivablePayment {
    const db = (Database as any).getDbInstance();
    const original = (db.receivable_payments || []).find(
      (p: ReceivablePayment) => p.organization_id === orgId && p.id === paymentId
    );
    if (!original) throw new Error('Recebimento não encontrado');

    if (original.is_reversal) {
      throw new Error('Não é possível estornar um lançamento de estorno');
    }

    // Verificar se já foi estornado
    const alreadyReversed = (db.receivable_payments || []).some(
      (p: ReceivablePayment) => p.organization_id === orgId && p.reversal_of === paymentId
    );
    if (alreadyReversed) {
      throw new Error('Este recebimento já foi estornado anteriormente');
    }

    const receivable = (db.accounts_receivable || []).find(
      (r: AccountReceivable) => r.organization_id === orgId && r.id === original.account_receivable_id
    );
    if (!receivable) throw new Error('Conta a receber vinculada não encontrada');

    const now = new Date().toISOString();
    const reversalId = `rev-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

    const reversalPayment: ReceivablePayment = {
      id: reversalId,
      organization_id: orgId,
      account_receivable_id: receivable.id,
      amount: -original.amount,
      payment_method: original.payment_method,
      payment_date: getTodayDateString(),
      reference: `Estorno do pagamento ${original.id}`,
      notes: reason,
      is_reversal: true,
      reversal_of: original.id,
      reversal_reason: reason,
      created_by: userId,
      created_at: now,
    };

    db.receivable_payments.push(reversalPayment);

    // Deduz do recebido na conta
    receivable.received_amount = Math.max(0, Math.round((receivable.received_amount - original.amount) * 100) / 100);
    const today = getTodayDateString();
    if (receivable.received_amount === 0) {
      receivable.status = receivable.due_date < today ? 'VENCIDA' : 'ABERTA';
      receivable.received_at = undefined;
    } else {
      receivable.status = receivable.due_date < today ? 'VENCIDA' : 'PARCIAL';
    }
    receivable.updated_at = now;

    (Database as any).saveDbInstance();

    const author = Database.getUserById(userId) || { id: userId, nome: 'Operador' };
    Database.logAudit({
      organization_id: orgId,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'ESTORNO',
      entidade: 'ESTORNO',
      entidade_id: reversalId,
      detalhes: `Estorno de recebimento de R$ ${original.amount.toFixed(2)} da conta ${receivable.document_number}. Motivo: ${reason}`,
    });

    return reversalPayment;
  }

  // --------------------------------------------------------------------------
  // 4. CONTAS A PAGAR (ACCOUNTS PAYABLE)
  // --------------------------------------------------------------------------
  static generatePayableNumber(orgId: string): string {
    const db = (Database as any).getDbInstance();
    const count = (db.accounts_payable || []).filter((p: AccountPayable) => p.organization_id === orgId).length + 1;
    return `PAG-${count.toString().padStart(6, '0')}`;
  }

  static getAccountsPayable(
    orgId: string,
    filters?: { status?: string; supplierId?: string; purchaseOrderId?: string; costCenterId?: string; startDate?: string; endDate?: string }
  ): any[] {
    const db = (Database as any).getDbInstance();
    const today = getTodayDateString();
    let list: AccountPayable[] = (db.accounts_payable || []).filter((p: AccountPayable) => p.organization_id === orgId);

    // Ajuste dinâmico de status VENCIDA
    for (const p of list) {
      if ((p.status === 'ABERTA' || p.status === 'PARCIAL') && p.due_date < today) {
        p.status = 'VENCIDA';
      }
    }

    if (filters?.status && filters.status !== 'TODOS') {
      list = list.filter((p) => p.status === filters.status);
    }
    if (filters?.supplierId) {
      list = list.filter((p) => p.supplier_id === filters.supplierId);
    }
    if (filters?.purchaseOrderId) {
      list = list.filter((p) => p.purchase_order_id === filters.purchaseOrderId);
    }
    if (filters?.costCenterId) {
      list = list.filter((p) => p.cost_center_id === filters.costCenterId);
    }
    if (filters?.startDate) {
      list = list.filter((p) => p.due_date >= filters.startDate!);
    }
    if (filters?.endDate) {
      list = list.filter((p) => p.due_date <= filters.endDate!);
    }

    return list.map((p) => {
      const supplier = p.supplier_id ? (db.suppliers || []).find((s: Supplier) => s.organization_id === orgId && s.id === p.supplier_id) : undefined;
      const order = p.purchase_order_id ? (db.purchase_orders || []).find((po: PurchaseOrder) => po.organization_id === orgId && po.id === p.purchase_order_id) : undefined;
      const costCenter = p.cost_center_id ? (db.cost_centers || []).find((c: CostCenter) => c.organization_id === orgId && c.id === p.cost_center_id) : undefined;
      return {
        ...p,
        supplier_name: supplier?.razao_social || supplier?.nome_fantasia || 'Diversos',
        order_number: order?.order_number || '',
        cost_center_name: costCenter?.name || '',
        balance_due: Math.max(0, Math.round((p.final_amount - p.paid_amount) * 100) / 100),
      };
    });
  }

  static getAccountPayableById(orgId: string, id: string): any | undefined {
    const db = (Database as any).getDbInstance();
    const today = getTodayDateString();
    const p = (db.accounts_payable || []).find((x: AccountPayable) => x.organization_id === orgId && x.id === id);
    if (!p) return undefined;

    if ((p.status === 'ABERTA' || p.status === 'PARCIAL') && p.due_date < today) {
      p.status = 'VENCIDA';
    }

    const supplier = p.supplier_id ? (db.suppliers || []).find((s: Supplier) => s.organization_id === orgId && s.id === p.supplier_id) : undefined;
    const order = p.purchase_order_id ? (db.purchase_orders || []).find((po: PurchaseOrder) => po.organization_id === orgId && po.id === p.purchase_order_id) : undefined;
    const payments = (db.payable_payments || []).filter((pay: PayablePayment) => pay.organization_id === orgId && pay.account_payable_id === p.id);

    return {
      ...p,
      supplier,
      order,
      payments,
      balance_due: Math.max(0, Math.round((p.final_amount - p.paid_amount) * 100) / 100),
    };
  }

  static createAccountPayable(
    orgId: string,
    data: Omit<AccountPayable, 'id' | 'organization_id' | 'created_at' | 'updated_at'>,
    userId: string
  ): AccountPayable {
    const db = (Database as any).getDbInstance();
    const now = new Date().toISOString();
    const id = `ap-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const docNumber = data.document_number || this.generatePayableNumber(orgId);

    const original = Number(data.original_amount) || 0;
    const discount = Number(data.discount_amount) || 0;
    const interest = Number(data.interest_amount) || 0;
    const fine = Number(data.fine_amount) || 0;
    const finalAmount = Math.round((original - discount + interest + fine) * 100) / 100;

    const newPayable: AccountPayable = {
      id,
      organization_id: orgId,
      supplier_id: data.supplier_id,
      purchase_order_id: data.purchase_order_id,
      expense_id: data.expense_id,
      installment_number: data.installment_number || 1,
      total_installments: data.total_installments || 1,
      document_number: docNumber,
      description: data.description || `Parcela ${data.installment_number || 1}/${data.total_installments || 1}`,
      original_amount: original,
      discount_amount: discount,
      interest_amount: interest,
      fine_amount: fine,
      final_amount: finalAmount,
      due_date: data.due_date || getTodayDateString(),
      status: data.status || 'ABERTA',
      payment_method: data.payment_method,
      paid_amount: 0,
      notes: data.notes,
      cost_center_id: data.cost_center_id,
      financial_category_id: data.financial_category_id,
      idempotency_key: data.idempotency_key,
      created_at: now,
      updated_at: now,
    };

    if (!db.accounts_payable) db.accounts_payable = [];
    db.accounts_payable.push(newPayable);
    (Database as any).saveDbInstance();

    const author = Database.getUserById(userId) || { id: userId, nome: 'Operador' };
    Database.logAudit({
      organization_id: orgId,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'CRIACAO',
      entidade: 'CONTA_PAGAR',
      entidade_id: id,
      detalhes: `Conta a pagar ${newPayable.document_number} gerada no valor de R$ ${newPayable.final_amount.toFixed(2)}`,
    });

    return newPayable;
  }

  static generatePayablesFromPurchaseOrder(
    orgId: string,
    purchaseOrderId: string,
    userId: string,
    paymentTermId?: string
  ): AccountPayable[] {
    const db = (Database as any).getDbInstance();
    const po = (db.purchase_orders || []).find((p: PurchaseOrder) => p.organization_id === orgId && p.id === purchaseOrderId);
    if (!po) throw new Error('Pedido de compra não encontrado');

    // IDEMPOTÊNCIA: Evita duplicar parcelas
    const existing = (db.accounts_payable || []).filter(
      (p: AccountPayable) => p.organization_id === orgId && p.purchase_order_id === purchaseOrderId && p.status !== 'CANCELADA'
    );
    if (existing.length > 0) return existing;

    let term: PaymentTerm | undefined;
    if (paymentTermId) {
      term = this.getPaymentTermById(orgId, paymentTermId);
    }
    if (!term) {
      term = {
        id: 'term-po-default',
        organization_id: orgId,
        name: '30 Dias Padrão',
        type: 'PRAZO',
        installments: 1,
        interval_days: 0,
        first_due_days: 30,
        active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
    }

    const baseDate = po.order_date ? po.order_date.substring(0, 10) : getTodayDateString();
    const installmentsData = this.calculateInstallments(po.total, term, baseDate);
    const created: AccountPayable[] = [];

    for (const inst of installmentsData) {
      const payable = this.createAccountPayable(
        orgId,
        {
          supplier_id: po.supplier_id,
          purchase_order_id: po.id,
          installment_number: inst.installment_number,
          total_installments: installmentsData.length,
          document_number: `${po.order_number}-${inst.installment_number}/${installmentsData.length}`,
          description: `Compra ${po.order_number} - Parcela ${inst.installment_number}/${installmentsData.length}`,
          original_amount: inst.amount,
          discount_amount: 0,
          interest_amount: 0,
          fine_amount: 0,
          final_amount: inst.amount,
          due_date: inst.due_date,
          status: 'ABERTA',
          paid_amount: 0,
        },
        userId
      );
      created.push(payable);
    }

    return created;
  }

  static cancelAccountPayable(orgId: string, id: string, reason: string, userId: string): AccountPayable {
    const db = (Database as any).getDbInstance();
    const payable = (db.accounts_payable || []).find((p: AccountPayable) => p.organization_id === orgId && p.id === id);
    if (!payable) throw new Error('Conta a pagar não encontrada');

    if (payable.paid_amount > 0) {
      throw new Error(`Não é possível cancelar uma conta com pagamentos realizados (R$ ${payable.paid_amount.toFixed(2)} pago). Realize o estorno antes.`);
    }

    payable.status = 'CANCELADA';
    payable.notes = (payable.notes ? payable.notes + ' | ' : '') + `Cancelada: ${reason}`;
    payable.updated_at = new Date().toISOString();
    (Database as any).saveDbInstance();

    const author = Database.getUserById(userId) || { id: userId, nome: 'Operador' };
    Database.logAudit({
      organization_id: orgId,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'CANCELAMENTO',
      entidade: 'CONTA_PAGAR',
      entidade_id: id,
      detalhes: `Conta a pagar ${payable.document_number} cancelada. Motivo: ${reason}`,
    });

    return payable;
  }

  // --------------------------------------------------------------------------
  // 5. PAGAMENTOS DE CONTAS A PAGAR (PAYABLE PAYMENTS)
  // --------------------------------------------------------------------------
  static recordPayablePayment(
    orgId: string,
    data: {
      account_payable_id: string;
      amount: number;
      payment_method: PaymentMethodType;
      payment_date?: string;
      reference?: string;
      notes?: string;
      discount_amount?: number;
      interest_amount?: number;
      fine_amount?: number;
      idempotency_key?: string;
    },
    userId: string
  ): PayablePayment {
    const db = (Database as any).getDbInstance();

    if (data.idempotency_key) {
      const existing = (db.payable_payments || []).find(
        (p: PayablePayment) => p.organization_id === orgId && p.idempotency_key === data.idempotency_key
      );
      if (existing) return existing;
    }

    const paymentAmount = Math.round(Number(data.amount) * 100) / 100;
    if (isNaN(paymentAmount) || paymentAmount <= 0) {
      throw new Error('O valor do pagamento deve ser maior que zero');
    }

    const payable = (db.accounts_payable || []).find((p: AccountPayable) => p.organization_id === orgId && p.id === data.account_payable_id);
    if (!payable) throw new Error('Conta a pagar não encontrada');

    if (payable.status === 'PAGA') throw new Error('Esta conta a pagar já está totalmente quitada');
    if (payable.status === 'CANCELADA') throw new Error('Não é possível pagar uma conta cancelada');

    if (data.discount_amount && data.discount_amount > 0) payable.discount_amount = (payable.discount_amount || 0) + data.discount_amount;
    if (data.interest_amount && data.interest_amount > 0) payable.interest_amount = (payable.interest_amount || 0) + data.interest_amount;
    if (data.fine_amount && data.fine_amount > 0) payable.fine_amount = (payable.fine_amount || 0) + data.fine_amount;

    payable.final_amount = Math.round(
      (payable.original_amount - payable.discount_amount + payable.interest_amount + payable.fine_amount) * 100
    ) / 100;

    const remainingDue = Math.round((payable.final_amount - payable.paid_amount) * 100) / 100;
    if (paymentAmount > remainingDue) {
      throw new Error(
        `O valor do pagamento (R$ ${paymentAmount.toFixed(2)}) excede o saldo a pagar (R$ ${remainingDue.toFixed(2)})`
      );
    }

    const now = new Date().toISOString();
    const payId = `ppm-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const payDate = data.payment_date || getTodayDateString();

    const payment: PayablePayment = {
      id: payId,
      organization_id: orgId,
      account_payable_id: payable.id,
      amount: paymentAmount,
      payment_method: data.payment_method,
      payment_date: payDate,
      reference: data.reference,
      notes: data.notes,
      is_reversal: false,
      idempotency_key: data.idempotency_key,
      created_by: userId,
      created_at: now,
    };

    if (!db.payable_payments) db.payable_payments = [];
    db.payable_payments.push(payment);

    payable.paid_amount = Math.round((payable.paid_amount + paymentAmount) * 100) / 100;
    payable.updated_at = now;

    if (payable.paid_amount >= payable.final_amount) {
      payable.status = 'PAGA';
      payable.paid_at = payDate;
    } else {
      payable.status = 'PARCIAL';
    }

    (Database as any).saveDbInstance();

    const author = Database.getUserById(userId) || { id: userId, nome: 'Operador' };
    Database.logAudit({
      organization_id: orgId,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'PAGAMENTO',
      entidade: 'PAGAMENTO_FINANCEIRO',
      entidade_id: payId,
      detalhes: `Pagamento de R$ ${paymentAmount.toFixed(2)} efetuado para a conta ${payable.document_number} (${data.payment_method})`,
    });

    return payment;
  }

  static reversePayablePayment(orgId: string, paymentId: string, reason: string, userId: string): PayablePayment {
    const db = (Database as any).getDbInstance();
    const original = (db.payable_payments || []).find(
      (p: PayablePayment) => p.organization_id === orgId && p.id === paymentId
    );
    if (!original) throw new Error('Pagamento não encontrado');
    if (original.is_reversal) throw new Error('Não é possível estornar um estorno');

    const alreadyReversed = (db.payable_payments || []).some(
      (p: PayablePayment) => p.organization_id === orgId && p.reversal_of === paymentId
    );
    if (alreadyReversed) throw new Error('Este pagamento já foi estornado');

    const payable = (db.accounts_payable || []).find(
      (p: AccountPayable) => p.organization_id === orgId && p.id === original.account_payable_id
    );
    if (!payable) throw new Error('Conta a pagar vinculada não encontrada');

    const now = new Date().toISOString();
    const revId = `rev-p-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

    const revPayment: PayablePayment = {
      id: revId,
      organization_id: orgId,
      account_payable_id: payable.id,
      amount: -original.amount,
      payment_method: original.payment_method,
      payment_date: getTodayDateString(),
      reference: `Estorno do pagamento ${original.id}`,
      notes: reason,
      is_reversal: true,
      reversal_of: original.id,
      reversal_reason: reason,
      created_by: userId,
      created_at: now,
    };

    db.payable_payments.push(revPayment);

    payable.paid_amount = Math.max(0, Math.round((payable.paid_amount - original.amount) * 100) / 100);
    const today = getTodayDateString();
    if (payable.paid_amount === 0) {
      payable.status = payable.due_date < today ? 'VENCIDA' : 'ABERTA';
      payable.paid_at = undefined;
    } else {
      payable.status = payable.due_date < today ? 'VENCIDA' : 'PARCIAL';
    }
    payable.updated_at = now;

    (Database as any).saveDbInstance();

    const author = Database.getUserById(userId) || { id: userId, nome: 'Operador' };
    Database.logAudit({
      organization_id: orgId,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'ESTORNO',
      entidade: 'ESTORNO',
      entidade_id: revId,
      detalhes: `Estorno de pagamento de R$ ${original.amount.toFixed(2)} da conta ${payable.document_number}. Motivo: ${reason}`,
    });

    return revPayment;
  }

  // --------------------------------------------------------------------------
  // 6. DESPESAS OPERACIONAIS (EXPENSES)
  // --------------------------------------------------------------------------
  static getExpenses(
    orgId: string,
    filters?: { status?: string; categoryId?: string; costCenterId?: string; startDate?: string; endDate?: string }
  ): any[] {
    const db = (Database as any).getDbInstance();
    let list: Expense[] = (db.expenses || []).filter((e: Expense) => e.organization_id === orgId);

    if (filters?.status && filters.status !== 'TODOS') {
      list = list.filter((e) => e.status === filters.status);
    }
    if (filters?.categoryId) {
      list = list.filter((e) => e.financial_category_id === filters.categoryId);
    }
    if (filters?.costCenterId) {
      list = list.filter((e) => e.cost_center_id === filters.costCenterId);
    }
    if (filters?.startDate) {
      list = list.filter((e) => e.due_date >= filters.startDate!);
    }
    if (filters?.endDate) {
      list = list.filter((e) => e.due_date <= filters.endDate!);
    }

    return list.map((e) => {
      const cat = e.financial_category_id ? (db.financial_categories || []).find((c: FinancialCategory) => c.organization_id === orgId && c.id === e.financial_category_id) : undefined;
      const cc = e.cost_center_id ? (db.cost_centers || []).find((c: CostCenter) => c.organization_id === orgId && c.id === e.cost_center_id) : undefined;
      return {
        ...e,
        category_name: cat?.name || 'Sem Categoria',
        cost_center_name: cc?.name || 'Geral',
      };
    });
  }

  static getExpenseById(orgId: string, id: string): any | undefined {
    const db = (Database as any).getDbInstance();
    const e = (db.expenses || []).find((x: Expense) => x.organization_id === orgId && x.id === id);
    if (!e) return undefined;
    const cat = e.financial_category_id ? (db.financial_categories || []).find((c: FinancialCategory) => c.organization_id === orgId && c.id === e.financial_category_id) : undefined;
    const cc = e.cost_center_id ? (db.cost_centers || []).find((c: CostCenter) => c.organization_id === orgId && c.id === e.cost_center_id) : undefined;
    return { ...e, category: cat, cost_center: cc };
  }

  static createExpense(
    orgId: string,
    data: Omit<Expense, 'id' | 'organization_id' | 'created_at' | 'updated_at'>,
    userId: string
  ): Expense {
    if (!data.description || !data.description.trim()) {
      throw new Error('A descrição da despesa é obrigatória');
    }
    const amount = Number(data.amount);
    if (isNaN(amount) || amount <= 0) {
      throw new Error('O valor da despesa deve ser maior que zero');
    }

    const db = (Database as any).getDbInstance();
    const now = new Date().toISOString();
    const id = `exp-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

    const newExpense: Expense = {
      id,
      organization_id: orgId,
      financial_category_id: data.financial_category_id,
      cost_center_id: data.cost_center_id,
      description: data.description.trim(),
      amount: Math.round(amount * 100) / 100,
      due_date: data.due_date || getTodayDateString(),
      payment_date: data.payment_date,
      status: data.status || 'PENDENTE',
      payment_method: data.payment_method,
      recurring: !!data.recurring,
      recurrence_rule: data.recurrence_rule,
      notes: data.notes,
      created_by: userId,
      created_at: now,
      updated_at: now,
    };

    if (!db.expenses) db.expenses = [];
    db.expenses.push(newExpense);
    (Database as any).saveDbInstance();

    const author = Database.getUserById(userId) || { id: userId, nome: 'Operador' };
    Database.logAudit({
      organization_id: orgId,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'CRIACAO',
      entidade: 'DESPESA',
      entidade_id: id,
      detalhes: `Despesa operacional criada: "${newExpense.description}" - R$ ${newExpense.amount.toFixed(2)}`,
    });

    return newExpense;
  }

  static payExpense(
    orgId: string,
    expenseId: string,
    paymentMethod: PaymentMethodType,
    paymentDate: string,
    userId: string
  ): Expense {
    const db = (Database as any).getDbInstance();
    const expense = (db.expenses || []).find((e: Expense) => e.organization_id === orgId && e.id === expenseId);
    if (!expense) throw new Error('Despesa não encontrada');

    if (expense.status === 'PAGA') throw new Error('Despesa já se encontra paga');
    if (expense.status === 'CANCELADA') throw new Error('Despesa cancelada não pode ser paga');

    expense.status = 'PAGA';
    expense.payment_method = paymentMethod;
    expense.payment_date = paymentDate || getTodayDateString();
    expense.updated_at = new Date().toISOString();

    (Database as any).saveDbInstance();

    const author = Database.getUserById(userId) || { id: userId, nome: 'Operador' };
    Database.logAudit({
      organization_id: orgId,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'PAGAMENTO',
      entidade: 'DESPESA',
      entidade_id: expenseId,
      detalhes: `Despesa "${expense.description}" liquidada no valor de R$ ${expense.amount.toFixed(2)} (${paymentMethod})`,
    });

    return expense;
  }

  static cancelExpense(orgId: string, expenseId: string, reason: string, userId: string): Expense {
    const db = (Database as any).getDbInstance();
    const expense = (db.expenses || []).find((e: Expense) => e.organization_id === orgId && e.id === expenseId);
    if (!expense) throw new Error('Despesa não encontrada');

    if (expense.status === 'PAGA') {
      throw new Error('Não é possível cancelar uma despesa já paga diretamente.');
    }

    expense.status = 'CANCELADA';
    expense.notes = (expense.notes ? expense.notes + ' | ' : '') + `Cancelada: ${reason}`;
    expense.updated_at = new Date().toISOString();

    (Database as any).saveDbInstance();

    const author = Database.getUserById(userId) || { id: userId, nome: 'Operador' };
    Database.logAudit({
      organization_id: orgId,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'CANCELAMENTO',
      entidade: 'DESPESA',
      entidade_id: expenseId,
      detalhes: `Despesa "${expense.description}" cancelada. Motivo: ${reason}`,
    });

    return expense;
  }

  // --------------------------------------------------------------------------
  // 7. CATEGORIAS FINANCEIRAS & CENTROS DE CUSTO
  // --------------------------------------------------------------------------
  static getFinancialCategories(orgId: string): FinancialCategory[] {
    const db = (Database as any).getDbInstance();
    return (db.financial_categories || []).filter((c: FinancialCategory) => c.organization_id === orgId);
  }

  static createFinancialCategory(
    orgId: string,
    data: Omit<FinancialCategory, 'id' | 'organization_id' | 'created_at' | 'updated_at'>,
    userId: string
  ): FinancialCategory {
    if (!data.name || !data.name.trim()) throw new Error('O nome da categoria financeira é obrigatório');
    const db = (Database as any).getDbInstance();
    const now = new Date().toISOString();
    const id = `fcat-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

    const newCat: FinancialCategory = {
      id,
      organization_id: orgId,
      name: data.name.trim(),
      type: data.type || 'DESPESA',
      parent_id: data.parent_id,
      active: data.active !== undefined ? data.active : true,
      created_at: now,
      updated_at: now,
    };

    if (!db.financial_categories) db.financial_categories = [];
    db.financial_categories.push(newCat);
    (Database as any).saveDbInstance();

    return newCat;
  }

  static getCostCenters(orgId: string): CostCenter[] {
    const db = (Database as any).getDbInstance();
    return (db.cost_centers || []).filter((c: CostCenter) => c.organization_id === orgId);
  }

  static createCostCenter(
    orgId: string,
    data: Omit<CostCenter, 'id' | 'organization_id' | 'created_at' | 'updated_at'>,
    userId: string
  ): CostCenter {
    if (!data.name || !data.name.trim()) throw new Error('O nome do centro de custo é obrigatório');
    const db = (Database as any).getDbInstance();
    const now = new Date().toISOString();
    const id = `cc-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

    const newCC: CostCenter = {
      id,
      organization_id: orgId,
      name: data.name.trim(),
      code: data.code?.trim() || `CC-${(db.cost_centers || []).length + 1}`,
      description: data.description?.trim(),
      active: data.active !== undefined ? data.active : true,
      created_at: now,
      updated_at: now,
    };

    if (!db.cost_centers) db.cost_centers = [];
    db.cost_centers.push(newCC);
    (Database as any).saveDbInstance();

    return newCC;
  }

  // --------------------------------------------------------------------------
  // 8. COMISSÕES DE VENDEDORES (SALES COMMISSIONS)
  // --------------------------------------------------------------------------
  static getCommissionRules(orgId: string): SalesCommissionRule[] {
    const db = (Database as any).getDbInstance();
    return (db.sales_commission_rules || []).filter((r: SalesCommissionRule) => r.organization_id === orgId);
  }

  static createCommissionRule(
    orgId: string,
    data: Omit<SalesCommissionRule, 'id' | 'organization_id' | 'created_at' | 'updated_at'>,
    userId: string
  ): SalesCommissionRule {
    const db = (Database as any).getDbInstance();
    const percentage = Number(data.percentage);
    if (isNaN(percentage) || percentage < 0 || percentage > 100) {
      throw new Error('O percentual de comissão deve estar entre 0% e 100%');
    }

    // Desativa regra anterior do mesmo vendedor se existir
    if (!db.sales_commission_rules) db.sales_commission_rules = [];
    for (const r of db.sales_commission_rules) {
      if (r.organization_id === orgId && r.seller_id === data.seller_id) {
        r.active = false;
      }
    }

    const now = new Date().toISOString();
    const id = `crule-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

    const rule: SalesCommissionRule = {
      id,
      organization_id: orgId,
      seller_id: data.seller_id,
      percentage,
      active: true,
      calculation_basis: data.calculation_basis || 'PEDIDO',
      created_at: now,
      updated_at: now,
    };

    db.sales_commission_rules.push(rule);
    (Database as any).saveDbInstance();

    const author = Database.getUserById(userId) || { id: userId, nome: 'Operador' };
    Database.logAudit({
      organization_id: orgId,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'CRIACAO',
      entidade: 'COMISSAO',
      entidade_id: id,
      detalhes: `Regra de comissão configurada para vendedor (${percentage}%, base: ${rule.calculation_basis})`,
    });

    return rule;
  }

  static getCommissions(
    orgId: string,
    filters?: { sellerId?: string; status?: string; startDate?: string; endDate?: string }
  ): any[] {
    const db = (Database as any).getDbInstance();
    let list: SalesCommission[] = (db.sales_commissions || []).filter((c: SalesCommission) => c.organization_id === orgId);

    if (filters?.sellerId) list = list.filter((c) => c.seller_id === filters.sellerId);
    if (filters?.status && filters.status !== 'TODOS') list = list.filter((c) => c.status === filters.status);
    if (filters?.startDate) list = list.filter((c) => c.calculated_at >= filters.startDate!);
    if (filters?.endDate) list = list.filter((c) => c.calculated_at <= filters.endDate!);

    return list.map((c) => {
      const seller = (db.users || []).find((u: User) => u.organization_id === orgId && u.id === c.seller_id);
      const order = (db.sales_orders || []).find((o: SalesOrder) => o.organization_id === orgId && o.id === c.sales_order_id);
      return {
        ...c,
        seller_name: seller?.nome || 'Vendedor',
        order_number: order?.order_number || '',
      };
    });
  }

  static calculateOrderCommission(orgId: string, orderId: string, userId: string): SalesCommission | null {
    const db = (Database as any).getDbInstance();
    const order = (db.sales_orders || []).find((o: SalesOrder) => o.organization_id === orgId && o.id === orderId);
    if (!order) return null;

    // Regra do vendedor com base no PEDIDO
    const rule = (db.sales_commission_rules || []).find(
      (r: SalesCommissionRule) => r.organization_id === orgId && r.seller_id === order.seller_id && r.active && r.calculation_basis === 'PEDIDO'
    );
    if (!rule) return null;

    // IDEMPOTÊNCIA: Evita duplicar comissão para o mesmo pedido
    const existing = (db.sales_commissions || []).find(
      (c: SalesCommission) => c.organization_id === orgId && c.sales_order_id === order.id && !c.receivable_id && c.status !== 'CANCELADA'
    );
    if (existing) return existing;

    const baseAmount = order.total;
    const commissionAmount = Math.round((baseAmount * (rule.percentage / 100)) * 100) / 100;
    const now = new Date().toISOString();
    const id = `comm-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

    const commission: SalesCommission = {
      id,
      organization_id: orgId,
      seller_id: order.seller_id,
      sales_order_id: order.id,
      base_amount: baseAmount,
      percentage: rule.percentage,
      commission_amount: commissionAmount,
      status: 'LIBERADA',
      calculated_at: now,
      created_at: now,
      updated_at: now,
    };

    if (!db.sales_commissions) db.sales_commissions = [];
    db.sales_commissions.push(commission);
    (Database as any).saveDbInstance();

    return commission;
  }

  static calculatePaymentCommission(orgId: string, receivableId: string, paymentAmount: number, userId: string): SalesCommission | null {
    const db = (Database as any).getDbInstance();
    const receivable = (db.accounts_receivable || []).find((r: AccountReceivable) => r.organization_id === orgId && r.id === receivableId);
    if (!receivable) return null;

    const order = (db.sales_orders || []).find((o: SalesOrder) => o.organization_id === orgId && o.id === receivable.sales_order_id);
    if (!order) return null;

    // Regra do vendedor com base no RECEBIMENTO
    const rule = (db.sales_commission_rules || []).find(
      (r: SalesCommissionRule) => r.organization_id === orgId && r.seller_id === order.seller_id && r.active && r.calculation_basis === 'RECEBIMENTO'
    );
    if (!rule) return null;

    const commissionAmount = Math.round((paymentAmount * (rule.percentage / 100)) * 100) / 100;
    const now = new Date().toISOString();
    const id = `comm-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

    const commission: SalesCommission = {
      id,
      organization_id: orgId,
      seller_id: order.seller_id,
      sales_order_id: order.id,
      receivable_id: receivable.id,
      base_amount: paymentAmount,
      percentage: rule.percentage,
      commission_amount: commissionAmount,
      status: 'LIBERADA',
      calculated_at: now,
      created_at: now,
      updated_at: now,
    };

    if (!db.sales_commissions) db.sales_commissions = [];
    db.sales_commissions.push(commission);
    (Database as any).saveDbInstance();

    return commission;
  }

  static payCommission(orgId: string, commissionId: string, userId: string): SalesCommission {
    const db = (Database as any).getDbInstance();
    const commission = (db.sales_commissions || []).find((c: SalesCommission) => c.organization_id === orgId && c.id === commissionId);
    if (!commission) throw new Error('Comissão não encontrada');

    if (commission.status === 'PAGA') throw new Error('Comissão já foi paga');
    if (commission.status === 'CANCELADA') throw new Error('Comissão cancelada não pode ser paga');

    commission.status = 'PAGA';
    commission.paid_at = new Date().toISOString();
    commission.updated_at = new Date().toISOString();

    (Database as any).saveDbInstance();

    const author = Database.getUserById(userId) || { id: userId, nome: 'Operador' };
    Database.logAudit({
      organization_id: orgId,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'PAGAMENTO',
      entidade: 'COMISSAO',
      entidade_id: commissionId,
      detalhes: `Comissão de R$ ${commission.commission_amount.toFixed(2)} liquidada para o vendedor`,
    });

    return commission;
  }

  static cancelOrderCommissions(orgId: string, orderId: string, userId: string): void {
    const db = (Database as any).getDbInstance();
    const commissions = (db.sales_commissions || []).filter(
      (c: SalesCommission) => c.organization_id === orgId && c.sales_order_id === orderId && c.status !== 'PAGA'
    );
    for (const c of commissions) {
      c.status = 'CANCELADA';
      c.updated_at = new Date().toISOString();
    }
    (Database as any).saveDbInstance();
  }

  // --------------------------------------------------------------------------
  // 9. CUSTO DE PRODUTOS, HISTÓRICO & MARGEM
  // --------------------------------------------------------------------------
  static recordProductCostHistory(
    orgId: string,
    data: { product_id: string; unit_cost: number; quantity: number; purchase_receipt_id?: string },
    userId: string
  ): ProductCostHistory {
    const db = (Database as any).getDbInstance();
    const now = new Date().toISOString();
    const id = `pch-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

    const costEntry: ProductCostHistory = {
      id,
      organization_id: orgId,
      product_id: data.product_id,
      purchase_receipt_id: data.purchase_receipt_id,
      unit_cost: Number(data.unit_cost) || 0,
      quantity: Number(data.quantity) || 0,
      effective_at: now,
      created_at: now,
    };

    if (!db.product_cost_history) db.product_cost_history = [];
    db.product_cost_history.push(costEntry);

    // Atualiza custo médio/atual no produto
    const product = (db.products || []).find((p: Product) => p.organization_id === orgId && p.id === data.product_id);
    if (product) {
      product.custo = costEntry.unit_cost;
      product.updated_at = now;
    }

    (Database as any).saveDbInstance();
    return costEntry;
  }

  static getProductCostHistory(orgId: string, productId: string): ProductCostHistory[] {
    const db = (Database as any).getDbInstance();
    return (db.product_cost_history || []).filter((h: ProductCostHistory) => h.organization_id === orgId && h.product_id === productId);
  }

  static calculateOrderMargin(orgId: string, orderId: string): {
    gross_revenue: number;
    discounts: number;
    net_revenue: number;
    total_cost: number;
    gross_margin: number;
    margin_percentage: number;
    cost_available: boolean;
  } {
    const db = (Database as any).getDbInstance();
    const order = (db.sales_orders || []).find((o: SalesOrder) => o.organization_id === orgId && o.id === orderId);
    if (!order) {
      return { gross_revenue: 0, discounts: 0, net_revenue: 0, total_cost: 0, gross_margin: 0, margin_percentage: 0, cost_available: false };
    }

    const items = (db.sales_order_items || []).filter((i: any) => i.sales_order_id === order.id);
    let totalCost = 0;
    let costAvailable = true;

    for (const item of items) {
      const prod = (db.products || []).find((p: Product) => p.organization_id === orgId && p.id === item.product_id);
      if (!prod || prod.custo === undefined || prod.custo === null || prod.custo <= 0) {
        costAvailable = false;
      } else {
        totalCost += (prod.custo * item.quantity);
      }
    }

    const grossRevenue = order.subtotal;
    const discounts = order.discount || 0;
    const netRevenue = grossRevenue - discounts;
    const grossMargin = Math.round((netRevenue - totalCost) * 100) / 100;
    const marginPercentage = netRevenue > 0 ? Math.round((grossMargin / netRevenue) * 1000) / 10 : 0;

    return {
      gross_revenue: grossRevenue,
      discounts,
      net_revenue: netRevenue,
      total_cost: Math.round(totalCost * 100) / 100,
      gross_margin: grossMargin,
      margin_percentage: marginPercentage,
      cost_available: costAvailable,
    };
  }

  // --------------------------------------------------------------------------
  // 10. FLUXO DE CAIXA (CASH FLOW)
  // --------------------------------------------------------------------------
  static getCashFlow(orgId: string, startDate?: string, endDate?: string) {
    const db = (Database as any).getDbInstance();
    const start = startDate || addDaysToDate(getTodayDateString(), -30);
    const end = endDate || addDaysToDate(getTodayDateString(), 90);
    const today = getTodayDateString();

    // 1. REALIZADO (Entradas e Saídas efetivamente pagas)
    const receipts = (db.receivable_payments || []).filter(
      (p: ReceivablePayment) => {
        const d = (p.payment_date || '').substring(0, 10);
        return p.organization_id === orgId && d >= start && d <= end;
      }
    );
    const payPayments = (db.payable_payments || []).filter(
      (p: PayablePayment) => {
        const d = (p.payment_date || '').substring(0, 10);
        return p.organization_id === orgId && d >= start && d <= end;
      }
    );
    const directExpenses = (db.expenses || []).filter(
      (e: Expense) => {
        const d = (e.payment_date || '').substring(0, 10);
        return e.organization_id === orgId && e.status === 'PAGA' && d && d >= start && d <= end;
      }
    );

    const totalRealizedReceipts = receipts.reduce((sum: number, r: ReceivablePayment) => sum + r.amount, 0);
    const totalRealizedPayables = payPayments.reduce((sum: number, p: PayablePayment) => sum + p.amount, 0) +
                                  directExpenses.reduce((sum: number, e: Expense) => sum + e.amount, 0);
    const netRealized = Math.round((totalRealizedReceipts - totalRealizedPayables) * 100) / 100;

    // 2. PREVISTO (Contas abertas com vencimento no período)
    const pendingReceivables = (db.accounts_receivable || []).filter(
      (r: AccountReceivable) => {
        const d = (r.due_date || '').substring(0, 10);
        return r.organization_id === orgId && r.status !== 'PAGA' && r.status !== 'CANCELADA' && d >= start && d <= end;
      }
    );
    const pendingPayables = (db.accounts_payable || []).filter(
      (p: AccountPayable) => {
        const d = (p.due_date || '').substring(0, 10);
        return p.organization_id === orgId && p.status !== 'PAGA' && p.status !== 'CANCELADA' && d >= start && d <= end;
      }
    );
    const pendingExpenses = (db.expenses || []).filter(
      (e: Expense) => {
        const d = (e.due_date || '').substring(0, 10);
        return e.organization_id === orgId && e.status === 'PENDENTE' && d >= start && d <= end;
      }
    );

    const expectedReceipts = pendingReceivables.reduce((sum: number, r: AccountReceivable) => sum + (r.final_amount - r.received_amount), 0);
    const expectedPayments = pendingPayables.reduce((sum: number, p: AccountPayable) => sum + (p.final_amount - p.paid_amount), 0) +
                             pendingExpenses.reduce((sum: number, e: Expense) => sum + e.amount, 0);
    const netProjected = Math.round((expectedReceipts - expectedPayments) * 100) / 100;

    // 3. MOVIMENTO DIÁRIO
    const dailyMap: Record<string, { date: string; realized_in: number; realized_out: number; projected_in: number; projected_out: number }> = {};

    receipts.forEach((r: ReceivablePayment) => {
      if (!dailyMap[r.payment_date]) dailyMap[r.payment_date] = { date: r.payment_date, realized_in: 0, realized_out: 0, projected_in: 0, projected_out: 0 };
      dailyMap[r.payment_date].realized_in += r.amount;
    });
    payPayments.forEach((p: PayablePayment) => {
      if (!dailyMap[p.payment_date]) dailyMap[p.payment_date] = { date: p.payment_date, realized_in: 0, realized_out: 0, projected_in: 0, projected_out: 0 };
      dailyMap[p.payment_date].realized_out += p.amount;
    });
    directExpenses.forEach((e: Expense) => {
      const d = e.payment_date!;
      if (!dailyMap[d]) dailyMap[d] = { date: d, realized_in: 0, realized_out: 0, projected_in: 0, projected_out: 0 };
      dailyMap[d].realized_out += e.amount;
    });
    pendingReceivables.forEach((r: AccountReceivable) => {
      if (!dailyMap[r.due_date]) dailyMap[r.due_date] = { date: r.due_date, realized_in: 0, realized_out: 0, projected_in: 0, projected_out: 0 };
      dailyMap[r.due_date].projected_in += (r.final_amount - r.received_amount);
    });
    pendingPayables.forEach((p: AccountPayable) => {
      if (!dailyMap[p.due_date]) dailyMap[p.due_date] = { date: p.due_date, realized_in: 0, realized_out: 0, projected_in: 0, projected_out: 0 };
      dailyMap[p.due_date].projected_out += (p.final_amount - p.paid_amount);
    });
    pendingExpenses.forEach((e: Expense) => {
      if (!dailyMap[e.due_date]) dailyMap[e.due_date] = { date: e.due_date, realized_in: 0, realized_out: 0, projected_in: 0, projected_out: 0 };
      dailyMap[e.due_date].projected_out += e.amount;
    });

    const daily = Object.values(dailyMap).sort((a, b) => a.date.localeCompare(b.date));

    return {
      realized: {
        receipts: Math.round(totalRealizedReceipts * 100) / 100,
        payments: Math.round(totalRealizedPayables * 100) / 100,
        net: netRealized,
      },
      projected: {
        expected_receipts: Math.round(expectedReceipts * 100) / 100,
        expected_payments: Math.round(expectedPayments * 100) / 100,
        net: netProjected,
      },
      summary: {
        current_balance: netRealized,
        total_projected_balance: Math.round((netRealized + netProjected) * 100) / 100,
      },
      daily,
    };
  }

  // --------------------------------------------------------------------------
  // 11. INADIMPLÊNCIA (DEFAULTING CUSTOMERS)
  // --------------------------------------------------------------------------
  static getDefaultingCustomers(orgId: string) {
    const db = (Database as any).getDbInstance();
    const today = getTodayDateString();

    const overdueReceivables = (db.accounts_receivable || []).filter((r: AccountReceivable) => {
      return r.organization_id === orgId && r.status !== 'PAGA' && r.status !== 'CANCELADA' && r.due_date < today;
    });

    const customerMap: Record<string, {
      customer_id: string;
      customer_name: string;
      customer_code: string;
      document: string;
      phone: string;
      overdue_count: number;
      total_overdue_amount: number;
      max_days_overdue: number;
      aging_bracket: string;
    }> = {};

    const bracketsCount: Record<string, { count: number; amount: number }> = {
      '1-7 dias': { count: 0, amount: 0 },
      '8-15 dias': { count: 0, amount: 0 },
      '16-30 dias': { count: 0, amount: 0 },
      '31-60 dias': { count: 0, amount: 0 },
      '61-90 dias': { count: 0, amount: 0 },
      '+90 dias': { count: 0, amount: 0 },
    };

    let totalOverdueAmount = 0;

    for (const r of overdueReceivables) {
      const balance = Math.round((r.final_amount - r.received_amount) * 100) / 100;
      totalOverdueAmount += balance;

      const diffTime = Math.abs(new Date(today).getTime() - new Date(r.due_date).getTime());
      const daysOverdue = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      let bracket = '+90 dias';
      if (daysOverdue <= 7) bracket = '1-7 dias';
      else if (daysOverdue <= 15) bracket = '8-15 dias';
      else if (daysOverdue <= 30) bracket = '16-30 dias';
      else if (daysOverdue <= 60) bracket = '31-60 dias';
      else if (daysOverdue <= 90) bracket = '61-90 dias';

      bracketsCount[bracket].count += 1;
      bracketsCount[bracket].amount = Math.round((bracketsCount[bracket].amount + balance) * 100) / 100;

      if (!customerMap[r.customer_id]) {
        const cust = (db.customers || []).find((c: Customer) => c.organization_id === orgId && c.id === r.customer_id);
        customerMap[r.customer_id] = {
          customer_id: r.customer_id,
          customer_name: cust?.name || 'Cliente',
          customer_code: cust?.code || '',
          document: cust?.document || '',
          phone: cust?.phone || '',
          overdue_count: 0,
          total_overdue_amount: 0,
          max_days_overdue: 0,
          aging_bracket: bracket,
        };
      }

      customerMap[r.customer_id].overdue_count += 1;
      customerMap[r.customer_id].total_overdue_amount = Math.round((customerMap[r.customer_id].total_overdue_amount + balance) * 100) / 100;
      if (daysOverdue > customerMap[r.customer_id].max_days_overdue) {
        customerMap[r.customer_id].max_days_overdue = daysOverdue;
        customerMap[r.customer_id].aging_bracket = bracket;
      }
    }

    const customers = Object.values(customerMap).sort((a, b) => b.total_overdue_amount - a.total_overdue_amount);

    return {
      customers,
      summary: {
        total_overdue_amount: Math.round(totalOverdueAmount * 100) / 100,
        total_overdue_titles: overdueReceivables.length,
        total_defaulting_customers: customers.length,
        brackets: bracketsCount,
      },
    };
  }

  // --------------------------------------------------------------------------
  // 12. DASHBOARD FINANCEIRO CONSOLIDADO (DADOS 100% REAIS)
  // --------------------------------------------------------------------------
  static getFinancialDashboard(orgId: string, period?: string, customStart?: string, customEnd?: string) {
    const db = (Database as any).getDbInstance();
    const today = getTodayDateString();

    let start = addDaysToDate(today, -30);
    let end = today;

    if (period === 'HOJE') {
      start = today;
      end = today;
    } else if (period === '7D') {
      start = addDaysToDate(today, -7);
    } else if (period === 'MES_ATUAL') {
      start = today.substring(0, 8) + '01';
    } else if (period === 'MES_ANTERIOR') {
      const d = new Date();
      d.setMonth(d.getMonth() - 1);
      const prevMonthStr = d.toISOString().substring(0, 7);
      start = prevMonthStr + '-01';
      end = addDaysToDate(today.substring(0, 8) + '01', -1);
    } else if (period === 'CUSTOM' && customStart && customEnd) {
      start = customStart;
      end = customEnd;
    }

    // 1. Faturamento e Vendas Aprovadas no período
    const orders = (db.sales_orders || []).filter(
      (o: SalesOrder) => {
        const d = (o.order_date || '').substring(0, 10);
        return o.organization_id === orgId && o.status !== 'CANCELADO' && o.status !== 'RASCUNHO' && d >= start && d <= end;
      }
    );
    const totalBilling = orders.reduce((sum: number, o: SalesOrder) => sum + o.total, 0);

    // 2. Recebimentos no período
    const paymentsReceived = (db.receivable_payments || []).filter(
      (p: ReceivablePayment) => {
        const d = (p.payment_date || '').substring(0, 10);
        return p.organization_id === orgId && d >= start && d <= end;
      }
    );
    const totalReceived = paymentsReceived.reduce((sum: number, p: ReceivablePayment) => sum + p.amount, 0);

    // 3. Contas a Receber (Posição Atual)
    const openReceivables = (db.accounts_receivable || []).filter(
      (r: AccountReceivable) => r.organization_id === orgId && r.status !== 'PAGA' && r.status !== 'CANCELADA'
    );
    const totalToReceive = openReceivables.reduce((sum: number, r: AccountReceivable) => sum + (r.final_amount - r.received_amount), 0);
    const overdueReceivables = openReceivables.filter((r: AccountReceivable) => (r.due_date || '').substring(0, 10) < today);
    const totalOverdue = overdueReceivables.reduce((sum: number, r: AccountReceivable) => sum + (r.final_amount - r.received_amount), 0);

    // 4. Contas a Pagar e Pagamentos no período
    const openPayables = (db.accounts_payable || []).filter(
      (p: AccountPayable) => p.organization_id === orgId && p.status !== 'PAGA' && p.status !== 'CANCELADA'
    );
    const totalToPay = openPayables.reduce((sum: number, p: AccountPayable) => sum + (p.final_amount - p.paid_amount), 0);
    const overduePayables = openPayables.filter((p: AccountPayable) => (p.due_date || '').substring(0, 10) < today);
    const totalOverduePayables = overduePayables.reduce((sum: number, p: AccountPayable) => sum + (p.final_amount - p.paid_amount), 0);

    const paymentsMade = (db.payable_payments || []).filter(
      (p: PayablePayment) => {
        const d = (p.payment_date || '').substring(0, 10);
        return p.organization_id === orgId && d >= start && d <= end;
      }
    );
    const totalPaid = paymentsMade.reduce((sum: number, p: PayablePayment) => sum + p.amount, 0);

    // 5. Despesas Operacionais no período
    const expenses = (db.expenses || []).filter(
      (e: Expense) => {
        const d = (e.due_date || '').substring(0, 10);
        return e.organization_id === orgId && e.status !== 'CANCELADA' && d >= start && d <= end;
      }
    );
    const totalExpenses = expenses.reduce((sum: number, e: Expense) => sum + e.amount, 0);

    // 6. Custos das Mercadorias Vendidas e Margem Bruta
    let totalCmv = 0;
    for (const order of orders) {
      const margin = this.calculateOrderMargin(orgId, order.id);
      totalCmv += margin.total_cost;
    }
    const grossMargin = totalBilling - totalCmv;
    const grossMarginPercent = totalBilling > 0 ? Math.round((grossMargin / totalBilling) * 1000) / 10 : 0;

    // 7. Comissões no período
    const commissions = (db.sales_commissions || []).filter(
      (c: SalesCommission) => {
        const d = (c.calculated_at || '').substring(0, 10);
        return c.organization_id === orgId && c.status !== 'CANCELADA' && d >= start && d <= end;
      }
    );
    const totalCommissions = commissions.reduce((sum: number, c: SalesCommission) => sum + c.commission_amount, 0);

    // 8. Resultado Operacional Estimado (EBITDA Operacional da Distribuidora)
    const operatingResult = Math.round((grossMargin - totalExpenses - totalCommissions) * 100) / 100;

    return {
      period: { start, end, label: period || '30D' },
      faturamento: Math.round(totalBilling * 100) / 100,
      totalPedidos: orders.length,
      totalRecebido: Math.round(totalReceived * 100) / 100,
      totalAReceber: Math.round(totalToReceive * 100) / 100,
      totalVencido: Math.round(totalOverdue * 100) / 100,
      totalAPagar: Math.round(totalToPay * 100) / 100,
      totalPago: Math.round(totalPaid * 100) / 100,
      totalPagarVencido: Math.round(totalOverduePayables * 100) / 100,
      despesasOperacionais: Math.round(totalExpenses * 100) / 100,
      cmv: Math.round(totalCmv * 100) / 100,
      margemBruta: Math.round(grossMargin * 100) / 100,
      margemBrutaPercent: grossMarginPercent,
      totalComissoes: Math.round(totalCommissions * 100) / 100,
      resultadoOperacional: operatingResult,
      inadimplenciaPercent: totalToReceive > 0 ? Math.round((totalOverdue / totalToReceive) * 1000) / 10 : 0,
    };
  }

  // --------------------------------------------------------------------------
  // 13. RELATÓRIOS GERENCIAIS
  // --------------------------------------------------------------------------
  static getSalesReport(orgId: string, filters?: any): any[] {
    const db = (Database as any).getDbInstance();
    let orders: SalesOrder[] = (db.sales_orders || []).filter(
      (o: SalesOrder) => o.organization_id === orgId && o.status !== 'RASCUNHO'
    );

    if (filters?.status && filters.status !== 'TODOS') orders = orders.filter((o) => o.status === filters.status);
    if (filters?.customerId) orders = orders.filter((o) => o.customer_id === filters.customerId);
    if (filters?.sellerId) orders = orders.filter((o) => o.seller_id === filters.sellerId);
    if (filters?.startDate) orders = orders.filter((o) => o.order_date >= filters.startDate);
    if (filters?.endDate) orders = orders.filter((o) => o.order_date <= filters.endDate);

    return orders.map((o) => {
      const cust = (db.customers || []).find((c: Customer) => c.organization_id === orgId && c.id === o.customer_id);
      const seller = (db.users || []).find((u: User) => u.organization_id === orgId && u.id === o.seller_id);
      const margin = this.calculateOrderMargin(orgId, o.id);
      return {
        order_id: o.id,
        order_number: o.order_number,
        order_date: o.order_date,
        customer_name: cust?.name || '',
        seller_name: seller?.nome || '',
        subtotal: o.subtotal,
        discount: o.discount,
        total: o.total,
        cost: margin.total_cost,
        gross_margin: margin.gross_margin,
        margin_percentage: margin.margin_percentage,
        cost_available: margin.cost_available,
        status: o.status,
      };
    });
  }

  static getPurchasesReport(orgId: string, filters?: any): any[] {
    const db = (Database as any).getDbInstance();
    let pos: PurchaseOrder[] = (db.purchase_orders || []).filter(
      (p: PurchaseOrder) => p.organization_id === orgId && p.status !== 'RASCUNHO'
    );

    if (filters?.status && filters.status !== 'TODOS') pos = pos.filter((p) => p.status === filters.status);
    if (filters?.supplierId) pos = pos.filter((p) => p.supplier_id === filters.supplierId);
    if (filters?.startDate) pos = pos.filter((p) => p.order_date >= filters.startDate);
    if (filters?.endDate) pos = pos.filter((p) => p.order_date <= filters.endDate);

    return pos.map((p) => {
      const sup = (db.suppliers || []).find((s: Supplier) => s.organization_id === orgId && s.id === p.supplier_id);
      const items = (db.purchase_order_items || []).filter((i: any) => i.purchase_order_id === p.id);
      return {
        purchase_id: p.id,
        order_number: p.order_number,
        order_date: p.order_date,
        supplier_name: sup?.razao_social || sup?.nome_fantasia || '',
        items_count: items.length,
        subtotal: p.subtotal,
        freight: p.freight,
        total: p.total,
        status: p.status,
      };
    });
  }

  static getMarginsReport(orgId: string, filters?: any) {
    const sales = this.getSalesReport(orgId, filters);
    let totalRevenue = 0;
    let totalCost = 0;
    let itemsAvailable = 0;

    sales.forEach((s) => {
      totalRevenue += s.total;
      totalCost += s.cost;
      if (s.cost_available) itemsAvailable += 1;
    });

    const totalMargin = Math.round((totalRevenue - totalCost) * 100) / 100;
    const avgMarginPercentage = totalRevenue > 0 ? Math.round((totalMargin / totalRevenue) * 1000) / 10 : 0;

    return {
      summary: {
        total_orders: sales.length,
        total_revenue: Math.round(totalRevenue * 100) / 100,
        total_cost: Math.round(totalCost * 100) / 100,
        total_margin: totalMargin,
        avg_margin_percentage: avgMarginPercentage,
        orders_with_cost_available: itemsAvailable,
      },
      orders: sales,
    };
  }

  static getCustomersFinancialReport(orgId: string, filters?: any): any[] {
    const db = (Database as any).getDbInstance();
    const customers = (db.customers || []).filter((c: Customer) => c.organization_id === orgId);
    const today = getTodayDateString();

    return customers.map((c: Customer) => {
      const orders = (db.sales_orders || []).filter(
        (o: SalesOrder) => o.organization_id === orgId && o.customer_id === c.id && o.status !== 'CANCELADO'
      );
      const receivables = (db.accounts_receivable || []).filter(
        (r: AccountReceivable) => r.organization_id === orgId && r.customer_id === c.id && r.status !== 'CANCELADA'
      );

      const totalBought = orders.reduce((sum: number, o: SalesOrder) => sum + o.total, 0);
      const totalReceived = receivables.reduce((sum: number, r: AccountReceivable) => sum + r.received_amount, 0);
      const openReceivables = receivables.filter((r: AccountReceivable) => r.status !== 'PAGA');
      const totalOpen = openReceivables.reduce((sum: number, r: AccountReceivable) => sum + (r.final_amount - r.received_amount), 0);
      const overdue = openReceivables.filter((r: AccountReceivable) => r.due_date < today);
      const totalOverdue = overdue.reduce((sum: number, r: AccountReceivable) => sum + (r.final_amount - r.received_amount), 0);

      const lastOrder = orders.sort((a: SalesOrder, b: SalesOrder) => b.order_date.localeCompare(a.order_date))[0];

      return {
        customer_id: c.id,
        customer_code: c.code,
        customer_name: c.name,
        document: c.document,
        orders_count: orders.length,
        total_bought: Math.round(totalBought * 100) / 100,
        average_ticket: orders.length > 0 ? Math.round((totalBought / orders.length) * 100) / 100 : 0,
        total_received: Math.round(totalReceived * 100) / 100,
        total_open: Math.round(totalOpen * 100) / 100,
        total_overdue: Math.round(totalOverdue * 100) / 100,
        last_order_date: lastOrder?.order_date || 'Nenhuma',
      };
    });
  }

  static getSellersPerformanceReport(orgId: string, filters?: any): any[] {
    const db = (Database as any).getDbInstance();
    const sellers = (db.users || []).filter((u: User) => u.organization_id === orgId && (u.perfil === 'VENDEDOR' || u.perfil === 'ADMIN' || u.perfil === 'GESTOR'));

    return sellers.map((s: User) => {
      const orders = (db.sales_orders || []).filter(
        (o: SalesOrder) => o.organization_id === orgId && o.seller_id === s.id && o.status !== 'CANCELADO'
      );
      const commissions = (db.sales_commissions || []).filter(
        (c: SalesCommission) => c.organization_id === orgId && c.seller_id === s.id && c.status !== 'CANCELADA'
      );

      const totalSales = orders.reduce((sum: number, o: SalesOrder) => sum + o.total, 0);
      let totalCost = 0;
      orders.forEach((o: SalesOrder) => {
        const m = this.calculateOrderMargin(orgId, o.id);
        totalCost += m.total_cost;
      });
      const grossMargin = totalSales - totalCost;
      const totalCommissions = commissions.reduce((sum: number, c: SalesCommission) => sum + c.commission_amount, 0);

      return {
        seller_id: s.id,
        seller_name: s.nome,
        orders_count: orders.length,
        total_sales: Math.round(totalSales * 100) / 100,
        average_ticket: orders.length > 0 ? Math.round((totalSales / orders.length) * 100) / 100 : 0,
        gross_margin: Math.round(grossMargin * 100) / 100,
        total_commissions: Math.round(totalCommissions * 100) / 100,
      };
    });
  }
}
