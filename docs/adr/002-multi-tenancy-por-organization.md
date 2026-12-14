# ADR-002 — Multi-Tenancy por Organization

## Status
ACEITO

## Contexto
O sistema é um SaaS multi-tenant que atende diversas empresas e distribuidoras simultaneamente.

## Decisão
Cada empresa será representada por uma organization.

Todos os dados empresariais devem possuir `organization_id`.

Nenhum usuário poderá acessar dados de outra organização.

A validação ocorrerá no backend/banco.

O frontend não será considerado camada de segurança.

## Consequência
Isolamento absoluto de dados entre tenants em nível de banco de dados e regras de acesso do backend.
