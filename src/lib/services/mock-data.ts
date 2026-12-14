import { Tenant, Plan, Product, Warehouse, InventoryMovement } from '../types';

export const INITIAL_PLANS: Plan[] = [
  {
    id: 'starter',
    name: 'Starter (Pequeno Estoque)',
    tier: 'starter',
    description: 'Ideal para pequenas empresas, comércios locais e estoques com até 1.000 SKUs.',
    priceMonthly: 149.00,
    maxProducts: 1000,
    maxUsers: 3,
    maxWarehouses: 1,
    features: [
      'Até 1.000 produtos cadastrados',
      '1 Depósito / Almoxarifado',
      'Até 3 operadores',
      'Entradas, saídas e balanço simples',
      'Histórico de movimentações (Kardex)',
      'Alertas de estoque mínimo'
    ]
  },
  {
    id: 'pro',
    name: 'Pro (Médio Estoque)',
    tier: 'pro',
    description: 'Para distribuidoras regionais com múltiplos depósitos e controle de giro.',
    priceMonthly: 399.00,
    maxProducts: 15000,
    maxUsers: 10,
    maxWarehouses: 3,
    features: [
      'Até 15.000 produtos cadastrados',
      'Até 3 Galpões / Depósitos',
      'Até 10 operadores e gerentes',
      'Controle de Lotes e Validades',
      'Transferência entre galpões',
      'Relatórios analíticos de giro e curva ABC',
      'Exportação Excel / CSV'
    ]
  },
  {
    id: 'enterprise',
    name: 'Enterprise (Grande Distribuidora)',
    tier: 'enterprise',
    description: 'Para grandes distribuidoras e centros de distribuição (CDs) de alta volumetria.',
    priceMonthly: 899.00,
    maxProducts: 100000,
    maxUsers: 50,
    maxWarehouses: 10,
    features: [
      'Produtos e SKUs ilimitados',
      'Múltiplos Centros de Distribuição (CDs)',
      'Usuários e perfis ilimitados',
      'Rastreamento total de Lote e Data de Validade',
      'Endereçamento físico (Rua, Prateleira, Nível)',
      'Conferência cega e expedição guiada',
      'API de integração e suporte 24/7'
    ]
  }
];

export const INITIAL_TENANTS: Tenant[] = [
  {
    id: 'tenant-distribuidora-norte',
    name: '[DEMONSTRAÇÃO] NorteLog Distribuição Ltda',
    tradeName: '[DEMONSTRAÇÃO] NorteLog (Grande Porte)',
    cnpjOrCpf: '12.345.678/0001-90',
    slug: 'nortelog',
    status: 'active',
    planId: 'enterprise',
    scale: 'large',
    settings: {
      multiWarehouse: true,
      batchTracking: true,
      locationsEnabled: true,
      blindReceipt: true,
      minStockAlert: true,
      maxProducts: 100000,
      maxUsers: 50,
      maxWarehouses: 10
    },
    ownerEmail: 'diretoria@nortelog.com.br',
    ownerName: 'Carlos Mendonça',
    contactPhone: '(11) 98765-4321',
    city: 'Campinas',
    state: 'SP',
    createdAt: '2026-01-15T10:00:00Z',
    updatedAt: '2026-03-01T15:30:00Z'
  },
  {
    id: 'tenant-boutique-alimentos',
    name: '[DEMONSTRAÇÃO] Sabor & Grãos ME',
    tradeName: '[DEMONSTRAÇÃO] Sabor & Grãos (Pequeno Porte)',
    cnpjOrCpf: '98.765.432/0001-12',
    slug: 'saboregraos',
    status: 'active',
    planId: 'starter',
    scale: 'small',
    settings: {
      multiWarehouse: false,
      batchTracking: false,
      locationsEnabled: false,
      blindReceipt: false,
      minStockAlert: true,
      maxProducts: 1000,
      maxUsers: 3,
      maxWarehouses: 1
    },
    ownerEmail: 'contato@saboregraos.com.br',
    ownerName: 'Mariana Duarte',
    contactPhone: '(19) 99123-8877',
    city: 'Ribeirão Preto',
    state: 'SP',
    createdAt: '2026-02-10T08:30:00Z',
    updatedAt: '2026-03-02T11:00:00Z'
  }
];

export const INITIAL_WAREHOUSES: Record<string, Warehouse[]> = {
  'tenant-distribuidora-norte': [
    {
      id: 'wh-1',
      tenantId: 'tenant-distribuidora-norte',
      name: 'CD Central (Matriz Campinas)',
      code: 'CD-01',
      isDefault: true,
      address: 'Rodovia Anhanguera, km 104'
    },
    {
      id: 'wh-2',
      tenantId: 'tenant-distribuidora-norte',
      name: 'Galpão de Frios & Perecíveis',
      code: 'GP-02',
      isDefault: false,
      address: 'Distrito Industrial, Galpão B'
    }
  ],
  'tenant-boutique-alimentos': [
    {
      id: 'wh-small-1',
      tenantId: 'tenant-boutique-alimentos',
      name: 'Estoque Loja Matriz',
      code: 'EST-01',
      isDefault: true,
      address: 'Rua das Flores, 142'
    }
  ]
};

export const INITIAL_PRODUCTS: Record<string, Product[]> = {
  'tenant-distribuidora-norte': [
    {
      id: 'prod-101',
      tenantId: 'tenant-distribuidora-norte',
      name: 'Óleo de Soja Refinado 900ml (Caixa c/ 20un)',
      sku: 'OLE-SOJ-CX20',
      barcode: '7891000123456',
      category: 'Alimentos Básicos',
      unit: 'CX',
      costPrice: 95.50,
      sellingPrice: 132.00,
      minStock: 100,
      currentStock: 480,
      warehouseId: 'wh-1',
      location: 'Rua C / Bloco 04 / Nível 1',
      batchTrackingEnabled: true,
      status: 'active',
      createdAt: '2026-01-20T10:00:00Z',
      updatedAt: '2026-03-05T14:00:00Z'
    },
    {
      id: 'prod-102',
      tenantId: 'tenant-distribuidora-norte',
      name: 'Arroz Tipo 1 Branco 5kg (Fardo c/ 6un)',
      sku: 'ARR-T1-FD6',
      barcode: '7891000789012',
      category: 'Alimentos Básicos',
      unit: 'FD',
      costPrice: 120.00,
      sellingPrice: 168.00,
      minStock: 150,
      currentStock: 85, // Estoque baixo!
      warehouseId: 'wh-1',
      location: 'Rua A / Bloco 01 / Nível 2',
      batchTrackingEnabled: true,
      status: 'active',
      createdAt: '2026-01-20T10:30:00Z',
      updatedAt: '2026-03-06T09:15:00Z'
    },
    {
      id: 'prod-103',
      tenantId: 'tenant-distribuidora-norte',
      name: 'Leite UHT Integral 1L (Caixa c/ 12un)',
      sku: 'LEI-UHT-CX12',
      barcode: '7892000345678',
      category: 'Laticínios',
      unit: 'CX',
      costPrice: 48.00,
      sellingPrice: 66.90,
      minStock: 200,
      currentStock: 640,
      warehouseId: 'wh-2',
      location: 'Câmara Fria A / Palete 03',
      batchTrackingEnabled: true,
      status: 'active',
      createdAt: '2026-01-22T11:00:00Z',
      updatedAt: '2026-03-06T11:20:00Z'
    }
  ],
  'tenant-boutique-alimentos': [
    {
      id: 'prod-201',
      tenantId: 'tenant-boutique-alimentos',
      name: 'Café Especial Arábica Moído 250g',
      sku: 'CAF-ARA-250',
      barcode: '7893000112233',
      category: 'Cafés & Bebidas',
      unit: 'PCT',
      costPrice: 18.00,
      sellingPrice: 32.50,
      minStock: 20,
      currentStock: 45,
      warehouseId: 'wh-small-1',
      location: 'Prateleira 1',
      batchTrackingEnabled: false,
      status: 'active',
      createdAt: '2026-02-12T14:00:00Z',
      updatedAt: '2026-03-01T16:00:00Z'
    },
    {
      id: 'prod-202',
      tenantId: 'tenant-boutique-alimentos',
      name: 'Geleia Orgânica de Frutas Vermelhas 200g',
      sku: 'GEL-FRU-200',
      barcode: '7893000445566',
      category: 'Doces & Conservas',
      unit: 'UN',
      costPrice: 12.50,
      sellingPrice: 24.00,
      minStock: 15,
      currentStock: 8, // Estoque baixo
      warehouseId: 'wh-small-1',
      location: 'Prateleira 2',
      batchTrackingEnabled: false,
      status: 'active',
      createdAt: '2026-02-15T09:00:00Z',
      updatedAt: '2026-03-04T10:00:00Z'
    }
  ]
};

export const INITIAL_MOVEMENTS: Record<string, InventoryMovement[]> = {
  'tenant-distribuidora-norte': [
    {
      id: 'mov-1',
      tenantId: 'tenant-distribuidora-norte',
      productId: 'prod-101',
      productName: 'Óleo de Soja Refinado 900ml (Caixa c/ 20un)',
      type: 'IN_PURCHASE',
      quantity: 500,
      previousStock: 0,
      newStock: 500,
      warehouseName: 'CD Central (Matriz Campinas)',
      batchNumber: 'LOTE-2026-01',
      reason: 'Entrada de compra de fornecedor',
      documentNumber: 'NF-e 88392',
      cost: 95.50,
      performedBy: {
        uid: 'user-op-1',
        name: 'Roberto Gerente',
        email: 'roberto@nortelog.com.br'
      },
      createdAt: '2026-01-20T10:15:00Z'
    },
    {
      id: 'mov-2',
      tenantId: 'tenant-distribuidora-norte',
      productId: 'prod-101',
      productName: 'Óleo de Soja Refinado 900ml (Caixa c/ 20un)',
      type: 'OUT_SALE',
      quantity: 20,
      previousStock: 500,
      newStock: 480,
      warehouseName: 'CD Central (Matriz Campinas)',
      batchNumber: 'LOTE-2026-01',
      reason: 'Expedição de pedido cliente Supermercado São José',
      documentNumber: 'PED-4410',
      performedBy: {
        uid: 'user-op-2',
        name: 'Marcos Expedição',
        email: 'marcos@nortelog.com.br'
      },
      createdAt: '2026-03-05T14:00:00Z'
    }
  ],
  'tenant-boutique-alimentos': [
    {
      id: 'mov-sm-1',
      tenantId: 'tenant-boutique-alimentos',
      productId: 'prod-201',
      productName: 'Café Especial Arábica Moído 250g',
      type: 'IN_PURCHASE',
      quantity: 50,
      previousStock: 0,
      newStock: 50,
      warehouseName: 'Estoque Loja Matriz',
      reason: 'Aquisição do produtor local',
      documentNumber: 'NF 104',
      cost: 18.00,
      performedBy: {
        uid: 'user-mariana',
        name: 'Mariana Duarte',
        email: 'contato@saboregraos.com.br'
      },
      createdAt: '2026-02-12T14:10:00Z'
    }
  ]
};
