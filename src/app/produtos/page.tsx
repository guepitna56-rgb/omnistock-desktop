'use client';

import React, { useEffect, useState, useMemo } from 'react';
import AppLayout, { useAuth } from '@/components/layout/AppLayout';
import Link from 'next/link';
import { 
  Package, 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  Power, 
  Copy, 
  Eye, 
  Loader2, 
  AlertCircle, 
  CheckCircle2, 
  X, 
  Filter, 
  ArrowUpDown,
  Barcode,
  Layers,
  ChevronLeft,
  ChevronRight,
  Info,
  AlertTriangle,
  ShieldCheck
} from 'lucide-react';
import { UnitType } from '@/lib/db/types';
import { StockDiagnosticModal } from '@/components/estoque/StockDiagnosticModal';

interface ProductItem {
  id: string;
  sku: string;
  barcode?: string;
  name: string;
  description?: string;
  category_id: string;
  unit: UnitType;
  cost_price?: number;
  sale_price: number;
  min_stock?: number;
  max_stock?: number;
  active: boolean;
  created_at: string;
  updated_at: string;
}

interface CategoryOption {
  id: string;
  name: string;
  nome?: string;
  active: boolean;
  status?: string;
}

const UNIT_LABELS: Record<UnitType, string> = {
  UN: 'Unidade (UN)',
  CX: 'Caixa (CX)',
  PCT: 'Pacote (PCT)',
  FD: 'Fardo (FD)',
  KG: 'Quilograma (KG)',
  G: 'Grama (G)',
  L: 'Litro (L)',
  ML: 'Mililitro (ML)',
};

export default function ProdutosPage() {
  const { hasPermission } = useAuth();
  
  // Dados principais
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Filtros & Paginação da API
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [unitFilter, setUnitFilter] = useState<string>('');
  const [sortBy, setSortBy] = useState<'name' | 'sku' | 'sale_price' | 'created_at'>('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalCount, setTotalCount] = useState(0);

  // Estados de modais
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [viewingProduct, setViewingProduct] = useState<ProductItem | null>(null);
  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(null);

  // Estado do formulário
  const [formSku, setFormSku] = useState('');
  const [formBarcode, setFormBarcode] = useState('');
  const [formName, setFormName] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formCategoryId, setFormCategoryId] = useState('');
  const [formUnit, setFormUnit] = useState<UnitType>('UN');
  const [formCostPrice, setFormCostPrice] = useState<string>('');
  const [formSalePrice, setFormSalePrice] = useState<string>('');
  const [formMinStock, setFormMinStock] = useState<string>('');
  const [formMaxStock, setFormMaxStock] = useState<string>('');
  const [formActive, setFormActive] = useState(true);

  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Quick Category creation inside modal
  const [showQuickCategory, setShowQuickCategory] = useState(false);
  const [quickCategoryName, setQuickCategoryName] = useState('');
  const [quickCategoryLoading, setQuickCategoryLoading] = useState(false);

  // Diagnóstico Forense de Estoque em 1 Clique
  const [diagnosticProductId, setDiagnosticProductId] = useState<string | null>(null);

  // Validação Cadastral em Tempo Real (EAN-13, SKU e Anti-Duplicidade)
  const [validationResult, setValidationResult] = useState<{
    barcode?: { valid: boolean; type?: string; reason?: string };
    sku?: { original: string; sanitized: string; isValid: boolean };
    duplicity?: {
      hasExactDuplicate: boolean;
      exactMatchField?: string;
      exactMatchProduct?: any;
      hasSimilarProduct: boolean;
      similarProducts: any[];
    };
    is_clean?: boolean;
  } | null>(null);
  const [isValidating, setIsValidating] = useState(false);

  // Debounce da validação cadastral em tempo real
  useEffect(() => {
    if (!isFormModalOpen) {
      setValidationResult(null);
      return;
    }

    const timer = setTimeout(async () => {
      if (!formName.trim() && !formSku.trim() && !formBarcode.trim()) {
        setValidationResult(null);
        return;
      }

      try {
        setIsValidating(true);
        const res = await fetch('/api/produtos/validar', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            nome: formName,
            sku: formSku,
            codigo_barras: formBarcode,
            exclude_id: editingProduct?.id,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          setValidationResult(data);
        }
      } catch {
      } finally {
        setIsValidating(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [formName, formSku, formBarcode, isFormModalOpen, editingProduct]);

  // Permissões RBAC com fallback defensivo para perfis administrativos
  const { user } = useAuth();
  const isAdminOrManager = Boolean(
    user?.is_super_admin ||
    user?.perfil === 'SUPER_ADMIN' ||
    user?.role === 'SUPER_ADMIN' ||
    user?.perfil === 'ADMIN' ||
    user?.role === 'ADMIN' ||
    user?.perfil === 'GESTOR'
  );

  const canCreate = isAdminOrManager || hasPermission('products:create') || hasPermission('PRODUCTS_CREATE');
  const canEdit = isAdminOrManager || hasPermission('products:edit') || hasPermission('PRODUCTS_EDIT');
  const canDelete = isAdminOrManager || hasPermission('products:delete') || hasPermission('PRODUCTS_DELETE');

  // Debounce search
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(handler);
  }, [search]);

  // Carregar categorias ativas
  const loadCategories = async () => {
    try {
      const res = await fetch('/api/categorias');
      const data = await res.json();
      if (res.ok) {
        const raw = (data.categories || []) as any[];
        setCategories(
          raw.map((c) => ({
            id: c.id,
            name: c.name || c.nome || 'Sem Nome',
            nome: c.nome || c.name || 'Sem Nome',
            active: c.active !== undefined ? c.active : (c.status === 'ATIVO'),
            status: c.status || (c.active ? 'ATIVO' : 'INATIVO'),
          }))
        );
      }
    } catch {
      // Ignora erro secundário
    }
  };

  // Carregar produtos via API com filtros server-side
  const fetchProducts = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: page.toString(),
        limit: pageSize.toString(),
        sortBy,
        sortOrder,
      });

      if (debouncedSearch) params.set('search', debouncedSearch);
      if (categoryFilter) params.set('category_id', categoryFilter);
      if (statusFilter !== 'all') params.set('active', statusFilter === 'active' ? 'true' : 'false');
      if (unitFilter) params.set('unit', unitFilter);

      const res = await fetch(`/api/produtos?${params.toString()}`);
      const data = await res.json();

      if (res.ok) {
        setProducts(data.products || []);
        setTotalCount(data.pagination?.total || 0);
      } else {
        setFeedback({ type: 'error', message: data.error || 'Erro ao carregar produtos.' });
      }
    } catch {
      setFeedback({ type: 'error', message: 'Erro na conexão ao buscar produtos.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [debouncedSearch, categoryFilter, statusFilter, unitFilter, sortBy, sortOrder, page, pageSize]);

  // Mapa de nomes de categorias
  const categoryMap = useMemo(() => {
    const map: Record<string, string> = {};
    categories.forEach((c) => {
      map[c.id] = c.name || c.nome || 'Categoria';
    });
    return map;
  }, [categories]);

  // Criação rápida de categoria direto do modal de produto
  const handleCreateQuickCategory = async () => {
    if (!quickCategoryName.trim()) return;
    try {
      setQuickCategoryLoading(true);
      const res = await fetch('/api/categorias', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nome: quickCategoryName.trim(),
          name: quickCategoryName.trim(),
          status: 'ATIVO',
          active: true,
        }),
      });
      const data = await res.json();
      if (res.ok && data.category) {
        const newCat: CategoryOption = {
          id: data.category.id,
          name: data.category.name || data.category.nome,
          nome: data.category.nome || data.category.name,
          active: true,
          status: 'ATIVO',
        };
        setCategories((prev) => [...prev, newCat]);
        setFormCategoryId(newCat.id);
        setQuickCategoryName('');
        setShowQuickCategory(false);
        setFeedback({
          type: 'success',
          message: `Categoria "${newCat.name}" criada e selecionada com sucesso!`,
        });
      } else {
        setModalError(data.error || 'Erro ao criar categoria rápida.');
      }
    } catch {
      setModalError('Erro de conexão ao criar categoria.');
    } finally {
      setQuickCategoryLoading(false);
    }
  };

  // Abrir Modal de Criação
  const openCreateModal = () => {
    setEditingProduct(null);
    setFormSku('');
    setFormBarcode('');
    setFormName('');
    setFormDescription('');
    setFormCategoryId(categories[0]?.id || '');
    setFormUnit('UN');
    setFormCostPrice('');
    setFormSalePrice('');
    setFormMinStock('');
    setFormMaxStock('');
    setFormActive(true);
    setModalError(null);
    setShowQuickCategory(categories.length === 0);
    setIsFormModalOpen(true);
  };

  // Abrir Modal de Edição
  const openEditModal = (prod: ProductItem) => {
    setEditingProduct(prod);
    setFormSku(prod.sku);
    setFormBarcode(prod.barcode || (prod as any).codigo_barras || '');
    setFormName(prod.name || (prod as any).nome || '');
    setFormDescription(prod.description || (prod as any).descricao || '');
    setFormCategoryId(prod.category_id || (prod as any).categoria_id || '');
    setFormUnit(prod.unit || (prod as any).unidade || 'UN');
    setFormCostPrice(
      prod.cost_price !== undefined
        ? prod.cost_price.toString()
        : (prod as any).custo !== undefined
        ? (prod as any).custo.toString()
        : ''
    );
    setFormSalePrice(
      prod.sale_price !== undefined
        ? prod.sale_price.toString()
        : (prod as any).preco_venda !== undefined
        ? (prod as any).preco_venda.toString()
        : ''
    );
    setFormMinStock(
      prod.min_stock !== undefined
        ? prod.min_stock.toString()
        : (prod as any).estoque_minimo !== undefined
        ? (prod as any).estoque_minimo.toString()
        : ''
    );
    setFormMaxStock(
      prod.max_stock !== undefined
        ? prod.max_stock.toString()
        : (prod as any).estoque_maximo !== undefined
        ? (prod as any).estoque_maximo.toString()
        : ''
    );
    setFormActive(prod.active !== undefined ? prod.active : (prod as any).status === 'ATIVO');
    setModalError(null);
    setShowQuickCategory(false);
    setIsFormModalOpen(true);
  };

  // Abrir Modal com Duplicação
  const handleDuplicate = (prod: ProductItem) => {
    setEditingProduct(null); // Trata como novo
    setFormSku(`${prod.sku}-COPIA`);
    setFormBarcode(''); // Código de barras precisa ser único ou nulo
    setFormName(`${prod.name} (Cópia)`);
    setFormDescription(prod.description || '');
    setFormCategoryId(prod.category_id);
    setFormUnit(prod.unit);
    setFormCostPrice(prod.cost_price !== undefined ? prod.cost_price.toString() : '');
    setFormSalePrice(prod.sale_price.toString());
    setFormMinStock(prod.min_stock !== undefined ? prod.min_stock.toString() : '');
    setFormMaxStock(prod.max_stock !== undefined ? prod.max_stock.toString() : '');
    setFormActive(true);
    setModalError(null);
    setIsFormModalOpen(true);
  };

  // Visualizar Detalhes
  const openViewModal = (prod: ProductItem) => {
    setViewingProduct(prod);
    setIsViewModalOpen(true);
  };

  // Salvar Produto (Create ou Update)
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formSku.trim()) {
      setModalError('O código SKU é obrigatório.');
      return;
    }
    if (!formName.trim()) {
      setModalError('O nome do produto é obrigatório.');
      return;
    }
    if (!formCategoryId && categories.length > 0) {
      setModalError('Selecione uma categoria para o produto.');
      return;
    }
    const saleNum = parseFloat(formSalePrice);
    if (isNaN(saleNum) || saleNum <= 0) {
      setModalError('O preço de venda deve ser maior que zero.');
      return;
    }

    const costNum = formCostPrice ? parseFloat(formCostPrice) : undefined;
    if (costNum !== undefined && (isNaN(costNum) || costNum < 0)) {
      setModalError('O preço de custo não pode ser negativo.');
      return;
    }

    const minNum = formMinStock ? parseInt(formMinStock, 10) : undefined;
    const maxNum = formMaxStock ? parseInt(formMaxStock, 10) : undefined;

    if (minNum !== undefined && (isNaN(minNum) || minNum < 0)) {
      setModalError('O estoque mínimo não pode ser negativo.');
      return;
    }
    if (maxNum !== undefined && (isNaN(maxNum) || maxNum < 0)) {
      setModalError('O estoque máximo não pode ser negativo.');
      return;
    }
    if (minNum !== undefined && maxNum !== undefined && maxNum < minNum) {
      setModalError('O estoque máximo não pode ser menor que o estoque mínimo.');
      return;
    }

    try {
      setModalLoading(true);
      setModalError(null);

      const payload = {
        sku: formSku.trim().toUpperCase(),
        barcode: formBarcode.trim() || undefined,
        codigo_barras: formBarcode.trim() || undefined,
        name: formName.trim(),
        nome: formName.trim(),
        description: formDescription.trim() || undefined,
        descricao: formDescription.trim() || undefined,
        category_id: formCategoryId || undefined,
        categoria_id: formCategoryId || undefined,
        unit: formUnit,
        unidade: formUnit,
        cost_price: costNum,
        custo: costNum,
        sale_price: saleNum,
        preco_venda: saleNum,
        min_stock: minNum,
        estoque_minimo: minNum,
        max_stock: maxNum,
        estoque_maximo: maxNum,
        active: formActive,
        status: formActive ? 'ATIVO' : 'INATIVO',
      };

      const url = editingProduct ? `/api/produtos/${editingProduct.id}` : '/api/produtos';
      const method = editingProduct ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setModalError(data.error || 'Erro ao salvar o produto.');
        return;
      }

      setIsFormModalOpen(false);
      setFeedback({
        type: 'success',
        message: editingProduct ? 'Produto atualizado com sucesso!' : 'Produto cadastrado com sucesso!',
      });
      fetchProducts();
    } catch {
      setModalError('Falha na comunicação com o servidor.');
    } finally {
      setModalLoading(false);
    }
  };

  // Alternar Status (Ativar / Desativar)
  const handleToggleStatus = async (prod: ProductItem) => {
    try {
      const res = await fetch(`/api/produtos/${prod.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: !prod.active }),
      });
      const data = await res.json();
      if (res.ok) {
        setFeedback({
          type: 'success',
          message: `Produto ${!prod.active ? 'ativado' : 'desativado'} com sucesso!`,
        });
        fetchProducts();
      } else {
        setFeedback({ type: 'error', message: data.error || 'Erro ao alterar status.' });
      }
    } catch {
      setFeedback({ type: 'error', message: 'Erro ao conectar ao servidor.' });
    }
  };

  // Excluir Produto
  const handleDelete = async (prod: ProductItem) => {
    if (!confirm(`Tem certeza que deseja excluir o produto "${prod.name}" (SKU: ${prod.sku})? Esta ação não pode ser desfeita.`)) {
      return;
    }

    try {
      const res = await fetch(`/api/produtos/${prod.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok) {
        setFeedback({ type: 'success', message: 'Produto excluído com sucesso!' });
        fetchProducts();
      } else {
        setFeedback({ type: 'error', message: data.error || 'Erro ao excluir produto.' });
      }
    } catch {
      setFeedback({ type: 'error', message: 'Erro ao conectar ao servidor.' });
    }
  };

  // Limpar todos os filtros
  const handleClearFilters = () => {
    setSearch('');
    setCategoryFilter('');
    setStatusFilter('all');
    setUnitFilter('');
    setPage(1);
  };

  const hasActiveFilters = Boolean(search || categoryFilter || statusFilter !== 'all' || unitFilter);
  const totalPages = Math.ceil(totalCount / pageSize) || 1;

  // Cálculo de margem de lucro estimada no formulário
  const costVal = parseFloat(formCostPrice) || 0;
  const saleVal = parseFloat(formSalePrice) || 0;
  const marginPercent = saleVal > 0 && costVal > 0 ? (((saleVal - costVal) / saleVal) * 100).toFixed(1) : null;

  return (
    <AppLayout requiredPermission="PRODUCTS_VIEW">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <Package className="w-7 h-7 text-blue-600" />
              Catálogo de Produtos
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Gerencie SKUs, códigos de barras, categorização, preços e parâmetros de estoque da sua distribuidora.
            </p>
          </div>
          {canCreate && (
            <button
              onClick={openCreateModal}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg text-sm transition-colors shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Novo Produto
            </button>
          )}
        </div>

        {/* Alerta se não houver categorias cadastradas */}
        {categories.length === 0 && !loading && (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-slate-900">Nenhuma categoria cadastrada no momento</p>
                <p className="mt-0.5 text-xs text-amber-800">
                  Todo produto no OmniStock pertence a uma categoria. Você pode provisionar o pacote padrão em 1 clique ou cadastrar seu produto criando uma categoria rápida na hora.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={async () => {
                  try {
                    const res = await fetch('/api/categorias', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ action: 'seed_defaults' }),
                    });
                    if (res.ok) {
                      setFeedback({ type: 'success', message: '5 categorias recomendadas criadas com sucesso!' });
                      loadCategories();
                    }
                  } catch {}
                }}
                className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-medium text-xs rounded-lg transition-colors cursor-pointer"
              >
                ⚡ Criar Categorias Padrão
              </button>
              <Link
                href="/categorias"
                className="px-3 py-1.5 bg-white border border-amber-300 text-amber-900 hover:bg-amber-100 font-medium text-xs rounded-lg transition-colors"
              >
                Gerenciar Categorias
              </Link>
            </div>
          </div>
        )}

        {/* Feedback Alert */}
        {feedback && (
          <div
            className={`p-4 rounded-lg flex items-center justify-between text-sm ${
              feedback.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-rose-50 text-rose-800 border border-rose-200'
            }`}
          >
            <div className="flex items-center gap-2">
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
              )}
              <span>{feedback.message}</span>
            </div>
            <button
              onClick={() => setFeedback(null)}
              className="text-slate-400 hover:text-slate-600 text-sm font-semibold ml-4"
            >
              &times;
            </button>
          </div>
        )}

        {/* Barra de Filtros e Busca */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
            {/* Campo de Busca em Tempo Real */}
            <div className="relative md:col-span-5">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Buscar por Nome, SKU ou Código de Barras..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Filtro por Categoria */}
            <div className="md:col-span-3">
              <select
                value={categoryFilter}
                onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}
                className="w-full border border-slate-300 rounded-lg text-sm px-3 py-2 text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-blue-500 bg-white"
              >
                <option value="">Todas as Categorias</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Filtro por Status */}
            <div className="md:col-span-2">
              <select
                value={statusFilter}
                onChange={(e) => { setStatusFilter(e.target.value as 'all' | 'active' | 'inactive'); setPage(1); }}
                className="w-full border border-slate-300 rounded-lg text-sm px-3 py-2 text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-blue-500 bg-white"
              >
                <option value="all">Status: Todos</option>
                <option value="active">Somente Ativos</option>
                <option value="inactive">Somente Inativos</option>
              </select>
            </div>

            {/* Filtro por Unidade */}
            <div className="md:col-span-2">
              <select
                value={unitFilter}
                onChange={(e) => { setUnitFilter(e.target.value); setPage(1); }}
                className="w-full border border-slate-300 rounded-lg text-sm px-3 py-2 text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-blue-500 bg-white"
              >
                <option value="">Unidade: Todas</option>
                {Object.entries(UNIT_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Sub-barra de ordenação e limpeza */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 text-xs text-slate-500">
            <div className="flex items-center gap-2">
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
              <span>Ordenar por:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="border border-slate-200 rounded-md px-2 py-1 bg-white text-slate-700 text-xs"
              >
                <option value="created_at">Data de Cadastro</option>
                <option value="name">Nome do Produto</option>
                <option value="sku">Código SKU</option>
                <option value="sale_price">Preço de Venda</option>
              </select>
              <button
                type="button"
                onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                className="px-2 py-1 border border-slate-200 rounded-md hover:bg-slate-50 text-slate-700 text-xs font-medium"
              >
                {sortOrder === 'asc' ? 'Crescente ↑' : 'Decrescente ↓'}
              </button>
            </div>

            {hasActiveFilters && (
              <button
                onClick={handleClearFilters}
                className="text-blue-600 hover:text-blue-800 font-medium flex items-center gap-1 hover:underline cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Limpar Filtros
              </button>
            )}
          </div>
        </div>

        {/* Tabela de Produtos */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          {loading ? (
            <div className="flex flex-col items-center justify-center p-12 text-slate-400">
              <Loader2 className="w-8 h-8 animate-spin text-blue-600 mb-2" />
              <p className="text-sm">Carregando catálogo de produtos...</p>
            </div>
          ) : totalCount === 0 && !hasActiveFilters ? (
            /* Estado Vazio Absoluto (Sem produtos cadastrados na empresa) */
            <div className="p-12 text-center max-w-md mx-auto">
              <div className="w-12 h-12 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-4 text-blue-600">
                <Package className="w-6 h-6" />
              </div>
              <h3 className="text-base font-semibold text-slate-900">Você ainda não possui produtos cadastrados</h3>
              <p className="text-sm text-slate-500 mt-1 mb-6">
                Cadastre seus produtos com SKU, precificação e regras de estoque para iniciar a operação da distribuidora.
              </p>
              {canCreate && (
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                  <button
                    onClick={openCreateModal}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl text-sm transition-all shadow-md shadow-blue-500/20 active:scale-95 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    Cadastrar Primeiro Produto
                  </button>
                  {categories.length === 0 && (
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const res = await fetch('/api/categorias', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ action: 'seed_defaults' }),
                          });
                          if (res.ok) {
                            setFeedback({ type: 'success', message: '5 categorias recomendadas criadas!' });
                            loadCategories();
                          }
                        } catch {}
                      }}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-xl text-sm transition-all active:scale-95 border border-slate-200 cursor-pointer"
                    >
                      ⚡ Criar Categorias Padrão
                    </button>
                  )}
                </div>
              )}
            </div>
          ) : products.length === 0 ? (
            /* Estado Vazio de Busca/Filtro */
            <div className="p-12 text-center">
              <AlertCircle className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-700">Nenhum produto encontrado com os filtros aplicados.</p>
              <button
                onClick={handleClearFilters}
                className="mt-3 text-sm text-blue-600 hover:underline"
              >
                Limpar filtros
              </button>
            </div>
          ) : (
            <div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-600 border-collapse">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase font-semibold text-slate-500 tracking-wider">
                    <tr>
                      <th className="px-6 py-3">Produto</th>
                      <th className="px-6 py-3">SKU</th>
                      <th className="px-6 py-3">Cód. Barras</th>
                      <th className="px-6 py-3">Categoria</th>
                      <th className="px-6 py-3 text-center">UN</th>
                      <th className="px-6 py-3 text-right">Preço Venda</th>
                      <th className="px-6 py-3 text-center">Status</th>
                      <th className="px-6 py-3 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {products.map((prod) => (
                      <tr key={prod.id} className="hover:bg-slate-50/75 transition-colors">
                        <td className="px-6 py-4">
                          <div className="font-medium text-slate-900">{prod.name || (prod as any).nome}</div>
                          {(prod.description || (prod as any).descricao) && (
                            <div className="text-xs text-slate-400 max-w-xs truncate">{prod.description || (prod as any).descricao}</div>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-sm bg-slate-100 text-slate-800 border border-slate-200">
                            {prod.sku}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-xs font-mono text-slate-500">
                          {(prod.barcode || (prod as any).codigo_barras) ? (
                            <span className="flex items-center gap-1">
                              <Barcode className="w-3.5 h-3.5 text-slate-400" />
                              {prod.barcode || (prod as any).codigo_barras}
                            </span>
                          ) : (
                            <span className="text-slate-300">—</span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-xs">
                          <span className="inline-flex items-center gap-1 text-slate-700">
                            <Layers className="w-3 h-3 text-slate-400" />
                            {categoryMap[prod.category_id || (prod as any).categoria_id] || 'Categoria Geral'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className="text-xs font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded-sm">
                            {prod.unit || (prod as any).unidade}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right font-medium text-slate-900">
                          R$ {(prod.sale_price ?? (prod as any).preco_venda ?? 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                              (prod.active !== undefined ? prod.active : (prod as any).status === 'ATIVO')
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-rose-50 text-rose-700 border border-rose-200'
                            }`}
                          >
                            {(prod.active !== undefined ? prod.active : (prod as any).status === 'ATIVO') ? 'Ativo' : 'Inativo'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-1">
                            {/* Diagnóstico Forense */}
                            <button
                              onClick={() => setDiagnosticProductId(prod.id)}
                              title="Diagnóstico Forense de Estoque (Laudo e Livro-Razão)"
                              className="p-1.5 text-slate-500 hover:text-[#FF5F15] hover:bg-orange-50 rounded-md transition-colors"
                            >
                              <ShieldCheck className="w-4 h-4 text-[#FF5F15]" />
                            </button>

                            {/* Visualizar */}
                            <button
                              onClick={() => openViewModal(prod)}
                              title="Visualizar Detalhes"
                              className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                            >
                              <Eye className="w-4 h-4" />
                            </button>

                            {/* Duplicar */}
                            {canCreate && (
                              <button
                                onClick={() => handleDuplicate(prod)}
                                title="Duplicar Produto"
                                className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-md transition-colors"
                              >
                                <Copy className="w-4 h-4" />
                              </button>
                            )}

                            {/* Editar */}
                            {canEdit && (
                              <>
                                <button
                                  onClick={() => openEditModal(prod)}
                                  title="Editar Produto"
                                  className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                                >
                                  <Edit2 className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleToggleStatus(prod)}
                                  title={prod.active ? 'Desativar Produto' : 'Ativar Produto'}
                                  className={`p-1.5 rounded-md transition-colors ${
                                    prod.active
                                      ? 'text-slate-500 hover:text-amber-600 hover:bg-amber-50'
                                      : 'text-slate-500 hover:text-emerald-600 hover:bg-emerald-50'
                                  }`}
                                >
                                  <Power className="w-4 h-4" />
                                </button>
                              </>
                            )}

                            {/* Excluir */}
                            {canDelete && (
                              <button
                                onClick={() => handleDelete(prod)}
                                title="Excluir Produto"
                                className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Paginação */}
              <div className="p-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
                <div className="flex items-center gap-2">
                  <span>Mostrando {products.length} de {totalCount} produto(s)</span>
                  <span className="text-slate-300">|</span>
                  <div className="flex items-center gap-1">
                    <span>Exibir:</span>
                    <select
                      value={pageSize}
                      onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
                      className="border border-slate-200 rounded px-1.5 py-0.5 text-xs bg-white text-slate-700"
                    >
                      <option value="5">5</option>
                      <option value="10">10</option>
                      <option value="25">25</option>
                      <option value="50">50</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="p-1.5 border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
                    title="Página anterior"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="px-2">
                    Página <strong className="text-slate-800">{page}</strong> de <strong className="text-slate-800">{totalPages}</strong>
                  </span>
                  <button
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page >= totalPages}
                    className="p-1.5 border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
                    title="Próxima página"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* MODAL DE CADASTRO / EDIÇÃO */}
        {isFormModalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
              {/* Modal Header */}
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <h3 className="font-semibold text-slate-900 text-base flex items-center gap-2">
                  <Package className="w-5 h-5 text-blue-600" />
                  {editingProduct ? 'Editar Produto' : 'Cadastrar Novo Produto'}
                </h3>
                <button
                  onClick={() => setIsFormModalOpen(false)}
                  className="text-slate-400 hover:text-slate-600 p-1 rounded-md"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Form Body */}
              <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-6">
                {modalError && (
                  <div className="p-3 rounded-lg bg-rose-50 text-rose-800 border border-rose-200 text-sm flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                    <span>{modalError}</span>
                  </div>
                )}

                {/* Seção 1: Identificação */}
                <div>
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                    1. Identificação Principal
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="md:col-span-2">
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-sm font-medium text-slate-700">
                          Nome do Produto <span className="text-rose-500">*</span>
                        </label>
                        {isValidating && (
                          <span className="text-[11px] text-blue-600 animate-pulse">Verificando integridade...</span>
                        )}
                      </div>
                      <input
                        type="text"
                        required
                        value={formName}
                        onChange={(e) => setFormName(e.target.value)}
                        placeholder="Ex: Arroz Tipo 1 - Pacote 5kg"
                        className={`w-full px-3 py-2 border rounded-lg text-sm text-slate-900 focus:ring-2 ${
                          validationResult?.duplicity?.hasExactDuplicate && validationResult.duplicity.exactMatchField === 'NAME'
                            ? 'border-rose-400 bg-rose-50/40 focus:ring-rose-500'
                            : validationResult?.duplicity?.hasSimilarProduct
                            ? 'border-amber-400 bg-amber-50/30 focus:ring-amber-500'
                            : 'border-slate-300 focus:ring-blue-500'
                        }`}
                      />

                      {/* Alerta de duplicidade exata de nome */}
                      {validationResult?.duplicity?.hasExactDuplicate && validationResult.duplicity.exactMatchField === 'NAME' && (
                        <p className="text-xs text-rose-600 font-bold mt-1.5 flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Produto duplicado! Já existe &ldquo;{validationResult.duplicity.exactMatchProduct?.nome}&rdquo; cadastrado com SKU {validationResult.duplicity.exactMatchProduct?.sku}.
                        </p>
                      )}

                      {/* Alerta de produto similar */}
                      {validationResult?.duplicity?.hasSimilarProduct && (
                        <div className="mt-1.5 p-2 rounded-md bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
                          <div className="flex items-center gap-1 font-semibold text-amber-800">
                            <AlertCircle className="w-3.5 h-3.5" />
                            <span>Possível produto similar já existente:</span>
                          </div>
                          {validationResult.duplicity.similarProducts.map((sim, i) => (
                            <div key={i} className="flex items-center justify-between pl-4 text-[11px]">
                              <span>&ldquo;{sim.nome}&rdquo; (SKU: {sim.sku})</span>
                              <span className="font-bold text-amber-700">{sim.similarity}% similar</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Código SKU <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={formSku}
                        onChange={(e) => setFormSku(e.target.value)}
                        placeholder="Ex: ARR-001"
                        className={`w-full px-3 py-2 border rounded-lg text-sm font-mono text-slate-900 focus:ring-2 uppercase ${
                          validationResult?.duplicity?.hasExactDuplicate && validationResult.duplicity.exactMatchField === 'SKU'
                            ? 'border-rose-400 bg-rose-50/40 focus:ring-rose-500'
                            : 'border-slate-300 focus:ring-blue-500'
                        }`}
                      />
                      {validationResult?.duplicity?.hasExactDuplicate && validationResult.duplicity.exactMatchField === 'SKU' ? (
                        <p className="text-xs text-rose-600 font-bold mt-1">
                          SKU já em uso por &ldquo;{validationResult.duplicity.exactMatchProduct?.nome}&rdquo;.
                        </p>
                      ) : validationResult?.sku?.sanitized && validationResult.sku.sanitized !== formSku.trim().toUpperCase() ? (
                        <div className="mt-1 flex items-center justify-between text-xs text-blue-600">
                          <span>Padronização: {validationResult.sku.sanitized}</span>
                          <button
                            type="button"
                            onClick={() => setFormSku(validationResult?.sku?.sanitized || '')}
                            className="text-[11px] font-bold underline hover:text-blue-800"
                          >
                            Aplicar
                          </button>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400 mt-1">Identificador interno único.</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Código de Barras (EAN / GTIN)
                      </label>
                      <input
                        type="text"
                        value={formBarcode}
                        onChange={(e) => setFormBarcode(e.target.value)}
                        placeholder="Ex: 7891234567890"
                        className={`w-full px-3 py-2 border rounded-lg text-sm font-mono text-slate-900 focus:ring-2 ${
                          formBarcode.trim() && validationResult?.barcode
                            ? validationResult.barcode.valid
                              ? 'border-emerald-400 bg-emerald-50/30 focus:ring-emerald-500'
                              : 'border-rose-400 bg-rose-50/40 focus:ring-rose-500'
                            : 'border-slate-300 focus:ring-blue-500'
                        }`}
                      />
                      {formBarcode.trim() && validationResult?.barcode && (
                        <p className={`text-xs mt-1 font-medium ${validationResult.barcode.valid ? 'text-emerald-600' : 'text-rose-600'}`}>
                          {validationResult.barcode.valid ? (
                            `✓ Código GS1 ${validationResult.barcode.type || 'EAN'} Válido (Checksum OK)`
                          ) : (
                            validationResult.barcode.reason
                          )}
                        </p>
                      )}
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-sm font-medium text-slate-700">
                          Categoria <span className="text-rose-500">*</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => setShowQuickCategory(!showQuickCategory)}
                          className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Nova Categoria Rápida
                        </button>
                      </div>

                      {(showQuickCategory || categories.length === 0) && (
                        <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-lg space-y-2 mb-2 animate-in fade-in duration-150">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-blue-900">
                              {categories.length === 0
                                ? 'Nenhuma categoria cadastrada. Crie sua primeira categoria agora:'
                                : 'Criar Categoria Rápida'}
                            </span>
                            {categories.length > 0 && (
                              <button
                                type="button"
                                onClick={() => setShowQuickCategory(false)}
                                className="text-xs text-slate-400 hover:text-slate-600 cursor-pointer"
                              >
                                Fechar
                              </button>
                            )}
                          </div>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              placeholder="Nome da categoria (ex: Bebidas, Alimentos...)"
                              value={quickCategoryName}
                              onChange={(e) => setQuickCategoryName(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleCreateQuickCategory();
                                }
                              }}
                              className="flex-1 px-3 py-1.5 text-xs bg-white border border-blue-300 rounded-md text-slate-900 focus:ring-2 focus:ring-blue-500"
                            />
                            <button
                              type="button"
                              disabled={quickCategoryLoading || !quickCategoryName.trim()}
                              onClick={handleCreateQuickCategory}
                              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-md transition-colors disabled:opacity-50 flex items-center gap-1 shrink-0 cursor-pointer"
                            >
                              {quickCategoryLoading ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <Plus className="w-3 h-3" />
                              )}
                              Criar e Selecionar
                            </button>
                          </div>
                        </div>
                      )}

                      <select
                        required
                        value={formCategoryId}
                        onChange={(e) => setFormCategoryId(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:ring-2 focus:ring-blue-500 bg-white"
                      >
                        <option value="" disabled>Selecione uma categoria...</option>
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name || c.nome} {!c.active ? '(Inativa)' : ''}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Unidade de Medida <span className="text-rose-500">*</span>
                      </label>
                      <select
                        required
                        value={formUnit}
                        onChange={(e) => setFormUnit(e.target.value as UnitType)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:ring-2 focus:ring-blue-500 bg-white"
                      >
                        {Object.entries(UNIT_LABELS).map(([val, label]) => (
                          <option key={val} value={val}>{label}</option>
                        ))}
                      </select>
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Descrição Detalhada (Opcional)
                      </label>
                      <textarea
                        rows={2}
                        value={formDescription}
                        onChange={(e) => setFormDescription(e.target.value)}
                        placeholder="Especificações do produto, marca, apresentação..."
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Seção 2: Precificação */}
                <div>
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                    2. Valores Comerciais
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Preço de Custo (R$)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={formCostPrice}
                        onChange={(e) => setFormCostPrice(e.target.value)}
                        placeholder="0,00"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Preço de Venda (R$) <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        required
                        value={formSalePrice}
                        onChange={(e) => setFormSalePrice(e.target.value)}
                        placeholder="0,00"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:ring-2 focus:ring-blue-500 font-semibold text-emerald-700"
                      />
                    </div>

                    {marginPercent && (
                      <div className="md:col-span-2 bg-emerald-50 text-emerald-800 text-xs px-3 py-2 rounded-lg border border-emerald-200">
                        Margem bruta estimada: <strong>{marginPercent}%</strong> sobre o preço de venda.
                      </div>
                    )}
                  </div>
                </div>

                {/* Seção 3: Parâmetros de Estoque */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                      3. Parâmetros de Estoque (Configuração)
                    </h4>
                  </div>
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg mb-3 text-xs text-slate-600">
                    <p>
                      <strong>Nota da Fase 1:</strong> Estes campos configuram os limites operacionais recomendados.
                      O saldo físico e as movimentações de entrada/saída serão operados na Fase 2.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Estoque Mínimo
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={formMinStock}
                        onChange={(e) => setFormMinStock(e.target.value)}
                        placeholder="Ex: 10"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:ring-2 focus:ring-blue-500"
                      />
                      <p className="text-xs text-slate-400 mt-1">Gatilho de reposição operacional.</p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Estoque Máximo
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={formMaxStock}
                        onChange={(e) => setFormMaxStock(e.target.value)}
                        placeholder="Ex: 500"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:ring-2 focus:ring-blue-500"
                      />
                      <p className="text-xs text-slate-400 mt-1">Limite físico/financeiro do armazém.</p>
                    </div>
                  </div>
                </div>

                {/* Status */}
                <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                  <input
                    type="checkbox"
                    id="productActive"
                    checked={formActive}
                    onChange={(e) => setFormActive(e.target.checked)}
                    className="w-4 h-4 text-blue-600 border-slate-300 rounded-sm focus:ring-blue-500"
                  />
                  <label htmlFor="productActive" className="text-sm font-medium text-slate-700">
                    Produto Ativo no Catálogo
                  </label>
                </div>

                {/* Modal Footer */}
                <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsFormModalOpen(false)}
                    className="px-4 py-2 border border-slate-300 text-slate-700 font-medium rounded-lg text-sm hover:bg-slate-50 transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={modalLoading}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg text-sm transition-colors shadow-sm disabled:opacity-50"
                  >
                    {modalLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                    {editingProduct ? 'Salvar Alterações' : 'Cadastrar Produto'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL DE VISUALIZAÇÃO DE DETALHES */}
        {isViewModalOpen && viewingProduct && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div className="flex items-center gap-2">
                  <Package className="w-5 h-5 text-blue-600" />
                  <h3 className="font-semibold text-slate-900">Detalhes do Produto</h3>
                </div>
                <button
                  onClick={() => setIsViewModalOpen(false)}
                  className="text-slate-400 hover:text-slate-600 p-1 rounded-md"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <div>
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Nome</span>
                  <p className="text-lg font-bold text-slate-900 mt-0.5">{viewingProduct.name}</p>
                </div>

                <div className="grid grid-cols-2 gap-4 py-3 border-y border-slate-100">
                  <div>
                    <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">SKU</span>
                    <p className="font-mono text-sm font-semibold text-slate-800 mt-0.5">{viewingProduct.sku}</p>
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Código de Barras</span>
                    <p className="font-mono text-sm text-slate-800 mt-0.5">{viewingProduct.barcode || '—'}</p>
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Categoria</span>
                    <p className="text-sm font-medium text-slate-800 mt-0.5">
                      {categoryMap[viewingProduct.category_id] || 'Não informada'}
                    </p>
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Unidade</span>
                    <p className="text-sm font-medium text-slate-800 mt-0.5">
                      {UNIT_LABELS[viewingProduct.unit]}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 py-1">
                  <div>
                    <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Preço de Venda</span>
                    <p className="text-base font-bold text-emerald-600 mt-0.5">
                      R$ {viewingProduct.sale_price.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Preço de Custo</span>
                    <p className="text-sm font-medium text-slate-700 mt-0.5">
                      {viewingProduct.cost_price !== undefined
                        ? `R$ ${viewingProduct.cost_price.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                        : '—'}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 py-3 border-t border-slate-100 text-xs">
                  <div>
                    <span className="text-slate-400 uppercase tracking-wider">Estoque Mínimo:</span>
                    <p className="font-semibold text-slate-700 mt-0.5">{viewingProduct.min_stock ?? 'Não definido'}</p>
                  </div>
                  <div>
                    <span className="text-slate-400 uppercase tracking-wider">Estoque Máximo:</span>
                    <p className="font-semibold text-slate-700 mt-0.5">{viewingProduct.max_stock ?? 'Não definido'}</p>
                  </div>
                  <div>
                    <span className="text-slate-400 uppercase tracking-wider">Status:</span>
                    <p className="font-semibold text-slate-700 mt-0.5">{viewingProduct.active ? 'Ativo' : 'Inativo'}</p>
                  </div>
                  <div>
                    <span className="text-slate-400 uppercase tracking-wider">Criado em:</span>
                    <p className="font-semibold text-slate-700 mt-0.5">
                      {new Date(viewingProduct.created_at).toLocaleDateString('pt-BR')}
                    </p>
                  </div>
                </div>

                {viewingProduct.description && (
                  <div className="pt-2 border-t border-slate-100">
                    <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Descrição</span>
                    <p className="text-sm text-slate-600 mt-1 whitespace-pre-line">{viewingProduct.description}</p>
                  </div>
                )}
              </div>

              <div className="px-6 py-3 bg-slate-50 border-t border-slate-100 flex justify-end">
                <button
                  type="button"
                  onClick={() => setIsViewModalOpen(false)}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-medium rounded-lg text-sm transition-colors"
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal de Diagnóstico Forense de Estoque (Laudo e Livro-Razão) */}
        <StockDiagnosticModal
          productId={diagnosticProductId}
          isOpen={!!diagnosticProductId}
          onClose={() => setDiagnosticProductId(null)}
        />
      </div>
    </AppLayout>
  );
}
