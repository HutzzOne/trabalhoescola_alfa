# Meu painel de APIs

Eu fiz uma página única com 8 APIs públicas, tudo em português. A ideia foi reunir coisas diferentes — clima, cotações, feriados, estados, Pokémon, perfis do GitHub, conselhos e fotos de cachorro — em um painel simples, que funcione bem no computador e também no celular.

## O que tem no projeto

- `index.html` — é onde eu montei a estrutura da página, com `header`, `main`, `section` e `footer`.
- `style.css` — aqui eu cuidei das cores, do layout em Grid, do modo escuro e da responsividade.
- `script.js` — é onde eu fiz as buscas nas APIs, o cache, o gráfico e os eventos dos botões.
- `README.md` — este arquivo, que eu escrevi para explicar o meu trabalho.

## Como eu rodei

Como é um site estático, não tem build e não precisa instalar nada. Eu só abri o `index.html` no navegador para testar. Para publicar, vou subir a pasta na Vercel como projeto estático, com `Framework Preset: Other`, comando de build vazio e saída na raiz. Não precisei criar `vercel.json`.

O projeto precisa de internet para buscar as APIs e para carregar o Chart.js pelo CDN. Se o CDN não carregar, o gráfico fica escondido, mas os valores das cotações continuam aparecendo normalmente.

Também deixei o projeto no GitHub, no repositório.

## As APIs que eu usei

| Card | De onde vem | O que eu mostro |
| --- | --- | --- |
| Clima | Open-Meteo + IBGE | Temperatura e vento da cidade escolhida. |
| Cotações | AwesomeAPI | Dólar, libra e bitcoin em reais. |
| Feriados | BrasilAPI | Feriados nacionais de 2026. |
| Estados | BrasilAPI | As 27 unidades federativas e suas capitais. |
| Pokémon | PokéAPI | Busca por nome ou número, tipos, atributos e descrição. |
| GitHub | GitHub API | Perfil público, repositórios e seguidores. |
| Conselho | Ferramentas da Web | Uma frase aleatória em português. |
| Cachorros | Dog CEO | Uma foto aleatória de cachorro. |

## Como eu fiz

Eu criei uma única função para buscar os dados, a `buscarDados(url, alvo, minutos)`. Ela usa `async/await` e `try...catch`. Enquanto a resposta não chega, aparece um “Carregando…” com um spinner; se alguma coisa der errado, aparece uma mensagem avisando, sem quebrar a página.

Para não ficar chamando a mesma API toda hora, eu guardei as respostas no `localStorage` com uma validade: clima por 10 minutos, cotações por 5 minutos, Pokémon, feriados e estados por 24 horas e GitHub por 30 minutos. O conselho e a foto do cachorro eu deixei sem cache, porque a ideia é sempre trocar quando eu clicar no botão.

O botão do modo escuro fica salvo no `localStorage`, então quando eu recarregar a página ela continua no tema que eu escolhi.

No gráfico das cotações eu usei Chart.js. Coloquei dólar, libra e bitcoin. Como o bitcoin tem um valor muito maior que as outras moedas, eu usei dois eixos: um à esquerda para as moedas em reais e outro à direita para o bitcoin em milhares de reais. Dessa forma dá para comparar as três barras sem o gráfico ficar "torto".

## Cuidados que eu tive

- Separei estrutura, estilo e lógica em arquivos diferentes.
- Deixei o código indentado e com comentários curtos para explicar cada parte.
- Organizei os 8 cards em dois grupos de 4, usando CSS Grid: duas colunas no desktop e uma coluna no celular.
- Usei Flexbox para alinhar os cabeçalhos, os filtros, os botões e as listas sem estourar em telas pequenas.
- Coloquei `aria-live` nos resultados, texto alternativo nas imagens e foco visível nos controles.
- Testei em vários tamanhos de tela para garantir que nada saísse para fora da página.
