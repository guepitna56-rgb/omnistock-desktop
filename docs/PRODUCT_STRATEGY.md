# Visão Estratégica do Produto — OmniStock SaaS

## 1. Posicionamento de Mercado
> **"Controle o estoque, pedidos e expedição da sua distribuidora em um só lugar."**

O OmniStock **não** é um ERP genérico e burocrático. É um **SaaS operacional de chão de galpão e distribuição**.

### O Problema Real que Resolvemos
Substituir o caos operacional em distribuidoras de pequeno e médio porte que operam com:
- Planilhas de Excel desatualizadas;
- Pedidos anotados no WhatsApp;
- Sistemas legados lentos e sem mobilidade;
- Erros constantes na separação e conferência manual de carga.

**Objetivo de Validação do MVP:**
> *"Consigo colocar uma pequena/média distribuidora para controlar estoque e pedidos sem depender de planilhas?"*

---

## 2. Nichos Prioritários para Validação (Alto Giro & Recorrência)
Setores onde o fluxo diário é repetitivo e a dor de estoque/pedidos é crítica:
1. **Distribuidoras de Alimentos & Bebidas** (giro alto, data de validade, lotes e fardos/caixas).
2. **Produtos de Limpeza & Higiene Profissional** (pedidos recorrentes para condomínios, empresas e comércios).
3. **Embalagens & Descartáveis** (alto volume de caixas, múltiplos SKUs e clientes regulares).
4. **Auto-peças & Materiais Elétricos** (localização física em prateleiras é vital para encontrar peças).

---

## 3. O Diferencial Central (Core Killer Feature): Separação Guiada (Picking)

Em vez de entregar uma folha de papel confusa para o estoquista, o separador acessa o pedido no tablet ou celular:

```
Pedido #1842 — Supermercado Central
12 Itens para Coleta

[ ] Item 1: Óleo de Soja 900ml (Cx c/ 20)
    Local: Corredor A ➔ Prateleira 03 ➔ Posição 07
    Qtd: 10 caixas
    [Separar Item]

[ ] Item 2: Arroz Tipo 1 5kg (Fardo c/ 6)
    Local: Corredor B ➔ Prateleira 01 ➔ Posição 02
    Qtd: 15 fardos
    [Separar Item]
```

### Ciclo Operacional WMS:
$$\text{Pedido Confirmado} \xrightarrow{\text{Picking Guiado}} \text{Separado} \xrightarrow{\text{Validação sem erro}} \text{Conferência} \xrightarrow{\text{Carga Pronta}} \text{Expedição}$$

---

## 4. O que NÃO Construir no MVP (Foco no Essencial)
Para manter velocidade e lançar um produto extremamente confiável e vendável:
- Sem contabilidade fiscal profunda ou folha de pagamento;
- Sem emissão fiscal complexa (foco na operação física primeiro);
- Sem CRM inchado ou marketplace;
- Sem roteirização complexa ou algoritmos de IA fora de hora.
