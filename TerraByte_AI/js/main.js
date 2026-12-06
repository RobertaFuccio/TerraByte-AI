
const mascote = document.querySelector('#mascot');
const conversa = document.querySelector('#chat');
const botaoVoz = document.querySelector('#voice');
const statusVoz = document.querySelector('#voice-status');
const statusConexao = document.querySelector('#connection-status');
const statusModelo = document.querySelector('#load-status');
const erroModelo = document.querySelector('#model-error');

const URL_API = '/api/chat';
const ReconhecimentoVoz =
    window.SpeechRecognition || window.webkitSpeechRecognition;

let reconhecimento = null;
let ouvindo = false;
let processando = false;
let reconhecimentoAtivo = false;

let historico = [];
let ultimaMensagem = '';
let instanteUltimaMensagem = 0;

function adicionarMensagem(texto, autor, fontes = []) {
    const balao = document.createElement('div');

    balao.className = `bubble ${autor}`;
    balao.textContent = texto;

    if (autor === 'bot' && fontes.length > 0) {
        const lista = document.createElement('ul');
        lista.className = 'sources';

        fontes.forEach(fonte => {
            if (!fonte.url) return;

            let endereco;

            try {
                endereco = new URL(fonte.url);

                if (!['http:', 'https:'].includes(endereco.protocol)) {
                    return;
                }
            } catch (erro) {
                return;
            }

            const item = document.createElement('li');
            const link = document.createElement('a');

            link.href = endereco.href;
            link.textContent = fonte.title || endereco.hostname;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';

            item.appendChild(link);
            lista.appendChild(item);
        });

        if (lista.children.length > 0) {
            balao.appendChild(lista);
        }
    }

    conversa.appendChild(balao);
    conversa.scrollTop = conversa.scrollHeight;
}

function definirStatus(texto) {
    statusVoz.textContent = texto;
}

function obterRig() {
    return mascote?.components?.['terrabyte-rig'];
}

function controlarMovimento(ativo) {
    obterRig()?.definirMovimento(ativo);
}

function animarPersonagem(nome) {
    obterRig()?.definirAnimacao(nome);
}

function controlarFala(ativa) {
    obterRig()?.definirFala(ativa);
}

async function verificarServidor() {
    try {
        const resposta = await fetch('/api/status');

        if (!resposta.ok) {
            throw new Error('Servidor indisponível');
        }

        statusConexao.classList.remove('offline');
        statusConexao.classList.add('online');
        statusConexao.title = 'Servidor conectado';

    } catch (erro) {
        statusConexao.classList.remove('online');
        statusConexao.classList.add('offline');
        statusConexao.title = 'Servidor indisponível';
    }
}

async function perguntarIA(mensagem) {
    const mensagens = [
        ...historico,
        {
            role: 'user',
            content: mensagem
        }
    ];

    const resposta = await fetch(URL_API, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            messages: mensagens
        })
    });

    const dados = await resposta.json();

    if (!resposta.ok) {
        throw new Error(
            dados.error || 'Não foi possível obter uma resposta.'
        );
    }

    if (
        typeof dados.answer !== 'string' ||
        !dados.answer.trim()
    ) {
        throw new Error('A IA não retornou uma resposta válida.');
    }

    return dados;
}

function falarResposta(texto) {
    return new Promise(resolve => {
        if (!('speechSynthesis' in window) || !ouvindo) {
            resolve();
            return;
        }

        speechSynthesis.cancel();

        const fala = new SpeechSynthesisUtterance(texto);

        fala.lang = 'pt-BR';
        fala.rate = 0.92;
        fala.pitch = 0.72;

        fala.onstart = () => {
            controlarFala(true);
            definirStatus('TerraByte está falando...');
        };

        fala.onend = () => {
            controlarFala(false);
            resolve();
        };

        fala.onerror = () => {
            controlarFala(false);
            resolve();
        };

        speechSynthesis.speak(fala);
    });
}

async function processarMensagem(mensagem) {
    if (processando || !ouvindo) return;

    processando = true;

    adicionarMensagem(mensagem, 'user');
    animarPersonagem('thinking');
    definirStatus('TerraByte está pensando...');

    try {
        const dados = await perguntarIA(mensagem);
        const resposta = dados.answer;

        historico.push(
            {
                role: 'user',
                content: mensagem
            },
            {
                role: 'assistant',
                content: resposta
            }
        );

        if (historico.length > 12) {
            historico = historico.slice(-12);
        }

        adicionarMensagem(resposta, 'bot', dados.sources || []);

        if (ouvindo) {
            await falarResposta(resposta);
        }

    } catch (erro) {
        console.error('Erro ao processar mensagem:', erro);

        const mensagemErro =
            'Não consegui responder agora. Confira se o servidor e o Ollama estão ligados e tente novamente.'
        adicionarMensagem(mensagemErro, 'bot');

        if (ouvindo) {
            await falarResposta(mensagemErro);
        }

    } finally {
        processando = false;

        if (ouvindo) {
            animarPersonagem('idle');
            definirStatus('Pode falar novamente!');
            iniciarReconhecimento();
        } else {
            controlarMovimento(false);
            controlarFala(false);
            animarPersonagem('idle');
            definirStatus('Conversa encerrada.');
        }
    }
}

function iniciarReconhecimento() {
    if (
        !reconhecimento ||
        !ouvindo ||
        processando ||
        reconhecimentoAtivo
    ) {
        return;
    }

    try {
        reconhecimento.start();
    } catch (erro) {
        console.warn(
            'Não foi possível iniciar o reconhecimento:',
            erro.message
        );
    }
}

function encerrarConversa() {
    ouvindo = false;

    controlarMovimento(false);
    controlarFala(false);
    animarPersonagem('idle');

    if (reconhecimentoAtivo) {
        reconhecimento.stop();
    }

    if ('speechSynthesis' in window) {
        speechSynthesis.cancel();
    }

    botaoVoz.textContent = '🎙 Começar conversa';
    definirStatus('Conversa encerrada.');
}

function iniciarConversa() {
    ouvindo = true;

    controlarMovimento(true);

    ultimaMensagem = '';
    instanteUltimaMensagem = 0;

    botaoVoz.textContent = '⏹ Encerrar conversa';
    definirStatus('Preparando microfone...');

    iniciarReconhecimento();
}

if (ReconhecimentoVoz) {
    reconhecimento = new ReconhecimentoVoz();

    reconhecimento.lang = 'pt-BR';
    reconhecimento.interimResults = false;
    reconhecimento.continuous = false;
    reconhecimento.maxAlternatives = 1;

    reconhecimento.onstart = () => {
        reconhecimentoAtivo = true;

        botaoVoz.textContent = '⏹ Encerrar conversa';
        definirStatus('Pode falar, estou ouvindo!');
    };

    reconhecimento.onresult = evento => {
        let transcricao = '';

        for (
            let i = evento.resultIndex;
            i < evento.results.length;
            i++
        ) {
            if (evento.results[i].isFinal) {
                transcricao += evento.results[i][0].transcript;
            }
        }

        const mensagem = transcricao.trim();

        if (!mensagem || processando || !ouvindo) return;

        const normalizada = mensagem
            .toLocaleLowerCase('pt-BR')
            .replace(/[.,!?;:]/g, '')
            .trim();

        const agora = Date.now();

        if (
            normalizada === ultimaMensagem &&
            agora - instanteUltimaMensagem < 5000
        ) {
            return;
        }

        ultimaMensagem = normalizada;
        instanteUltimaMensagem = agora;

        processarMensagem(mensagem);
    };

    reconhecimento.onerror = evento => {
        console.error('Erro no reconhecimento de voz:', evento.error);

        if (
            evento.error === 'not-allowed' ||
            evento.error === 'service-not-allowed'
        ) {
            encerrarConversa();

            definirStatus(
                'Preciso acessar seu microfone para conversar por voz. Aceite a permissão no navegador e tente novamente.'
            );

        } else if (
            evento.error !== 'no-speech' &&
            evento.error !== 'aborted'
        ) {
            definirStatus(
                'Não entendi muito bem o que você falou. Pode repetir?'
            );
        }
    };

    reconhecimento.onend = () => {
        reconhecimentoAtivo = false;

        if (ouvindo && !processando) {
            iniciarReconhecimento();
        }

        if (!ouvindo) {
            botaoVoz.textContent = '🎙 Começar conversa';
        }
    };

    botaoVoz.addEventListener('click', () => {
        if (ouvindo) {
            encerrarConversa();
        } else {
            iniciarConversa();
        }
    });

} else {
    botaoVoz.disabled = true;
    botaoVoz.textContent = 'Voz não suportada';

    definirStatus(
        'Não consegui acessar o reconhecimento de voz neste navegador. Tente abrir pelo Google Chrome ou Microsoft Edge.'
    );
}

mascote.addEventListener('model-loaded', () => {
    statusModelo.classList.add('hidden');
    erroModelo.classList.add('hidden');
});

mascote.addEventListener('model-error', () => {
    statusModelo.classList.add('hidden');
    erroModelo.classList.remove('hidden');
});

verificarServidor();
