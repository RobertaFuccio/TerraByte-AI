
const express = require('express');
const path = require('path');
const fs = require('fs');
const cheerio = require('cheerio');

const app = express();

const PORT = 8000;
const OLLAMA_URL = 'http://127.0.0.1:11434';
const OLLAMA_CHAT = `${OLLAMA_URL}/api/chat`;
const MODEL = 'qwen2.5:3b';
const PROMPT_PATH = path.join(__dirname, 'prompt.txt');

app.use(express.json({ limit: '1mb' }));

app.use((req, res, next) => {

  const arquivo = path.basename(req.path);

  const arquivosBloqueados = [
    'server.js',
    'prompt.txt',
    'package.json',
    'package-lock.json'
  ];

  if (
    arquivosBloqueados.includes(arquivo) ||
    req.path.startsWith('/node_modules/')
  ) {
    return res.sendStatus(404);
  }

  next();

});

app.use(express.static(__dirname));



function carregarPrompt() {

  try {

    return fs.readFileSync(PROMPT_PATH, 'utf8');

  } catch (erro) {

    console.error(
      'Erro ao carregar prompt.txt:',
      erro.message
    );

    return 'Você é TerraByte, um assistente virtual. Responda em português brasileiro e não invente informações.';

  }

}

function normalizarTexto(texto) {

  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

}

function precisaPesquisar(pergunta) {

  const termos = [

    'pesquise',
    'pesquisa',
    'pesquisar',
    'pesquisa para mim',
    'procure',
    'procurar',
    'busque',
    'buscar',
    'encontre',
    'encontrar',
    'investigue',
    'investigar',
    'consulte',
    'consultar',
    'verifique',
    'verificar',
    'descubra',
    'descobrir',
    'localize',
    'localizar',
    'investigue sobre',
    'faça uma pesquisa',
    'faça uma busca',
    'me informe sobre',

    'na internet',
    'pela internet',
    'na web',
    'online',
    'na rede',
    'em sites',
    'em fontes confiáveis',
    'fontes confiáveis',
    'fontes oficiais',
    'sites oficiais',
    'link oficial',
    'site oficial',

    'atualmente',
    'hoje',
    'agora',
    'neste momento',
    'nesse momento',
    'atual',
    'atualizado',
    'atualizada',
    'mais recente',
    'mais recentes',
    'recentemente',
    'ultimamente',
    'últimos dias',
    'esta semana',
    'nesta semana',
    'este mês',
    'neste mês',
    'este ano',
    'neste ano',
    'em 2026',
    'em 2027',

    'notícia',
    'notícias',
    'últimas notícias',
    'novidades',
    'acontecimentos',
    'o que aconteceu',
    'o que está acontecendo',
    'o que está rolando',
    'principais acontecimentos',
    'notícias de hoje',
    'notícias recentes',
    'últimas atualizações',

    'preço',
    'preços',
    'quanto custa',
    'valor atual',
    'preço atual',
    'mais barato',
    'mais barato atualmente',
    'onde comprar',
    'onde encontrar',
    'disponibilidade',
    'está disponível',
    'ainda vende',
    'vale a pena comprar',
    'comparar preços',
    'comparação de preços',
    'promoção',
    'promoções',
    'desconto',
    'descontos',
    'oferta',
    'ofertas',

    'cotação',
    'dólar hoje',
    'euro hoje',
    'taxa de câmbio',
    'inflação atual',
    'Selic atual',
    'salário mínimo atual',
    'preço das ações',
    'valor das ações',
    'bolsa de valores hoje',

    'lançamento',
    'lançamentos',
    'nova versão',
    'versão mais recente',
    'atualização',
    'atualizações',
    'novo modelo',
    'modelos mais recentes',
    'requisitos atuais',
    'compatibilidade atual',
    'suporte atual',
    'disponível para download',

    'presidente atual',
    'governador atual',
    'prefeito atual',
    'ministro atual',
    'quem é o atual',
    'quem ocupa atualmente',
    'resultado das eleições',
    'eleições atuais',
    'decisões do governo',
    'comunicado oficial',

    'inscrições abertas',
    'inscrição aberta',
    'processo seletivo',
    'edital',
    'editais',
    'concursos abertos',
    'concurso público',
    'vagas abertas',
    'oportunidades de estágio',
    'bolsas de estudo',
    'calendário acadêmico',
    'resultado do processo seletivo',

    'clima',
    'previsão do tempo',
    'temperatura',
    'vai chover',
    'chance de chuva',
    'umidade do ar',
    'tempo amanhã',
    'tempo hoje',
    'condições climáticas',

    'placar',
    'resultado do jogo',
    'resultado da partida',
    'quem ganhou',
    'quem venceu',
    'próximo jogo',
    'próximos jogos',
    'classificação atual',
    'tabela do campeonato',
    'jogos de hoje',

    'filmes em cartaz',
    'filmes lançados',
    'séries novas',
    'novos episódios',
    'próximos lançamentos',
    'agenda de shows',
    'eventos próximos',
    'eventos em Manhuaçu',
    'programação atual',

    'bula atualizada',
    'medicamento está disponível',
    'farmácias abertas',
    'hospital mais próximo',
    'horário de funcionamento',
    'está aberto agora',
    'está funcionando',

    'isso é verdade',
    'isso é real',
    'essa informação é verdadeira',
    'confirme essa informação',
    'confirme para mim',
    'confira essa informação',
    'é verdade que',
    'é verdade',
    'confere',
    'confira',
    'comprove',
    'comprovação',
    'fonte dessa informação',
    'de onde veio essa informação',

    'compare',
    'comparar',
    'comparação',
    'qual é melhor atualmente',
    'qual vale mais a pena',
    'diferenças entre',
    'diferença entre',
    'vantagens e desvantagens',
    'alternativas atuais',

    'onde fica',
    'qual o endereço',
    'qual o telefone',
    'qual o horário',
    'quando será',
    'quando vai acontecer',
    'quando começa',
    'quando termina',
    'quem é',
    'quem são',
    'quanto está',
    'qual o valor',
    'qual o preço'

];

  const texto = normalizarTexto(pergunta);

  return termos.some(termo =>
    texto.includes(normalizarTexto(termo))
  );

}


function validarEndereco(endereco, base) {

  try {

    const link = new URL(endereco, base);

    if (
      link.protocol !== 'http:' &&
      link.protocol !== 'https:'
    ) {
      return null;
    }

    if (
      link.hostname.includes('duckduckgo.com')
    ) {
      return null;
    }

    return link.href;

  } catch (erro) {

    return null;

  }

}


async function pesquisarDuckDuckGo(pergunta) {

  const url =
    'https://html.duckduckgo.com/html/?q=' +
    encodeURIComponent(pergunta);

  const resposta = await fetch(url, {

    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36',
      'Accept-Language': 'pt-BR,pt;q=0.9'
    },

    signal: AbortSignal.timeout(15000)

  });

  if (!resposta.ok) {
    throw new Error(
      `DuckDuckGo retornou HTTP ${resposta.status}`
    );
  }

  const html = await resposta.text();
  const $ = cheerio.load(html);

  const resultados = [];
  const urls = new Set();

  $('.result').each((indice, elemento) => {

    if (resultados.length >= 5) return;

    const item = $(elemento);

    const titulo = item
      .find('.result__title')
      .text()
      .trim();

    let endereco = item
      .find('.result__a')
      .attr('href');

    const resumo = item
      .find('.result__snippet')
      .text()
      .trim();

    if (!titulo || !endereco) return;

    try {

      const linkOriginal = new URL(
        endereco,
        'https://html.duckduckgo.com'
      );

      if (linkOriginal.searchParams.has('uddg')) {

        endereco = linkOriginal.searchParams.get('uddg');

      } else {

        endereco = linkOriginal.href;

      }

    } catch (erro) {

      return;

    }

    endereco = validarEndereco(
      endereco,
      'https://html.duckduckgo.com'
    );

    if (!endereco || urls.has(endereco)) return;

    urls.add(endereco);

    resultados.push({

      title: titulo,
      snippet: resumo,
      url: endereco

    });

  });

  return resultados;

}




async function pesquisarNaInternet(pergunta) {
    console.log('\n[Pesquisa] Pesquisando no DuckDuckGo:', pergunta);

    try {
        const resultados = await pesquisarDuckDuckGo(pergunta);

        console.log(
            `[Pesquisa] DuckDuckGo encontrou ${resultados.length} resultados.`
        );

        return resultados;

    } catch (erro) {
        console.error('[Pesquisa] Erro:', erro.message);
        return [];
    }
}



function montarContextoPesquisa(fontes) {

  if (!fontes.length) {

    return `
A pesquisa na internet não retornou resultados utilizáveis.

Não afirme que confirmou informações atuais.
Avise ao usuário que não foi possível verificar os dados.
Não invente fontes ou links.
`;

  }

  return `
Resultados da pesquisa na internet:

${fontes.map((fonte, indice) =>

    `${indice + 1}. ${fonte.title}
Resumo: ${fonte.snippet || 'Resumo não disponível.'}
Link: ${fonte.url}`

  ).join('\n\n')}

Utilize os resultados somente quando forem relevantes para a pergunta.

Os resultados podem estar incompletos ou desatualizados.
Não invente informações e não afirme que leu páginas completas.
` ;

}



async function verificarOllama() {

  try {

    const resposta = await fetch(
      `${OLLAMA_URL}/api/tags`,
      {
        signal: AbortSignal.timeout(5000)
      }
    );

    if (!resposta.ok) {

      return {
        online: false,
        modeloDisponivel: false
      };

    }

    const dados = await resposta.json();

    const modelos = dados.models || [];

    const modeloDisponivel = modelos.some(modelo =>
      modelo.name === MODEL ||
      modelo.name.startsWith(`${MODEL}:`)
    );

    return {
      online: true,
      modeloDisponivel: modeloDisponivel
    };

  } catch (erro) {

    return {
      online: false,
      modeloDisponivel: false
    };

  }

}



app.get('/api/status', async (req, res) => {

  const statusOllama = await verificarOllama();

  res.json({

    server: 'online',

    ollama: statusOllama.online
      ? 'online'
      : 'offline',

    model: MODEL,

    modelAvailable: statusOllama.modeloDisponivel

  });

});



app.post('/api/chat', async (req, res) => {

  try {

    const mensagensRecebidas = req.body?.messages;

    if (
      !Array.isArray(mensagensRecebidas) ||
      mensagensRecebidas.length === 0
    ) {

      return res.status(400).json({

        error: 'Envie ao menos uma mensagem.'

      });

    }

    const mensagens = mensagensRecebidas

      .filter(item =>

        item &&
        ['user', 'assistant'].includes(item.role) &&
        typeof item.content === 'string' &&
        item.content.trim().length > 0

      )

      .slice(-12)

      .map(item => ({

        role: item.role,
        content: item.content.trim()

      }));


    const ultimaMensagem = [...mensagens]
      .reverse()
      .find(item => item.role === 'user');

    if (!ultimaMensagem) {

      return res.status(400).json({

        error: 'Não foi encontrada uma mensagem do usuário.'

      });

    }



    const statusOllama = await verificarOllama();

    if (!statusOllama.online) {

      return res.status(503).json({

        error: 'O Ollama não está aberto. Inicie o Ollama e tente novamente.'

      });

    }

    if (!statusOllama.modeloDisponivel) {

      return res.status(503).json({

        error: `O modelo ${MODEL} não está instalado. Execute: ollama pull ${MODEL}`

      });

    }


    const pergunta = ultimaMensagem.content;

    const pesquisar =
      req.body.search === true ||
      precisaPesquisar(pergunta);



    const fontes = pesquisar
      ? await pesquisarNaInternet(pergunta)
      : [];

      if (pesquisar && fontes.length === 0) {
        console.log('[Pesquisa] Nenhum resultado foi encontrado.');
      }

    const dataAtual = new Date().toLocaleDateString(
      'pt-BR',
      {
        timeZone: 'America/Sao_Paulo'
      }
    );


    const instrucao = `

${carregarPrompt()}

Data atual: ${dataAtual}

Quando a pergunta depender de informações recentes, utilize os resultados de pesquisa fornecidos abaixo.

Se não houver resultados suficientes, informe essa limitação.

Não invente fontes, links ou informações.

${pesquisar ? montarContextoPesquisa(fontes) : ''}

`;


    const conversa = [

      {
        role: 'system',
        content: instrucao
      },

      ...mensagens

    ];



    const respostaOllama = await fetch(OLLAMA_CHAT, {

      method: 'POST',

      headers: {
        'Content-Type': 'application/json'
      },

      body: JSON.stringify({

        model: MODEL,

        messages: conversa,

        stream: false,

        options: {
          temperature: 0.5
        }

      }),

      signal: AbortSignal.timeout(120000)

    });


    if (!respostaOllama.ok) {

      const detalhe = await respostaOllama.text();

      console.error(
        'Erro retornado pelo Ollama:',
        detalhe
      );

      return res.status(502).json({

        error: 'O Ollama não conseguiu gerar uma resposta.'

      });

    }


    const dados = await respostaOllama.json();

    const texto = dados.message?.content;


    if (
      typeof texto !== 'string' ||
      !texto.trim()
    ) {

      throw new Error(
        'O Ollama não retornou uma resposta válida.'
      );

    }


    res.json({

      answer: texto.trim(),

      searched: pesquisar,

      sources: fontes

    });


  } catch (erro) {

    console.error(
      'Erro na rota /api/chat:',
      erro.message
    );


    if (erro.name === 'TimeoutError') {

      return res.status(504).json({

        error: 'A solicitação demorou demais. Tente novamente.'

      });

    }


    res.status(500).json({

      error: 'Não foi possível processar a mensagem. Verifique o servidor e tente novamente.'

    });

  }

});



app.listen(PORT, () => {


  console.log(`TerraByte AI está sendo executado em: http://localhost:${PORT}`);


});
