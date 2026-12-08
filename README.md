# Simula Investimentos

Quem guarda um pouco por mês costuma não saber quanto isso pode valer daqui a alguns anos, nem se vai bastar para o que quer comprar. O Simula Investimentos é um app web que faz essas contas e organiza os investimentos em um lugar só.

**[Como rodar](#como-rodar)** · [Ver código](src)

![Tela do simulador com a evolução do patrimônio em 10 anos, usando dados fictícios](docs/simulador.png)

## Três coisas que dá para fazer

1. **Simular o futuro.** Informe quanto você já tem e quanto guarda por mês, e veja o gráfico mês a mês, com e sem o efeito da inflação.
2. **Acompanhar a carteira.** Cadastre seus investimentos e veja quanto valem, quanto renderam e como estão divididos.
3. **Planejar metas.** Diga quanto quer juntar e até quando, e o app calcula o aporte mensal necessário.

Na primeira abertura há um botão **Ver demonstração**, que carrega uma carteira fictícia sem misturar com os seus dados.

![Tela da carteira de demonstração, com totais separados em reais e dólares](docs/carteira.png)

> **Isto é uma simulação, não é recomendação de investimento.** Os valores são estimativas e não há garantia de rentabilidade.

## Como rodar

Precisa do [Node.js](https://nodejs.org) 22 e do Git.

```bash
git clone https://github.com/natannn14/simula-investimentos.git
cd simula-investimentos
npm ci
npm run dev
```

Abra o endereço que aparecer no terminal (normalmente `http://localhost:5173`).

Outros comandos:

| Comando | O que faz |
| --- | --- |
| `npm run test:run` | roda os testes |
| `npm run lint` | verifica o código |
| `npm run build` | gera a versão de produção em `dist/` |

## Limitações conhecidas

- **O modo Monte Carlo tem um erro conhecido, ainda sem correção:** com valores digitados no formulário, o resultado pode sair muito errado. O teste [`monteCarlo.form.test.tsx`](src/tests/monteCarlo.form.test.tsx) reproduz o problema e está marcado como falha esperada.
- Não há conversão de câmbio. Os totais ficam separados por moeda e o Monte Carlo usa só os ativos em reais.
- O cálculo de retorno fixo na tela não considera impostos, taxas nem dividendos.
- Os dados ficam só no navegador. Limpar os dados do site apaga a carteira.

## Para quem vai olhar o código

React 19 e TypeScript com Vite. Não há servidor próprio: os cadastros ficam no IndexedDB do navegador.

| Para | Usa |
| --- | --- |
| Banco local | Dexie (IndexedDB) |
| Estado da interface | Zustand |
| Formulários e validação | React Hook Form e Zod |
| Telas e gráficos | Tailwind CSS, Radix UI e Recharts |
| Exportar relatórios | jsPDF e SheetJS |
| Testes e verificação | Vitest, Testing Library e Oxlint, no GitHub Actions |

```text
src/
  domain/      cálculos (projeção, impostos, metas, estatísticas), sem interface
  workers/     simulação de Monte Carlo em um Web Worker, para a tela não travar
  services/    banco local, cotações, relatórios e demonstração
  stores/      estado compartilhado entre telas
  components/  peças da interface
  pages/       uma por tela
  tests/       testes
```

Alguns pontos que valem a leitura:

- A demonstração usa um segundo banco, escolhido quando o app carrega ([`services/demo`](src/services/demo/index.ts)).
- Cada página e cada exportador é baixado só quando usado ([`App.tsx`](src/App.tsx)).
- Os cálculos de dinheiro ficam separados da interface e têm testes próprios ([`domain/finance`](src/domain/finance)).

**Cotações (opcional).** Para atualizar preços, informe em Configurações um token da [brapi.dev](https://brapi.dev). Ele fica salvo no seu navegador e é enviado à brapi junto com o código de cada ativo consultado. Fora isso, o app carrega fontes do Google Fonts.

## Contato

[LinkedIn](https://www.linkedin.com/in/nataborgess/)
