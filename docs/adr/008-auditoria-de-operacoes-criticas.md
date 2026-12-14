# ADR-008 — Auditoria de Operações Críticas

## Status
ACEITO

## Decisão
Operações críticas deverão gerar registros de auditoria (`audit_logs`).

Incluem:
- alteração de estoque;
- inventário;
- cancelamento;
- alteração de pedido;
- mudança de status;
- alteração de permissões;
- exclusões relevantes.

## Objetivo
Permitir descobrir quem fez o quê, quando e em qual registro com rastreabilidade total.
