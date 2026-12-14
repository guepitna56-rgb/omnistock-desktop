# ADR-009 — Operações Críticas Idempotentes

## Status
ACEITO

## Decisão
Operações que alteram estoque ou estados críticos devem impedir duplicidade causada por:
- duplo clique;
- retry;
- refresh;
- problemas de rede;
- reenvio de requisição.

## Exemplo
Uma mesma entrada de compra não pode gerar duas entradas de estoque.
Transações com chaves de idempotência e locks transacionais devem ser adotadas.
