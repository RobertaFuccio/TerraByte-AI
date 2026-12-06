
AFRAME.registerComponent('terrabyte-rig', {

  init() {

    this.ossos = {};
    this.rodas = {};

    this.rotacoesBase = new Map();
    this.rotacoesBaseRodas = new Map();
    this.eixosRodas = new Map();

    this.materiaisOlhos = [];

    this.falando = false;
    this.animacao = 'idle';
    this.tempoAnimacao = 0;
    this.duracaoCumprimento = 2.8;

    this.movendo = false;
    this.anguloRodas = 0;
    this.velocidadeRodas = 3.5;
    this.sentidoGiro = -1;

    this.el.addEventListener(
      'model-loaded',
      () => this.aoCarregarModelo()
    );

    this.el.addEventListener('model-error', () => {

      document.querySelector('#model-error')
        ?.classList.remove('hidden');

      document.querySelector('#load-status')
        ?.classList.add('hidden');

    });

  },

  aoCarregarModelo() {

    const raizModelo = this.el.getObject3D('mesh');

    if (!raizModelo) return;

    this.ossos = {};
    this.rodas = {};

    this.rotacoesBase.clear();
    this.rotacoesBaseRodas.clear();
    this.eixosRodas.clear();

    this.materiaisOlhos = [];

    const nomesOssos = [
      'root',
      'corpo',
      'tronco',
      'pescoco',
      'cabeca',
      'ombrodireito',
      'ombroesquerdo',
      'bracodireito',
      'bracoesquerdo',
      'antebracodireito',
      'antebracoesquerdo'
    ];

    const nomesRodas = [
      'rodasd',
      'rodase'
    ];

    raizModelo.traverse(no => {

      const nome = (no.name || '').toLowerCase();

      if (
        no.isBone &&
        nomesOssos.includes(nome) &&
        !this.ossos[nome]
      ) {

        this.ossos[nome] = no;

        this.rotacoesBase.set(
          nome,
          no.rotation.clone()
        );

      }

      if (
        nomesRodas.includes(nome) &&
        no.children &&
        no.children.length > 0
      ) {

        this.rodas[nome] = no;

      }

      if (!no.isMesh || nome !== 'olhos') return;

      const materiaisOriginais = Array.isArray(no.material)
        ? no.material
        : [no.material];

      const novosMateriais = materiaisOriginais.map(material => {

        const copia = material.clone();

        copia.emissive = new THREE.Color(0xff2525);
        copia.emissiveIntensity = 0.85;
        copia.needsUpdate = true;

        this.materiaisOlhos.push({
          material: copia,
          intensidadeBase: 0.85
        });

        return copia;

      });

      no.material = Array.isArray(no.material)
        ? novosMateriais
        : novosMateriais[0];

    });

    for (const [nome, roda] of Object.entries(this.rodas)) {

      const malha = roda.children.find(filho => filho.isMesh);

      if (!malha) {
        delete this.rodas[nome];
        continue;
      }

      const geometria = malha.geometry;

      if (!geometria.boundingBox) {
        geometria.computeBoundingBox();
      }

      const centro = new THREE.Vector3();

      geometria.boundingBox.getCenter(centro);

      const posicaoOriginal = malha.position.clone();
      const rotacaoOriginal = malha.quaternion.clone();
      const escalaOriginal = malha.scale.clone();

      const deslocamento = centro.clone()
        .multiply(escalaOriginal)
        .applyQuaternion(rotacaoOriginal);

      const pivo = new THREE.Group();

      pivo.name = `pivo_${nome}`;

      pivo.position.copy(posicaoOriginal).add(deslocamento);
      pivo.quaternion.copy(rotacaoOriginal);
      pivo.scale.copy(escalaOriginal);

      roda.add(pivo);
      roda.remove(malha);

      malha.position.copy(centro).negate();
      malha.quaternion.identity();
      malha.scale.set(1, 1, 1);

      pivo.add(malha);

      this.rodas[nome] = pivo;

      this.rotacoesBaseRodas.set(
        nome,
        pivo.quaternion.clone()
      );

      this.eixosRodas.set(
        nome,
        new THREE.Vector3(1, 0, 0)
      );

    }

    this.definirAnimacao('idle');

    const status = document.querySelector('#load-status');

    if (status) {

      status.textContent =
        `TerraByte carregado · ` +
        `${Object.keys(this.ossos).length} ossos · ` +
        `${Object.keys(this.rodas).length} rodas`;

      setTimeout(() => {
        status.classList.add('hidden');
      }, 5000);

    }

    window.terraByte = this;

  },

  definirAnimacao(nome) {

    const proximaAnimacao = (nome || 'idle').toLowerCase();

    const animacoesDisponiveis = [
      'idle',
      'talking',
      'thinking'
    ];

    this.animacao = animacoesDisponiveis.includes(proximaAnimacao)
      ? proximaAnimacao
      : 'idle';

    this.tempoAnimacao = 0;

    return true;

  },

  definirFala(ativa) {

    this.falando = Boolean(ativa);

    if (this.falando) {

      this.definirAnimacao('talking');

    } else {

      this.definirAnimacao('idle');

      this.materiaisOlhos.forEach(({ material, intensidadeBase }) => {

        material.emissiveIntensity = intensidadeBase;

      });

    }

  },

  definirMovimento(ativo) {

    this.movendo = Boolean(ativo);

    this.anguloRodas = 0;

    if (this.movendo) return;

    for (const [nome, roda] of Object.entries(this.rodas)) {

      const rotacaoBase = this.rotacoesBaseRodas.get(nome);

      if (!rotacaoBase) continue;

      roda.quaternion.copy(rotacaoBase);

    }

  },

  definirVelocidadeRodas(velocidade) {

    const valor = Number(velocidade);

    if (!Number.isFinite(valor)) return;

    this.velocidadeRodas = Math.max(0, valor);

  },

  animarRodas(deltaTempo) {

    if (!this.movendo) return;

    this.anguloRodas +=
      this.velocidadeRodas *
      deltaTempo *
      this.sentidoGiro;

    this.anguloRodas %= Math.PI * 2;

    for (const [nome, roda] of Object.entries(this.rodas)) {

      const rotacaoBase = this.rotacoesBaseRodas.get(nome);
      const eixo = this.eixosRodas.get(nome);

      if (!rotacaoBase || !eixo) continue;

      const deslocamento = new THREE.Quaternion();

      deslocamento.setFromAxisAngle(
        eixo,
        this.anguloRodas
      );

      roda.quaternion
        .copy(rotacaoBase)
        .multiply(deslocamento);

    }

  },

  aplicarPose(tempo) {

    for (const [nome, osso] of Object.entries(this.ossos)) {

      const rotacaoBase = this.rotacoesBase.get(nome);

      if (rotacaoBase) {
        osso.rotation.copy(rotacaoBase);
      }

    }

    const adicionarRotacao = (
      nome,
      x = 0,
      y = 0,
      z = 0
    ) => {

      const osso = this.ossos[nome];

      if (!osso) return;

      osso.rotation.x += x;
      osso.rotation.y += y;
      osso.rotation.z += z;

    };

    const seno = Math.sin;

    if (this.animacao === 'idle') {

      adicionarRotacao(
        'corpo',
        0.008 * seno(tempo * 1.2),
        0,
        0.012 * seno(tempo * 0.8)
      );

      adicionarRotacao(
        'tronco',
        0.018 * seno(tempo * 1.7),
        0,
        0.025 * seno(tempo * 0.9)
      );

      adicionarRotacao(
        'pescoco',
        0.025 * seno(tempo * 1.3),
        0.035 * seno(tempo * 0.8),
        0
      );

      adicionarRotacao(
        'cabeca',
        0.018 * seno(tempo * 1.8),
        0.025 * seno(tempo * 1.1),
        0.012 * seno(tempo * 0.7)
      );

      adicionarRotacao(
        'ombrodireito',
        0,
        0,
        0.012 * seno(tempo * 1.1)
      );

      adicionarRotacao(
        'ombroesquerdo',
        0,
        0,
        -0.012 * seno(tempo * 1.1)
      );

    } else if (this.animacao === 'talking') {

      adicionarRotacao(
        'corpo',
        0.008 * seno(tempo * 1.2),
        0,
        0.012 * seno(tempo * 0.8)
      );

      adicionarRotacao(
        'tronco',
        0.018 * seno(tempo * 1.7) +
        0.012 * seno(tempo * 5.5),
        0,
        0.025 * seno(tempo * 0.9)
      );

      adicionarRotacao(
        'pescoco',
        0.025 * seno(tempo * 1.3),
        0.035 * seno(tempo * 0.8),
        0
      );

      adicionarRotacao(
        'cabeca',
        0.018 * seno(tempo * 1.8) +
        0.035 * seno(tempo * 5.5),
        0.025 * seno(tempo * 1.1),
        0.012 * seno(tempo * 0.7)
      );

    } else if (this.animacao === 'thinking') {

      adicionarRotacao(
        'cabeca',
        0.08,
        0.12,
        -0.06
      );

      adicionarRotacao(
        'pescoco',
        0.035,
        0.04,
        0
      );

      adicionarRotacao(
        'ombroesquerdo',
        0,
        0,
        0.12
      );

      adicionarRotacao(
        'bracoesquerdo',
        -0.12,
        0,
        0.18
      );

      adicionarRotacao(
        'antebracoesquerdo',
        0,
        0,
        -0.18
      );

      adicionarRotacao(
        'tronco',
        0.015 * seno(tempo * 1.2),
        0,
        0
      );

    }

  },

  tick(tempo, delta) {

    const deltaTempo = Math.min(
      (delta || 16) / 1000,
      0.05
    );

    this.tempoAnimacao += deltaTempo;
    

    this.aplicarPose(this.tempoAnimacao);

    this.animarRodas(deltaTempo);

    if (this.materiaisOlhos.length && this.falando) {

      const tempoAtual = tempo / 1000;

      const pulsacao = (
        Math.sin(tempoAtual * 10.5) > 0.84 ||
        Math.sin(tempoAtual * 7.1 + 1.1) > 0.96
      ) ? 0.08 : 1;

      this.materiaisOlhos.forEach(({ material, intensidadeBase }) => {

        material.emissiveIntensity =
          intensidadeBase * pulsacao;

      });

    }

  },

  remove() {

    this.movendo = false;

  }

});
