# ADR-001 — Arquitetura Modular Monolítica

## Status
ACEITO

## Contexto

O produto está em fase inicial e precisa evoluir rapidamente sem introduzir complexidade operacional desnecessária.

## Decisão

Utilizar arquitetura modular monolítica.

Cada domínio possuirá responsabilidade própria.

## Domínios

- Produtos
- Estoque
- Compras
- Fornecedores
- Clientes
- Pedidos
- Separação
- Conferência
- Expedição
- Inventário
- Relatórios

## Consequência

O sistema permanece simples de desenvolver e implantar.

A separação lógica permite evolução futura sem exigir microserviços prematuramente.
