# ADR-006 — Proibição de Dados Fictícios na Produção

## Status
ACEITO

## Decisão
O sistema não deve apresentar dados fictícios como se fossem reais.

Ambiente de demonstração poderá utilizar dados mockados, desde que explicitamente identificados.

Produção deverá utilizar exclusivamente dados reais da organização.

## Consequência
Garantia de confiabilidade dos dados, conformidade com as AI RULES e uso consistente de estados vazios.
