# ADR-004 — Máquina de Estados dos Pedidos

## Status
ACEITO

## Decisão
Pedidos utilizarão estados controlados.

Fluxo inicial:

`DRAFT` → `CONFIRMED` → `PICKING` → `PICKED` → `CHECKING` → `CHECKED` → `READY_TO_SHIP` → `SHIPPED` → `COMPLETED`

`CANCELLED` será um estado especial.

Mudanças inválidas de estado devem ser rejeitadas.

## Consequência
Garantia de integridade do processo de expedição e impedimento de saltos arbitrários de etapas operacionais.
