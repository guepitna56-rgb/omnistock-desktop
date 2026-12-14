# SDR — System Design Requirements

## 1. VISÃO

Criar uma plataforma SaaS para gestão operacional de distribuidoras.

O sistema deve centralizar:

- produtos;
- estoque;
- fornecedores;
- compras;
- clientes;
- pedidos;
- separação;
- conferência;
- expedição;
- inventário;
- usuários;
- relatórios.

---

# 2. PERFIS

## Administrador

Responsável pela empresa.

Pode:

- configurar empresa;
- usuários;
- permissões;
- produtos;
- estoque;
- fornecedores;
- clientes;
- pedidos;
- relatórios.

## Estoquista

Pode:

- consultar estoque;
- registrar movimentações;
- realizar inventário;
- separar pedidos;
- registrar divergências.

## Separador

Pode:

- visualizar pedidos atribuídos;
- executar separação;
- informar quantidade separada;
- registrar divergência.

## Conferente

Pode:

- conferir pedidos;
- validar quantidades;
- registrar divergências;
- liberar pedido.

## Expedição

Pode:

- visualizar pedidos liberados;
- registrar expedição;
- finalizar saída.

## Vendedor

Pode:

- consultar clientes;
- criar pedidos;
- acompanhar pedidos;
- consultar produtos e preços.

---

# 3. MÓDULOS

## Dashboard

Indicadores:

- pedidos pendentes;
- pedidos em separação;
- pedidos aguardando conferência;
- pedidos prontos para expedição;
- produtos abaixo do estoque mínimo;
- produtos sem estoque;
- movimentações recentes.

---

## Produtos

Campos mínimos:

- ID;
- SKU;
- código de barras;
- nome;
- descrição;
- categoria;
- unidade;
- custo;
- preço;
- estoque mínimo;
- ativo/inativo.

Possíveis extensões:

- lote;
- validade;
- peso;
- dimensões;
- localização;
- fornecedor.

---

# 4. ESTOQUE

Operações:

- entrada;
- saída;
- ajuste;
- transferência;
- inventário.

Cada movimentação deve possuir histórico.

Tipos:

- `ENTRADA_COMPRA`
- `ENTRADA_AJUSTE`
- `SAIDA_PEDIDO`
- `SAIDA_AJUSTE`
- `TRANSFERENCIA`
- `INVENTARIO`

---

# 5. DEPÓSITOS

O sistema deve permitir múltiplos locais de estoque.

Exemplo:

```
Empresa
 ├── Depósito principal
 ├── Depósito secundário
 └── Loja
```

Cada estoque deve ser associado a um depósito.

---

# 6. COMPRAS

Fluxo:

`RASCUNHO` → `SOLICITADA` → `APROVADA` → `PEDIDA` → `RECEBIDA` → `FINALIZADA`

Recebimento deve atualizar estoque.

---

# 7. FORNECEDORES

Informações:

- razão social;
- nome fantasia;
- CNPJ;
- telefone;
- email;
- endereço;
- contato;
- observações.

Histórico:

- compras;
- produtos;
- valores;
- última compra.

---

# 8. CLIENTES

Informações:

- nome;
- documento;
- telefone;
- email;
- endereço;
- tabela de preço;
- limite;
- status.

Histórico:

- pedidos;
- compras;
- pagamentos, quando o módulo financeiro existir.

---

# 9. PEDIDOS

Pedido deve possuir:

- número;
- cliente;
- vendedor;
- itens;
- quantidade;
- preço;
- desconto;
- total;
- status;
- observações;
- datas.

---

# 10. PICKING

O sistema deve transformar pedidos confirmados em tarefas de separação.

Cada tarefa deve informar:

- pedido;
- produto;
- localização;
- quantidade;
- quantidade separada.

---

# 11. CONFERÊNCIA

Conferência deve validar:

- produto;
- quantidade;
- pedido;
- divergência.

Resultado:

`APROVADO` ou `DIVERGÊNCIA`

---

# 12. EXPEDIÇÃO

Pedido conferido pode ser encaminhado para expedição.

Registrar:

- data;
- usuário;
- pedido;
- volumes;
- observação;
- transportadora/motorista quando aplicável.

---

# 13. INVENTÁRIO

Permitir:

- iniciar inventário;
- contar produtos;
- registrar quantidade encontrada;
- comparar com sistema;
- registrar divergência;
- aplicar ajuste.

Nunca alterar estoque sem histórico.

---

# 14. RELATÓRIOS

Inicialmente:

- posição de estoque;
- movimentações;
- produtos mais movimentados;
- produtos sem estoque;
- produtos abaixo do mínimo;
- pedidos por período;
- compras por fornecedor.

---

# 15. MULTI-TENANCY

Toda empresa representa um tenant.

Dados devem ser isolados por tenant.

Nenhum usuário pode acessar dados pertencentes a outra empresa.

---

# 16. AUDITORIA

Registrar eventos relevantes:

- criação;
- alteração;
- exclusão;
- mudança de status;
- movimentação de estoque;
- inventário;
- alteração de permissões.

---

# 17. RESPONSIVIDADE

Interface deve funcionar em:

- desktop;
- notebook;
- tablet;
- celular.

A operação de estoque deve ser especialmente otimizada para tablets.

---

# 18. PRINCÍPIOS

1. Estoque é rastreável.
2. Pedidos possuem estados.
3. Status possuem regras.
4. Dados pertencem a um tenant.
5. Alterações importantes possuem auditoria.
6. Interface não deve conter dados fictícios.
7. Toda ação importante deve ter feedback.
