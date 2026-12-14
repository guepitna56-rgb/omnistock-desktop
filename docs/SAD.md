# SAD — Software Architecture Document

## 1. ARQUITETURA

Aplicação SaaS web multi-tenant.

Arquitetura inicial:

```
Frontend
   ↓
API / Backend
   ↓
Banco de dados
   ↓
Serviços auxiliares
```

---

# 2. FRONTEND

Tecnologia:
- React
- TypeScript
- Next.js (App Router) / Modular Monolith

Arquitetura baseada em módulos.

Estrutura de diretórios:

```
src/
├── app/
├── components/
├── modules/
│   ├── dashboard/
│   ├── products/
│   ├── inventory/
│   ├── purchases/
│   ├── suppliers/
│   ├── customers/
│   ├── orders/
│   ├── picking/
│   ├── checking/
│   ├── shipping/
│   ├── warehouse/
│   ├── users/
│   └── reports/
├── services/
├── hooks/
├── lib/
├── types/
└── utils/
```

---

# 3. PRINCÍPIO DE MÓDULOS

Cada módulo deve possuir:

- páginas / telas;
- componentes específicos;
- tipos;
- serviços;
- regras próprias.

Componentes realmente compartilhados devem permanecer em:
`components/`

Não mover regras de negócio para componentes genéricos.

---

# 4. BANCO DE DADOS

Entidades principais:

- `organizations`
- `users`
- `roles`
- `permissions`

- `products`
- `categories`
- `units`

- `warehouses`
- `warehouse_locations`
- `stock_balances`
- `stock_movements`

- `suppliers`
- `purchase_orders`
- `purchase_items`

- `customers`
- `price_tables`

- `sales_orders`
- `sales_order_items`

- `picking_tasks`
- `picking_items`

- `checking_tasks`
- `checking_items`

- `shipments`

- `inventory_sessions`
- `inventory_items`

- `audit_logs`

---

# 5. RELACIONAMENTO PRINCIPAL

```
Organization (organization_id)
    ↓
Users

Organization
    ↓
Products
    ↓
Stock (stock_balances + stock_movements)

Organization
    ↓
Customers
    ↓
Orders
    ↓
Order Items
    ↓
Picking
    ↓
Checking
    ↓
Shipping

Organization
    ↓
Suppliers
    ↓
Purchases
    ↓
Stock Entry
```

---

# 6. ESTOQUE

Não utilizar apenas um campo "stock" no produto como fonte única de verdade.

O saldo deve ser derivado/controlado por movimentações e saldos por depósito.

Exemplo:
- `product`
- `warehouse`
- `quantity`

Movimentação:
`stock_movement`
- `id`
- `organization_id`
- `product_id`
- `warehouse_id`
- `type`
- `quantity`
- `reference_type`
- `reference_id`
- `user_id`
- `created_at`

---

# 7. STATUS

Status devem ser definidos como enums/constantes centralizadas.
Nunca espalhar strings arbitrárias pelo código.

Exemplo:

`OrderStatus`:
- `DRAFT`
- `CONFIRMED`
- `PICKING`
- `PICKED`
- `CHECKING`
- `CHECKED`
- `READY_TO_SHIP`
- `SHIPPED`
- `COMPLETED`
- `CANCELLED`

---

# 8. MULTI-TENANCY

Toda query empresarial deve considerar:
`organization_id`

Nunca consultar entidades empresariais sem aplicar o contexto do tenant.
A segurança não pode depender exclusivamente do frontend.

---

# 9. AUTENTICAÇÃO

Usuário autenticado deve possuir:
- `user_id`;
- `organization_id`;
- `role`;
- `permissions`.

Sessão deve ser validada pelo backend.

---

# 10. AUTORIZAÇÃO

Permissões devem ser aplicadas em três níveis:
1. Interface
2. Backend
3. Banco

Ocultar botão não representa segurança.

---

# 11. AUDITORIA

Eventos críticos devem gerar `audit_log`:
```json
{
  "user_id": "string",
  "organization_id": "string",
  "action": "string",
  "entity": "string",
  "entity_id": "string",
  "before": {},
  "after": {},
  "timestamp": "ISO8601"
}
```

Não armazenar dados sensíveis desnecessariamente.

---

# 12. TRANSAÇÕES

Operações que alteram múltiplas entidades devem utilizar transação quando suportado.

Exemplo: Confirmar recebimento:
`Compra` + `Itens recebidos` + `Movimentações de estoque` devem permanecer consistentes.

---

# 13. IDEMPOTÊNCIA

Operações críticas não devem ser executadas duas vezes por acidente.
Exemplo: Recebimento de compra — se o usuário clicar duas vezes, não pode duplicar o estoque.

---

# 14. CONCORRÊNCIA

O sistema deve considerar múltiplos usuários trabalhando simultaneamente.
Exemplo: Dois operadores tentando separar o mesmo pedido — a aplicação deve impedir inconsistências através de locks ou status transicionais atômicos.

---

# 15. PERFORMANCE

Priorizar:
- paginação;
- busca server-side quando necessário;
- índices;
- queries específicas;
- carregamento sob demanda.

Não carregar milhares de registros desnecessariamente.

---

# 16. FRONTEND STATE

Separar:
- UI state
- Business state
- Server state

Evitar manter cópias inconsistentes do estoque no frontend.

---

# 17. ERROS

Erros devem ser tratados em:
`Frontend` ↓ `API` ↓ `Banco`

Nunca esconder erros silenciosamente. O usuário deve receber mensagem compreensível. Logs técnicos devem permanecer separados da mensagem apresentada ao usuário.

---

# 18. INTEGRAÇÕES FUTURAS

Arquitetura deve permitir posteriormente:
- emissão fiscal (NF-e / NFC-e);
- leitores de código de barras;
- WhatsApp;
- marketplaces;
- transportadoras;
- gateways de pagamento;
- APIs externas.

Essas integrações NÃO devem fazer parte do MVP sem necessidade.

---

# 19. ESCALABILIDADE

A arquitetura deve permitir crescimento de empresas, usuários, produtos, pedidos e movimentações.
Não criar microserviços prematuramente. Começar com arquitetura modular monolítica.

---

# 20. BACKUP

Dados críticos devem possuir estratégia de backup. Nenhuma funcionalidade deve assumir que dados podem ser recuperados apenas pelo frontend.

---

# 21. TESTES

Camadas:
- Unitários: regras de negócio
- Integração: banco/API
- E2E: fluxos reais do usuário

Fluxos prioritários:
1. Cadastro de produto
2. Entrada de estoque
3. Criação de pedido
4. Confirmação
5. Separação
6. Conferência
7. Expedição
8. Inventário

---

# 22. REGRA ARQUITETURAL

Não criar microserviços, filas ou infraestrutura complexa sem necessidade comprovada.
Arquitetura inicial: **Modular Monolith + API + Database**.

---

# 23. EVOLUÇÃO

Quando uma decisão estrutural precisar mudar:
1. analisar impacto;
2. criar/atualizar ADR;
3. atualizar SAD;
4. implementar;
5. testar;
6. verificar regressões.
