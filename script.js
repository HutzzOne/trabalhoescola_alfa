const $ = (seletor) => document.querySelector(seletor);

const escapar = (valor) =>
  String(valor).replace(/[&<>"']/g, (letra) => `&#${letra.charCodeAt(0)};`);

const numero = (valor, casas = 0) =>
  Number(valor).toLocaleString("pt-BR", {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  });

const reais = (valor) =>
  Number(valor).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const capitalizar = (texto) =>
  texto.replace(/\b\w/g, (letra) => letra.toUpperCase());

function mensagem(alvo, texto, classe = "") {
  if (alvo.tagName === "SELECT") {
    alvo.innerHTML = `<option value="">${texto}</option>`;
    return;
  }
  const tag = alvo.tagName === "P" ? "span" : "p";
  const spinner = classe === "carregando"
    ? '<span class="spinner" aria-hidden="true"></span>'
    : "";
  alvo.innerHTML = `<${tag} class="status ${classe}">${spinner}${texto}</${tag}>`;
}

/* Única função de fetch: async/await, try/catch, loading e cache por TTL */
async function buscarDados(url, alvo, minutos = 0) {
  const chave = `painel:${url}`;

  if (minutos > 0) {
    try {
      const salvo = JSON.parse(localStorage.getItem(chave));
      if (salvo && salvo.expira > Date.now()) return salvo.dados;
    } catch {}
  }

  mensagem(alvo, "Carregando…", "carregando");
  try {
    const resposta = await fetch(url);
    if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
    const dados = await resposta.json();

    if (minutos > 0) {
      try {
        localStorage.setItem(
          chave,
          JSON.stringify({ expira: Date.now() + minutos * 60000, dados })
        );
      } catch {}
    }
    return dados;
  } catch (erro) {
    console.error(erro);
    mensagem(alvo, "Não foi possível carregar. Tente novamente.", "erro");
    return null;
  }
}

/* Tema claro/escuro salvo no localStorage */
const CHAVE_TEMA = "painel:tema";
let graficoCotacoes = null;
let cotacoesAtuais = null;

function aplicarTema(tema) {
  const escuro = tema === "escuro";
  document.documentElement.dataset.tema = escuro ? "escuro" : "claro";
  const botao = $("#btn-tema");
  botao.setAttribute("aria-pressed", String(escuro));
  botao.setAttribute("aria-label", escuro ? "Ativar modo claro" : "Ativar modo escuro");
  botao.querySelector(".tema-texto").textContent = escuro ? "Claro" : "Escuro";

  if (cotacoesAtuais) {
    graficoCotacoes?.destroy();
    graficoCotacoes = null;
    requestAnimationFrame(() => atualizarGraficoCotacoes(cotacoesAtuais));
  }
}

function temaSalvo() {
  try {
    return localStorage.getItem(CHAVE_TEMA) === "escuro" ? "escuro" : "claro";
  } catch {
    return "claro";
  }
}

aplicarTema(temaSalvo());
$("#btn-tema").addEventListener("click", () => {
  const proximo = document.documentElement.dataset.tema === "escuro" ? "claro" : "escuro";
  aplicarTema(proximo);
  try {
    localStorage.setItem(CHAVE_TEMA, proximo);
  } catch {}
});

/* Clima — Open-Meteo com estado e cidade escolhidos pelo usuário */
const CIDADE_INICIAL = { nome: "Goiânia", uf: "GO", latitude: -16.67861, longitude: -49.25389 };
const ESTADOS = [
  ["AC", "Acre"], ["AL", "Alagoas"], ["AP", "Amapá"], ["AM", "Amazonas"],
  ["BA", "Bahia"], ["CE", "Ceará"], ["DF", "Distrito Federal"], ["ES", "Espírito Santo"],
  ["GO", "Goiás"], ["MA", "Maranhão"], ["MT", "Mato Grosso"], ["MS", "Mato Grosso do Sul"],
  ["MG", "Minas Gerais"], ["PA", "Pará"], ["PB", "Paraíba"], ["PR", "Paraná"],
  ["PE", "Pernambuco"], ["PI", "Piauí"], ["RJ", "Rio de Janeiro"], ["RN", "Rio Grande do Norte"],
  ["RS", "Rio Grande do Sul"], ["RO", "Rondônia"], ["RR", "Roraima"], ["SC", "Santa Catarina"],
  ["SP", "São Paulo"], ["SE", "Sergipe"], ["TO", "Tocantins"],
];
const municipiosCache = new Map();

async function carregarClima(local = CIDADE_INICIAL) {
  const alvo = $("#clima");
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${local.latitude}&longitude=${local.longitude}&current=temperature_2m,wind_speed_10m&timezone=auto`;
  const dados = await buscarDados(url, alvo, 10);
  if (!dados) return;

  $("#clima-local").textContent = `${local.nome} · ${local.uf}`;
  const { temperature_2m: temperatura, wind_speed_10m: vento } = dados.current;
  alvo.innerHTML = `
    <div class="clima-grade">
      <div>
        <p class="rotulo">Temperatura</p>
        <p class="clima-temp numero">${numero(temperatura, 1)}<span>°C</span></p>
      </div>
      <div class="clima-vento">
        <p class="rotulo">Vento</p>
        <p class="numero"><span>${numero(vento, 1)}</span> km/h</p>
      </div>
    </div>`;
}

async function carregarMunicipios(uf) {
  const select = $("#clima-cidade");
  select.innerHTML = '<option value="">Carregando cidades…</option>';
  select.disabled = true;

  if (municipiosCache.has(uf)) {
    preencherCidades(municipiosCache.get(uf));
    return;
  }

  const dados = await buscarDados(
    `https://servicodados.ibge.gov.br/api/v1/localidades/estados/${uf}/municipios`,
    $("#clima-local"),
    24 * 60
  );
  if (!dados) {
    select.innerHTML = '<option value="">Não foi possível carregar</option>';
    return;
  }
  municipiosCache.set(uf, dados);
  preencherCidades(dados);
}

function preencherCidades(municipios) {
  const select = $("#clima-cidade");
  select.innerHTML = `
    <option value="">Selecione uma cidade…</option>
    ${municipios
      .slice()
      .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))
      .map((m) => `<option value="${escapar(m.id)}">${escapar(m.nome)}</option>`)
      .join("")}`;
  select.disabled = false;
}

async function carregarCidadePorId(id) {
  const uf = $("#clima-estado").value;
  const municipios = municipiosCache.get(uf) || [];
  let cidade = municipios.find((m) => String(m.id) === String(id));

  if (!cidade) {
    cidade = await buscarDados(
      `https://servicodados.ibge.gov.br/api/v1/localidades/municipios/${id}`,
      $("#clima-local"),
      24 * 60
    );
    if (!cidade) return;
  }

  const geo = await buscarDados(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cidade.nome)}&count=1&language=pt&format=json&countryCode=BR`,
    $("#clima-local"),
    24 * 60
  );
  if (!geo) return;

  const local = geo.results?.[0];
  if (!local) {
    mensagem($("#clima-local"), "Cidade não encontrada no serviço de clima.", "erro");
    return;
  }
  carregarClima({
    nome: local.name,
    uf,
    latitude: local.latitude,
    longitude: local.longitude,
  });
}

/* Pokémon — PokéAPI: tipos, lista em select, status e descrição */
const TIPOS = {
  normal: "Normal", fire: "Fogo", water: "Água", electric: "Elétrico", grass: "Planta",
  ice: "Gelo", fighting: "Lutador", poison: "Venenoso", ground: "Terrestre", flying: "Voador",
  psychic: "Psíquico", bug: "Inseto", rock: "Pedra", ghost: "Fantasma", dragon: "Dragão",
  dark: "Sombrio", steel: "Aço", fairy: "Fada", stellar: "Estelar", unknown: "Desconhecido",
};
const TIPOS_STATUS = ["hp", "attack", "defense", "speed", "special-attack", "special-defense"];
const NOMES_STATUS = {
  hp: "Vida", attack: "Ataque", defense: "Defesa", speed: "Velocidade",
  "special-attack": "Atq. esp.", "special-defense": "Def. esp.",
};
const DESCRICOES = {
  1: "Tocado pela umidade do solo, cresce e aprende novas habilidades.",
  4: "Embora pequeno, solta chamas e bolas de fogo com muita energia.",
  7: "A água ao redor suaviza a concha nas costas conforme ele cresce.",
  25: "Acumula energia elétrica nas bochechas e solta relâmpagos quando precisa.",
  6: "Termina a evolução com asas que lhe permitem voar muito alto.",
  150: "Dizem que sua aparição reordena as estrelas e traz mudanças ao mundo.",
};

const nomePokemon = (nome) => capitalizar(nome.replace(/-/g, " "));

let pokemonReq = 0;

async function traduzirParaPortugues(texto) {
  const original = texto.replace(/\s+/g, " ").trim();
  if (!original) return "Descrição indisponível em português.";

  const chave = `poke:pt:${original}`;
  try {
    const salvo = localStorage.getItem(chave);
    if (salvo) return salvo;
  } catch {}

  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(original)}&langpair=en|pt-br`;
    const resposta = await fetch(url);
    if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
    const dados = await resposta.json();
    const traduzido = dados?.responseData?.translatedText?.trim();

    // Evita usar respostas vazias ou ecoadas incorretamente quando o serviço falha.
    if (traduzido && dados?.responseStatus === 200) {
      try {
        localStorage.setItem(chave, traduzido);
      } catch {}
      return traduzido;
    }
  } catch {}

  return "Descrição indisponível em português no momento.";
}

async function carregarPokemon(termo) {
  const req = ++pokemonReq;
  const alvo = $("#pokemon");
  const dados = await buscarDados(
    `https://pokeapi.co/api/v2/pokemon/${encodeURIComponent(termo)}`,
    alvo,
    24 * 60
  );
  if (!dados || req !== pokemonReq) return;

  const nome = nomePokemon(dados.name);
  const descricaoLocal = DESCRICOES[dados.id];
  let especie = null;
  if (!descricaoLocal) {
    especie = await buscarDados(
      dados.species?.url || `https://pokeapi.co/api/v2/pokemon-species/${dados.id}`,
      alvo,
      24 * 60
    );
    if (!especie || req !== pokemonReq) return;
  } else if (req !== pokemonReq) {
    return;
  }
  const arte =
    dados.sprites.other["official-artwork"].front_default || dados.sprites.front_default;
  const tipos = dados.types
    .map(({ type }) => `<li class="tag">${escapar(TIPOS[type.name] || type.name)}</li>`)
    .join("");

  let descricao = descricaoLocal;
  if (!descricao) {
    const textoPt = especie?.flavor_text_entries?.find((e) => e.language.name === "pt" || e.language.name === "pt-br");
    const textoEn = especie?.flavor_text_entries?.find((e) => e.language.name === "en");
    const fonte = textoPt || textoEn;
    const textoLimpo = fonte
      ? fonte.flavor_text.replace(/\f/g, " ").replace(/\s+/g, " ").trim()
      : "";

    if (textoPt) {
      descricao = textoLimpo;
    } else if (textoEn) {
      // A PokéAPI não traz flavor text em português para a maioria dos Pokémon.
      // Traduzimos o texto em inglês para manter a aba sempre em português.
      alvo.innerHTML = `
        <article class="poke">
          <img src="${escapar(arte)}" alt="Arte oficial de ${escapar(nome)}" width="140" height="140">
          <div class="poke-info">
            <p class="poke-id numero">#${String(dados.id).padStart(3, "0")}</p>
            <h3>${escapar(nome)}</h3>
            <ul class="tags" aria-label="Tipos">${tipos}</ul>
            <p class="poke-desc">Traduzindo descrição para português…</p>
          </div>
        </article>`;
      descricao = await traduzirParaPortugues(textoLimpo);
      if (req !== pokemonReq) return;
    } else {
      descricao = "Descrição indisponível em português.";
    }
  }

  const status = TIPOS_STATUS.map((chave) => {
    const valor = dados.stats.find((s) => s.stat.name === chave)?.base_stat ?? 0;
    const largura = Math.min(100, Math.round((valor / 255) * 100));
    return `<li class="poke-stat"><span class="poke-stat-nome">${NOMES_STATUS[chave]}</span><span class="poke-stat-barra"><i style="width:${largura}%"></i></span><span class="poke-stat-valor numero">${valor}</span></li>`;
  }).join("");

  alvo.innerHTML = `
    <article class="poke">
      <img src="${escapar(arte)}" alt="Arte oficial de ${escapar(nome)}" width="140" height="140">
      <div class="poke-info">
        <p class="poke-id numero">#${String(dados.id).padStart(3, "0")}</p>
        <h3>${escapar(nome)}</h3>
        <ul class="tags" aria-label="Tipos">${tipos}</ul>
        <p class="poke-desc">${escapar(descricao)}</p>
        <ul class="poke-stats" aria-label="Atributos">${status}</ul>
      </div>
    </article>`;
}

async function carregarListaPokemon(tipo) {
  const select = $("#poke-lista");
  const contagem = $("#poke-contagem");
  select.innerHTML = '<option value="">Carregando…</option>';
  select.disabled = true;
  contagem.textContent = "";

  if (!tipo) {
    select.innerHTML = '<option value="">Escolha um tipo primeiro</option>';
    return;
  }

  const dados = await buscarDados(
    `https://pokeapi.co/api/v2/type/${encodeURIComponent(tipo)}`,
    contagem,
    24 * 60
  );
  if (!dados) {
    select.innerHTML = '<option value="">Não foi possível carregar</option>';
    return;
  }

  select.innerHTML = `
    <option value="">Selecione um Pokémon…</option>
    ${dados.pokemon.map((item) => {
      const id = item.pokemon.url.split("/").filter(Boolean).pop();
      return `<option value="${escapar(id)}">#${String(id).padStart(3, "0")} · ${escapar(nomePokemon(item.pokemon.name))}</option>`;
    }).join("")}`;
  select.disabled = false;
  contagem.textContent = `${dados.pokemon.length} Pokémon do tipo ${TIPOS[tipo] || tipo}`;
}

async function carregarTiposPokemon() {
  const select = $("#poke-tipo");
  select.innerHTML = '<option value="">Carregando tipos…</option>';
  select.disabled = true;

  try {
    const url = "https://pokeapi.co/api/v2/type";
    let dados = lerCache(url);
    if (!dados) {
      const resposta = await fetch(url);
      if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
      dados = await resposta.json();
      gravarCache(url, dados);
    }

    select.innerHTML = `<option value="">Todos os tipos</option>
      ${dados.results
        .filter((t) => !["stellar", "unknown"].includes(t.name))
        .map((t) => `<option value="${t.name}">${escapar(TIPOS[t.name] || capitalizar(t.name))}</option>`)
        .join("")}`;
    select.disabled = false;
  } catch {
    select.innerHTML = '<option value="">Não foi possível carregar os tipos</option>';
    select.disabled = false;
  }
}

/* Gráfico de cotações: eixos separados para moedas e bitcoin */
function atualizarGraficoCotacoes(moedas) {
  const canvas = $("#grafico-cotacoes");
  if (typeof Chart === "undefined") {
    canvas.hidden = true;
    return;
  }

  const estilo = getComputedStyle(document.documentElement);
  const cor = (nome) => estilo.getPropertyValue(nome).trim();
  const cores = [cor("--laranja"), cor("--verde"), cor("--marrom")];
  const eixo = (codigo) => (codigo === "BTC/BRL" ? "yCripto" : "yMoeda");
  const titulo = { display: true, color: cor("--suave"), font: { size: 10 } };

  const dados = {
    labels: moedas.map(([codigo]) => codigo),
    datasets: moedas.map(([codigo], indice) => ({
      label: codigo,
      data: moedas.map(([, , item], posicao) =>
        posicao === indice ? Number(item.bid) : null
      ),
      backgroundColor: cores[indice],
      yAxisID: eixo(codigo),
      borderRadius: 7,
      maxBarThickness: 42,
      categoryPercentage: 0.9,
      barPercentage: 0.9,
    })),
  };
  const opcoes = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: "index", intersect: false },
    plugins: {
      legend: { display: false },
      tooltip: { callbacks: { label: (ctx) => reais(ctx.parsed.y) } },
    },
    scales: {
      x: { ticks: { color: cor("--suave") }, grid: { display: false } },
      yMoeda: {
        position: "left",
        title: { ...titulo, text: "Moedas (R$)" },
        ticks: { color: cor("--suave"), callback: (valor) => `R$ ${numero(valor, 0)}` },
        grid: { color: cor("--borda") },
      },
      yCripto: {
        position: "right",
        title: { ...titulo, text: "Bitcoin (mil R$)" },
        ticks: {
          color: cor("--suave"),
          callback: (valor) => `${numero(valor / 1000, 0)} mil`,
        },
        grid: { drawOnChartArea: false },
      },
    },
  };

  if (graficoCotacoes) {
    graficoCotacoes.data = dados;
    graficoCotacoes.options = opcoes;
    graficoCotacoes.update();
  } else {
    graficoCotacoes = new Chart(canvas, { type: "bar", data: dados, options: opcoes });
  }
  canvas.setAttribute(
    "aria-label",
    `Cotações: ${moedas.map(([codigo, , item]) => `${codigo} ${reais(item.bid)}`).join(", ")}`
  );
}

/* Cotações — AwesomeAPI */
async function carregarCotacoes() {
  const alvo = $("#cotacoes");
  const dados = await buscarDados(
    "https://economia.awesomeapi.com.br/json/last/USD-BRL,GBP-BRL,BTC-BRL",
    alvo,
    5
  );
  if (!dados) return;

  const moedas = [
    ["USD/BRL", "Dólar americano", dados.USDBRL || dados["USD-BRL"]],
    ["GBP/BRL", "Libra esterlina", dados.GBPBRL || dados["GBP-BRL"]],
    ["BTC/BRL", "Bitcoin", dados.BTCBRL || dados["BTC-BRL"]],
  ];

  alvo.innerHTML = `
    <ul class="lista-cotacoes">
      ${moedas.map(([codigo, nome, item]) => {
        const variacao = Number(item.pctChange);
        const classe = variacao > 0 ? "alta" : variacao < 0 ? "baixa" : "";
        const sinal = variacao > 0 ? "+" : "";
        return `
          <li class="cotacao">
            <div>
              <span class="moeda numero">${codigo}</span>
              <span class="moeda-nome">${nome}</span>
            </div>
            <div class="cotacao-valores">
              <span class="preco numero">${reais(item.bid)}</span>
              <span class="variacao numero ${classe}">${sinal}${numero(variacao, 2)}%</span>
            </div>
          </li>`;
      }).join("")}
    </ul>`;

  cotacoesAtuais = moedas;
  atualizarGraficoCotacoes(moedas);
}

/* Feriados — BrasilAPI */
const MESES = [
  "JAN", "FEV", "MAR", "ABR", "MAI", "JUN",
  "JUL", "AGO", "SET", "OUT", "NOV", "DEZ",
];

async function carregarFeriados() {
  const alvo = $("#feriados");
  const dados = await buscarDados(
    "https://brasilapi.com.br/api/feriados/v1/2026",
    alvo,
    24 * 60
  );
  if (!dados) return;

  alvo.innerHTML = `
    <ul class="lista-feriados">
      ${dados.map(({ date, name }) => {
        const [, mes, dia] = date.split("-");
        return `
          <li class="feriado">
            <time class="feriado-data numero" datetime="${escapar(date)}"><strong>${escapar(dia)}</strong> ${MESES[Number(mes) - 1]}</time>
            <span class="feriado-nome">${escapar(name)}</span>
          </li>`;
      }).join("")}
    </ul>`;
}

/* Estados — BrasilAPI com capital */
async function carregarEstados() {
  const select = $("#estado");
  const info = $("#estado-info");
  const dados = await buscarDados("https://brasilapi.com.br/api/ibge/uf/v1", info, 24 * 60);
  if (!dados) return;

  select.innerHTML = `
    <option value="">Escolha uma unidade federativa…</option>
    ${dados.map((estado) => `
      <option value="${estado.sigla}">${estado.sigla} · ${escapar(estado.nome)} (${escapar(estado.regiao.nome)})</option>`).join("")}`;
  select.disabled = false;
  info.textContent = "Selecione um estado para ver os detalhes.";

  select.addEventListener("change", () => {
    const estado = dados.find((item) => item.sigla === select.value);
    info.innerHTML = estado
      ? `<span class="estado-sigla numero">${estado.sigla}</span>
         <span class="estado-detalhe">
           <strong>${escapar(estado.nome)}</strong>
           <small>Região ${escapar(estado.regiao.nome)}</small>
           <span class="estado-capital">Capital: <strong>${escapar(estado.capital)}</strong></span>
         </span>`
      : "Selecione um estado para ver os detalhes.";
  });
}

/* GitHub */
async function carregarGithub(usuario) {
  const alvo = $("#github");
  const dados = await buscarDados(
    `https://api.github.com/users/${encodeURIComponent(usuario)}`,
    alvo,
    30
  );
  if (!dados) return;

  const nome = dados.name || dados.login;
  alvo.innerHTML = `
    <div class="perfil">
      <img class="avatar" src="${escapar(dados.avatar_url)}" alt="Foto de perfil de ${escapar(nome)}" width="72" height="72">
      <div class="perfil-texto">
        <p class="login numero">@${escapar(dados.login)}</p>
        <h3>${escapar(nome)}</h3>
        <p class="bio">${escapar(dados.bio || "Sem bio.")}</p>
      </div>
    </div>
    <ul class="metricas">
      <li><strong class="numero">${numero(dados.public_repos)}</strong><span>Repositórios</span></li>
      <li><strong class="numero">${numero(dados.followers)}</strong><span>Seguidores</span></li>
    </ul>`;
}

/* Conselho — Ferramentas da Web, em português */
const CONSELHO_URL =
  "https://ferramentasdaweb.com.br/mensagens-motivacionais/api/v1/frases.php/aleatoria";

async function carregarConselho(forcar = false) {
  const alvo = $("#conselho");
  const url = forcar ? `${CONSELHO_URL}?v=${Date.now()}` : CONSELHO_URL;
  const dados = await buscarDados(url, alvo, forcar ? 0 : 60);
  if (!dados) return;

  const frase = dados.data?.frase || "Cada pequeno passo conta.";
  const autor = dados.data?.autor ? ` — ${dados.data.autor}` : "";
  alvo.innerHTML = `<blockquote class="citacao">“${escapar(frase)}${escapar(autor)}”</blockquote>`;
}

/* Cachorros — Dog CEO */
async function carregarCachorro() {
  const alvo = $("#cachorro");
  const dados = await buscarDados("https://dog.ceo/api/breeds/image/random", alvo);
  if (!dados) return;

  const raca = (dados.message.split("/breeds/")[1] || "SRD/").split("/")[0].replace(/-/g, " ");
  alvo.innerHTML = `
    <img src="${escapar(dados.message)}" alt="Foto de um cachorro da raça ${escapar(raca)}" width="600" height="375">`;
}

/* Eventos */
$("#clima-estado").addEventListener("change", () => {
  const uf = $("#clima-estado").value;
  $("#clima-cidade").innerHTML = '<option value="">Escolha um estado primeiro</option>';
  $("#clima-cidade").disabled = true;
  $("#clima-local").textContent = "";
  if (uf) carregarMunicipios(uf);
});

$("#clima-cidade").addEventListener("change", () => {
  const id = $("#clima-cidade").value;
  if (id) carregarCidadePorId(id);
});

$("#form-pokemon").addEventListener("submit", (evento) => {
  evento.preventDefault();
  const termo = $("#poke-busca").value
    .trim()
    .toLowerCase()
    .replace(/^#/, "")
    .replace(/^0+(?=\d)/, "")
    .replace(/\s+/g, "-");
  if (termo) carregarPokemon(termo);
});

$("#poke-tipo").addEventListener("change", () => carregarListaPokemon($("#poke-tipo").value));

$("#poke-lista").addEventListener("change", () => {
  const id = $("#poke-lista").value;
  if (id) carregarPokemon(id);
});

$("#poke-aleatorio").addEventListener("click", () => {
  carregarPokemon(Math.floor(Math.random() * 1025) + 1);
});

$("#form-github").addEventListener("submit", (evento) => {
  evento.preventDefault();
  const usuario = $("#github-usuario").value.trim().replace(/^@/, "");
  if (usuario) carregarGithub(usuario);
});

$("#btn-conselho").addEventListener("click", () => carregarConselho(true));
$("#btn-cachorro").addEventListener("click", carregarCachorro);

/* Carga inicial */
$("#clima-estado").innerHTML = `<option value="">Selecione um estado…</option>
  ${ESTADOS.map(([sigla, nome]) => `<option value="${sigla}">${sigla} · ${nome}</option>`).join("")}`;

carregarClima();
carregarTiposPokemon();
carregarPokemon(25);
carregarCotacoes();
carregarFeriados();
carregarEstados();
carregarGithub("octocat");
carregarConselho();
carregarCachorro();
