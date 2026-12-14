# Requisitos Operacionais Detalhados — OmniStock SaaS

Este documento consolida os 60 requisitos operacionais estritos para o funcionamento real do SaaS de gestão para distribuidoras.

---

## O Fluxo Principal Obrigatório (Ponta a Ponta)
$$\text{Cadastrar Fornecedor} \rightarrow \text{Criar Compra} \rightarrow \text{Receber Mercadoria} \rightarrow \text{Entrada no Estoque} \rightarrow \text{Cadastrar Cliente} \rightarrow \text{Criar Pedido} \rightarrow \text{Reservar Estoque} \rightarrow \text{Separar Pedido (Picking)} \rightarrow \text{Conferir Pedido} \rightarrow \text{Liberar Expedição} \rightarrow \text{Expedir} \rightarrow \text{Finalizar Pedido} \rightarrow \text{Registrar Histórico/Kardex}$$

---

## Módulos Principais
1. **Dashboard Operacional:** Indicadores reais calculados a partir das transações ativas.
2. **Empresa & Multi-tenancy:** Segregação estrita por `organization_id`.
3. **Usuários & Perfis (RBAC):** Administrador, Gerente, Estoquista, Vendedor, Conferente, Expedição.
4. **Produtos, Categorias, Marcas & Unidades:** Cadastro completo com dimensões, custos, margens e localização física.
5. **Depósitos & Endereçamento:** Múltiplos depósitos e endereçamento detalhado (Corredor, Rua, Estante, Prateleira, Posição).
6. **Estoque, Reserva e Saldo Disponível:** Cálculo: $\text{Estoque Disponível} = \text{Estoque Físico} - \text{Estoque Reservado}$.
7. **Movimentações Auditáveis (Kardex):** Nenhuma alteração silenciosa de saldo.
8. **Fornecedores & Compras:** Pedidos de compra com ciclo de 7 status e recebimento conferido com geração de entrada de estoque.
9. **Clientes & Vendedores:** Histórico de compras, limites de crédito e tabelas de preços.
10. **Pedidos de Venda:** Máquina de estados estrita com reserva de saldo.
11. **Separação (Picking):** Rota física no galpão, conferência item a item e registro de divergência.
12. **Conferência:** Validação obrigatória antes de liberar para expedição.
13. **Expedição:** Volumes, peso, transportadora/motorista e baixa física no estoque.
14. **Inventário Físico:** Confronto Sistema vs Contado com aplicação auditada de ajustes.
15. **Auditoria (`audit_logs`):** Quem fez, o que fez, quando fez, valor anterior e posterior.
