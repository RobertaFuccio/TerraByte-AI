# TerraByte AI

O TerraByte-AI é um assistente virtual desenvolvido para a disciplina de Interação Humano-Computador (IHC). Ele utiliza um personagem 3D para tornar a interação mais interessante e permite conversar por meio de comandos de voz.

As respostas são geradas localmente pelo Ollama, utilizando o modelo Qwen 2.5 3B. O sistema também conta com uma função de pesquisa na internet, utilizada quando a pergunta precisa de informações mais recentes e precisas.

## Tecnologias utilizadas

- HTML e CSS: estrutura e visual da página.
- JavaScript: funcionamento da interface e interação por voz.
- A-Frame: exibição do personagem em 3D.
- Node.js e Express: funcionamento do servidor.
- Ollama: execução local da inteligência artificial.
- Qwen 2.5 3B: modelo responsável pelas respostas.
- Cheerio: extração de informações das páginas encontradas nas pesquisas.

## Requisitos

Para executar o projeto, é necessário ter:

- Node.js instalado.
- Ollama instalado.
- Modelo `qwen2.5:3b` disponível no Ollama.
- Um navegador atualizado.
- Conexão com a internet para utilizar as funcionalidades de pesquisa online.

## Instalação

1. Abra um terminal na pasta principal do projeto.
2. Inicialize o projeto Node.js:

```bash
npm init -y
```

3. Instale as dependências:

```bash
npm install express cheerio
```

4. Baixe o modelo de inteligência artificial:

```bash
ollama pull qwen2.5:3b
```

Para conferir os modelos disponíveis no Ollama:

```bash
ollama list
```

## Como executar

1. Abra o Ollama e verifique se ele está funcionando.
2. Abra um terminal na pasta principal do projeto.
3. Execute o comando:

```bash
npm start
```

4. Abra o navegador e acesse:

```text
http://localhost:8000
```

A aplicação será carregada no navegador.

## Estrutura do projeto

Os principais arquivos do projeto são:

- `index.html`: página principal da aplicação.
- `style.css`: estilos e organização visual da interface.
- `main.js`: funcionalidades de interação, envio de mensagens e comunicação com o servidor.
- `rig.js`: controle dos movimentos e animações do personagem 3D.
- `server.js`: servidor responsável por receber as mensagens, consultar o modelo de IA e realizar pesquisas online.
- `prompt.txt`: instruções utilizadas para orientar as respostas do assistente.
- `package.json`: informações do projeto e dependências.
- `package-lock.json`: registro das versões das dependências instaladas.

## Funcionamento

Ao iniciar a aplicação, o usuário pode ativar o microfone e fazer uma pergunta ao TerraByte. O navegador transforma a fala em texto e envia a mensagem para o servidor.

O servidor encaminha a pergunta ao modelo Qwen 2.5 3B, executado pelo Ollama. Quando necessário, também pode realizar pesquisas na internet para complementar as informações utilizadas na resposta.

Depois disso, a resposta aparece na conversa e é reproduzida por voz. O personagem também possui animações que mudam de acordo com o que está acontecendo, como quando está pensando ou falando.


## Observações

- O servidor deve permanecer em execução enquanto a aplicação estiver sendo utilizada.
- O Ollama precisa estar ativo para que o assistente consiga gerar respostas.
- A pesquisa online depende de uma conexão com a internet.
- Caso o projeto não inicie, verifique se a porta 8000 está disponível e se as dependências estão presentes.

---

