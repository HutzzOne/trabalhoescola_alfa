# Painel de APIs
<img width="1910" height="883" alt="deskwhite" src="https://github.com/user-attachments/assets/1e8ba4ea-8ca7-4a51-bff7-4741c23fe178" />
<img width="1910" height="883" alt="deskdark" src="https://github.com/user-attachments/assets/20a5ff80-c14e-4ff8-b88e-b465e79242fc" />

Página única com 8 APIs públicas em português. O projeto reúne informações diferentes — clima, cotações, feriados, estados, Pokémon, perfis do GitHub, conselhos e fotos de cachorro — em um painel simples, responsivo para computador e celular.

## Estrutura do projeto

- `index.html` — estrutura da página, com `header`, `main`, `section` e `footer`.
- `style.css` — cores, layout em Grid, modo escuro e responsividade.
- `script.js` — consumo das APIs, cache, gráfico e eventos dos botões.
- `README.md` — documentação do projeto.

## Como executar

Como é um site estático, não há etapa de build nem dependências para instalar. Basta abrir o `index.html` no navegador para testar.

Para publicar na Vercel como projeto estático:
- **Framework Preset:** Other
- **Build Command:** vazio
- **Output Directory:** raiz do projeto

Não é necessário criar `vercel.json`.

O projeto precisa de internet para consultar as APIs e carregar o Chart.js pelo CDN. Se o CDN não carregar, o gráfico fica oculto, mas os valores das cotações continuam sendo exibidos normalmente.

## APIs utilizadas

| Card | Fonte | O que é exibido |
| --- | --- | --- |
| Clima | Open-Meteo + IBGE | Temperatura e vento da cidade selecionada. |
| Cotações | AwesomeAPI | Dólar, libra e bitcoin em reais. |
| Feriados | BrasilAPI | Feriados nacionais de 2026. |
| Estados | BrasilAPI | As 27 unidades federativas e suas capitais. |
| Pokémon | PokéAPI | Busca por nome ou número, tipos, atributos e descrição em português. |
| GitHub | GitHub API | Perfil público, repositórios e seguidores. |
| Conselho | Ferramentas da Web | Uma frase aleatória em português. |
| Cachorros | Dog CEO | Uma foto aleatória de cachorro. |

## Funcionamento

A função `buscarDados(url, alvo, minutos)` centraliza as requisições, usando `async/await` e `try...catch`. Durante o carregamento, é exibido o estado “Carregando…” com spinner; em caso de erro, uma mensagem é mostrada sem quebrar a página.

Para reduzir chamadas repetidas, as respostas são armazenadas no `localStorage` com validade:
- Clima: 10 minutos
- Cotações: 5 minutos
- Pokémon, feriados e estados: 24 horas
- GitHub: 30 minutos

Conselho e foto de cachorro não usam cache, para que o conteúdo mude a cada clique.

O modo escuro é salvo no `localStorage`, mantendo a preferência ao recarregar a página.

O gráfico de cotações usa Chart.js com dólar, libra e bitcoin. Como o bitcoin possui valor muito maior que as demais moedas, o gráfico usa dois eixos: um à esquerda para moedas em reais e outro à direita para bitcoin em milhares de reais, evitando distorção visual.

## Cuidados adotados

- Separação de estrutura, estilo e lógica em arquivos diferentes.
- Código indentado e com comentários curtos para facilitar a manutenção.
- Organização dos 8 cards em dois grupos de 4 com CSS Grid (duas colunas no desktop e uma no celular).
- Uso de Flexbox para alinhar cabeçalhos, filtros, botões e listas sem quebra de layout em telas pequenas.
- Uso de `aria-live` nos resultados, texto alternativo nas imagens e foco visível nos controles.
- Layout adaptado para diferentes tamanhos de tela para evitar overflow horizontal.
