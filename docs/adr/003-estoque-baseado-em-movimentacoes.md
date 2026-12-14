# ADR-003 — Estoque Baseado em Movimentações

## Status
ACEITO

## Decisão
O sistema não tratará o estoque apenas como um número editável.

Toda alteração relevante deverá gerar uma movimentação.

Tipos iniciais:
- entrada;
- saída;
- ajuste;
- transferência;
- inventário.

## Objetivo
Garantir rastreabilidade e auditoria completa do saldo físico por depósito.
