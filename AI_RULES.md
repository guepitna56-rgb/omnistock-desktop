# AI RULES — Sistema de Gestão para Distribuidoras

## 1. OBJETIVO DO PRODUTO

Este sistema é um SaaS operacional para distribuidoras.

O foco principal é:

- Controle de estoque
- Movimentação de produtos
- Compras
- Fornecedores
- Clientes
- Pedidos
- Separação
- Conferência
- Expedição
- Inventário
- Controle operacional
- Relatórios

O sistema NÃO deve ser tratado como um ERP genérico.

Priorize simplicidade operacional, velocidade e confiabilidade.

---

## 2. REGRA PRINCIPAL

Nunca implementar uma funcionalidade apenas porque ela "parece útil".

Antes de criar qualquer funcionalidade, verificar:

1. Qual problema operacional ela resolve?
2. Quem utiliza?
3. Em qual fluxo ela participa?
4. Quais dados ela altera?
5. Quais outros módulos dependem dela?
6. Existe uma decisão arquitetural documentada?

Se não houver justificativa clara, NÃO implementar.

---

## 3. PROIBIDO INVENTAR DADOS

Nunca utilizar:

- empresas fictícias;
- clientes fictícios;
- produtos fictícios;
- pedidos fictícios;
- valores fictícios;
- métricas fictícias;
- gráficos falsos;
- nomes como "Acme Corp";
- dados estáticos apresentados como dados reais.

Durante desenvolvimento, utilizar claramente:

- estados vazios;
- dados de demonstração explicitamente identificados;
- mocks somente quando necessários para desenvolvimento.

Nunca apresentar mock como informação real.

---

## 4. PROIBIDO CRIAR ELEMENTOS ESTÁTICOS FALSOS

Botões devem executar ações reais.

Filtros devem funcionar.

Busca deve funcionar.

Paginação deve funcionar.

Formulários devem salvar.

Editar deve editar.

Excluir deve respeitar as regras de negócio.

Dashboards devem utilizar dados reais do banco ou estado explicitamente identificado como demonstração.

Não criar:

- botões decorativos;
- cards sem função;
- gráficos sem origem de dados;
- filtros que não filtram;
- CRUDs que não persistem.

---

## 5. REGRA DE ARQUITETURA

Antes de alterar qualquer módulo:

1. identificar o módulo;
2. localizar seus arquivos;
3. entender suas dependências;
4. verificar ADRs relacionados;
5. verificar o SAD;
6. verificar possíveis impactos.

Não modificar arquivos de outros módulos sem necessidade.

---

## 6. ISOLAMENTO DE MÓDULOS

Cada módulo deve possuir responsabilidade clara.

Exemplo:

- **Produtos**: cadastro e informações do produto.
- **Estoque**: movimentação e saldo.
- **Pedidos**: venda/pedido e seus estados.
- **Separação**: picking.
- **Conferência**: validação dos itens.
- **Expedição**: preparação para saída.

Não duplicar regras de negócio entre módulos.

---

## 7. ESTOQUE

O estoque deve possuir histórico de movimentação.

Nunca alterar silenciosamente o saldo.

Toda alteração deve possuir:

- tipo de movimentação;
- produto;
- quantidade;
- usuário;
- data/hora;
- origem;
- destino quando aplicável;
- observação quando necessária.

Movimentações devem ser auditáveis.

---

## 8. PEDIDOS

Pedido possui ciclo de vida definido:

`RASCUNHO` → `CONFIRMADO` → `EM_SEPARACAO` → `SEPARADO` → `EM_CONFERENCIA` → `CONFERIDO` → `EXPEDIDO` → `FINALIZADO`

Pedidos cancelados devem possuir tratamento específico.

Nunca alterar status arbitrariamente.

---

## 9. SEPARAÇÃO

Separação deve trabalhar sobre pedidos existentes.

Nunca criar uma segunda fonte de verdade para produtos.

O separador deve conseguir identificar:

- pedido;
- cliente;
- produto;
- quantidade solicitada;
- quantidade separada;
- localização;
- divergência.

---

## 10. CONFERÊNCIA

A conferência deve validar o que foi separado contra o pedido.

Não assumir que "separado" significa "conferido".

Divergências devem ser registradas.

---

## 11. EXPEDIÇÃO

A expedição só deve utilizar pedidos elegíveis segundo as regras de negócio.

Toda expedição deve possuir rastreabilidade.

---

## 12. UX

Interface deve ser:

- profissional;
- limpa;
- rápida;
- objetiva;
- responsiva;
- adequada para operação diária.

Evitar:

- excesso de cards;
- excesso de bordas arredondadas;
- animações desnecessárias;
- telas visualmente futuristas;
- gradientes exagerados;
- elementos decorativos sem função.

Priorizar produtividade.

---

## 13. FORMULÁRIOS

Formulários devem:

- validar dados;
- informar erros;
- impedir dados inválidos;
- possuir estados de loading;
- possuir feedback de sucesso;
- possuir feedback de erro;
- preservar dados quando houver erro de submissão.

---

## 14. BANCO DE DADOS

Não duplicar informações desnecessariamente.

Definir claramente:

- entidades;
- relacionamentos;
- identificadores;
- timestamps;
- status;
- regras de integridade.

Nunca armazenar valores derivados sem necessidade.

---

## 15. SEGURANÇA

Todo dado deve respeitar o tenant da empresa.

Usuário de uma distribuidora nunca pode acessar dados de outra.

Permissões devem ser aplicadas no backend/banco, não apenas escondendo elementos da interface.

---

## 16. MULTI-TENANCY

O sistema deve ser multi-tenant desde a arquitetura inicial.

Toda entidade empresarial deve estar vinculada à organização/tenant correspondente.

Nunca assumir tenant fixo.

---

## 17. ALTERAÇÕES DE CÓDIGO

Antes de editar:

- ler o código existente;
- entender o fluxo;
- identificar dependências;
- preservar funcionalidades existentes.

Não reescrever arquivos inteiros quando uma alteração localizada for suficiente.

---

## 18. NÃO QUEBRAR FUNCIONALIDADES

Uma nova funcionalidade não pode remover ou quebrar funcionalidades existentes sem autorização explícita.

Depois de alterações importantes, verificar:

- navegação;
- autenticação;
- CRUD;
- persistência;
- permissões;
- responsividade;
- integrações;
- fluxos relacionados.

---

## 19. TESTES

Toda funcionalidade importante deve ser testada como um usuário real.

Testar:

- caminho feliz;
- dados inválidos;
- dados vazios;
- erros;
- permissões;
- estados de loading;
- estados de erro;
- persistência;
- atualização da interface.

---

## 20. REGRA CONTRA OVERENGINEERING

Não criar arquitetura complexa sem necessidade.

Preferir:

solução simples + correta + escalável

em vez de:

solução complexa + prematura.

---

## 21. ANTES DE IMPLEMENTAR

Sempre responder internamente:

- O que estou alterando?
- Por que?
- Qual módulo pertence?
- Qual banco será afetado?
- Qual regra de negócio será criada?
- Quais funcionalidades existentes podem ser afetadas?

---

## 22. DOCUMENTAÇÃO

Decisões arquiteturais relevantes devem ser registradas em ADR.

Alterações estruturais importantes devem atualizar o SAD.

Regras permanentes do projeto devem permanecer nas AI RULES.

---

## 23. REGRA FINAL

Quando houver dúvida entre:

"adicionar mais funcionalidades"

e

"melhorar a confiabilidade da funcionalidade existente",

priorizar confiabilidade.
