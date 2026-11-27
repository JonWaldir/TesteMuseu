/* =========================================================
   SERVIÇO DE INTERNACIONALIZAÇÃO - MAM
   Idiomas: Português (PT-BR) e Inglês (EN)

   - O português é o idioma original e padrão (dados.js).
   - Não existe cópia dos dados em inglês: os conteúdos são
     traduzidos na hora, via API MyMemory, e guardados no
     navegador (localStorage) para as próximas visitas.
   - Os textos fixos da interface (menu, botões, filtros) têm
     tradução própria, abaixo, sem gastar a API. Se uma chave
     nova for criada em dados.js e não estiver aqui, ela é
     traduzida pela API automaticamente.
   - IDs, URLs, cores, imagens, nomes de artistas e demais
     campos fora de "camposTraduziveis" nunca são traduzidos.
   - Se a API falhar ou atingir o limite diário, o texto
     continua em português (o site nunca fica sem conteúdo).
========================================================= */

class I18nService {

    constructor(dadosBase) {

        this.dadosBase = dadosBase;

        this.idiomaPadrao = 'pt';
        this.idiomas = ['pt', 'en'];

        this.chaveArmazenamento = 'idioma-mam';
        this.chaveCache = 'mam-traducoes-cache';
        this.chaveBloqueio = 'mam-traducoes-bloqueio';

        this.idioma = this.lerIdiomaSalvo();

        /* ---------- API de tradução ---------- */

        this.apiTraducao = 'https://api.mymemory.translated.net/get';

        // Opcional: informar um e-mail aumenta o limite gratuito diário
        // da MyMemory (de 5.000 para 50.000 caracteres).
        this.emailApi = '';

        // A API aceita até 500 bytes por pedido (letras acentuadas contam 2).
        this.limiteBytes = 400;
        this.timeoutRequisicao = 10000;
        this.tentativas = 2;

        // Pedidos simultâneos à API (evita bloqueio por excesso de requisições).
        this.requisicoesSimultaneas = 3;

        // Tempo máximo esperando as traduções na primeira visita. Passou disso,
        // a página abre com o que já foi traduzido (o resto continua em português
        // e fica pronto na próxima visita).
        this.tempoMaximoCarregamento = 15000;

        // Depois de atingir o limite diário, a API não é chamada por 1 hora.
        this.duracaoBloqueio = 60 * 60 * 1000;

        /* ---------- O que é traduzido nos dados ---------- */

        this.camposTraduziveis = {
            museu: ['nome', 'horario', 'sobre'],
            artistas: ['area', 'bio', 'cv'],
            exposicoes: ['area', 'local', 'periodo', 'descricao', 'texto', 'visita', 'creditos', 'alt'],
            feiras: ['area', 'local', 'periodo', 'descricao', 'texto', 'creditos', 'alt'],
            obras: ['area', 'tecnica', 'descricao', 'alt'],
            atividades: ['nome', 'tipo', 'publico', 'data', 'descricao']
        };

        // Campos com vários itens separados por vírgula ("Pintura, Escultura"):
        // cada item é traduzido separadamente, para o filtro de áreas ficar consistente.
        this.camposSeparadosPorVirgula = ['area'];

        /* ---------- Estado ---------- */

        this.cache = this.carregarCache();
        this.pendentes = new Map();
        this.fila = [];
        this.ativas = 0;
        this.temporizadorCache = null;
        this.dadosAtuais = dadosBase;

        window.addEventListener('pagehide', () => this.salvarCache());

        /* =====================================================
           TRADUÇÕES FIXAS DA INTERFACE (EN)
           Mesmo estilo do português: minúsculas onde o português é minúsculo.
        ===================================================== */

        this.traducoes = {

            en: {

                // Menu
                menu_exposicoes: 'exhibitions',
                menu_feiras: 'art fairs',
                menu_artistas: 'artists',
                menu_obras: 'artworks',
                menu_educativo: 'education',
                menu_sobre: 'about and visit',

                // Login
                login: 'login',
                login_titulo: 'Sign in',
                login_usuario: 'Username',
                login_senha: 'Password',
                login_entrar: 'Sign in',
                login_campos: 'Please enter your username and password.',
                login_erro_titulo: 'Unable to sign in',
                login_erro: 'Invalid username or password. Please check your details and try again.',
                login_tentar_novamente: 'Try again',
                login_fechar: 'Close',
                ola_usuario: 'Hello, {nome}',
                sair: 'log out',

                // Adicionar (formulários)
                adicionar: 'add',
                adicionar_exposicao: 'Add exhibition',
                adicionar_artista: 'Add artist',
                adicionar_obra: 'Add artwork',
                adicionar_dica: 'Write the content in Portuguese: the English version is translated automatically.',
                adicionar_obrigatorio: 'Fields marked with * are required.',
                adicionar_erro_salvar: 'Could not save in this browser. Please check that browser storage is enabled.',
                salvar: 'Save',
                limpar_formulario: 'Clear',
                campo_obrigatorio: 'Please fill in this field.',
                escolha: 'Choose…',
                nenhuma: 'None',
                campo_nome: 'Name',
                campo_titulo: 'Title',
                campo_area: 'Medium (separate with commas)',
                campo_cor: 'Highlight color',
                campo_bio: 'Biography',
                campo_cv: 'CV (one item per line)',
                campo_artistas: 'Artists',
                campo_artista: 'Artist',
                campo_curadoria: 'Curatorship',
                campo_local: 'Venue',
                campo_periodo: 'Period',
                campo_descricao: 'Description',
                campo_texto: 'Text (one paragraph per line)',
                campo_visita: 'Visiting information',
                campo_creditos: 'Image credits',
                campo_imagens: 'Images (one path per line, e.g. imagem/expo1.jpg)',
                campo_imagem: 'Image (path, e.g. imagem/obra1.jpg)',
                campo_alt: 'Image description (accessibility)',
                campo_exposicao: 'Exhibition',
                campo_ano: 'Year',
                campo_tecnica: 'Technique',
                campo_dimensoes: 'Dimensions',

                // Botões e links
                instagram: 'instagram',
                site_oficial: 'official website',
                ingressos_oficial: 'tickets on the official website',
                abrir_menu: 'Open menu',
                fechar_detalhes: 'Close details',
                pular: 'Skip to content',
                traduzindo: 'Translating content…',

                // Acessibilidade
                aria_principal: 'Main navigation',
                aria_home: 'MAM – home page',
                aria_idioma: 'Language selection',
                aria_texto: 'Information about {nome}',
                aria_imagens: 'Images of {nome}',

                // Títulos das páginas
                titulo_index: 'Museum of Modern Art of São Paulo',
                titulo_exposicoes: 'Exhibitions',
                titulo_feiras: 'Art fairs',
                titulo_obras: 'Artworks',
                titulo_artistas: 'Artists',
                titulo_educativo: 'Education',
                titulo_sobre: 'About and visit',

                // Página inicial
                secao_em_cartaz: 'on view',
                secao_feiras: 'art fairs',
                secao_obras: 'artworks',
                secao_educativo: 'education',
                secao_sobre: 'about mam',

                todas_exposicoes: 'all exhibitions',
                todas_feiras: 'all art fairs',
                ver_galeria: 'view gallery',
                ver_programacao: 'view program',
                saiba_mais: 'learn more',

                // Exposições e feiras
                ver_exposicao: 'view exhibition',
                obras_destaque: 'featured artworks',
                outras_exposicoes: 'other exhibitions',
                outras_feiras: 'other art fairs',

                // Artistas
                outros_artistas: 'other artists',
                ver_todas_obras: 'view all artworks',
                saiba_artistas: 'discover our artists',
                obra_de: 'Artwork by {nome}',

                // Abas
                aba_bio: 'biography',
                aba_expo: 'exhibitions',
                aba_feira: 'art fairs',
                aba_cv: 'cv',

                // Informações
                rotulo_sobre: 'about',
                artistas_dois_pontos: 'Artists:',
                visitacao: 'Visiting information',
                visite: 'visit us',
                nada_cadastrado: 'Nothing listed yet.',

                // Status
                status_em_cartaz: 'On view',
                status_encerrada: 'Ended',

                // Filtros
                filtros_aria: 'Filters',
                buscar_nome_artista: 'Search by name or artist',
                buscar_artista: 'Search by artist',
                digite_buscar: 'Type to search',
                digite_nome: 'Type the name',
                situacao: 'Status',
                todas: 'All',
                em_cartaz_opcao: 'On view',
                encerradas_opcao: 'Ended (archive)',
                area: 'Medium',
                limpar: 'Clear filters',
                vazio: 'Nothing found. Try another name or clear the filters.',
                nenhum_artista: 'No artists found.',
                contador_exposicoes: '{n} of {total} exhibitions found',
                contador_feiras: '{n} of {total} art fairs found',
                contador_obras: '{n} of {total} artworks found',
                contador_artistas: '{n} of {total} artists found',

                // Carrossel
                imagem_anterior: 'Previous image',
                proxima_imagem: 'Next image',
                ver_imagem: 'View image {n}',

                // Educativo
                educativo_intro: 'Guided visits, workshops, school activities and cultural inclusion initiatives.',
                educativo_inscricao: 'To sign up, use the',
                educativo_canais: "museum's official channels",

                // Sobre
                ingressos_informacoes: 'tickets and information'

            }

        };

    }


    /* =====================================================
       IDIOMA
    ===================================================== */

    get locale() {

        return this.idioma === 'pt'
            ? 'pt-BR'
            : 'en';

    }


    lerIdiomaSalvo() {

        try {

            const salvo = localStorage.getItem(
                this.chaveArmazenamento
            );

            return this.idiomas.includes(salvo)
                ? salvo
                : this.idiomaPadrao;

        } catch (erro) {

            return this.idiomaPadrao;

        }

    }


    definirIdioma(idioma) {

        if (!this.idiomas.includes(idioma)) {
            return false;
        }

        if (this.idioma === idioma) {
            return true;
        }

        this.idioma = idioma;

        this.dadosAtuais = this.dadosBase;

        try {

            localStorage.setItem(
                this.chaveArmazenamento,
                idioma
            );

        } catch (erro) {

            console.warn(
                'Não foi possível salvar o idioma:',
                erro
            );

        }

        window.dispatchEvent(
            new CustomEvent('idiomaAlterado', {
                detail: { idioma }
            })
        );

        return true;

    }


    /* =====================================================
       TEXTOS FIXOS
    ===================================================== */

    t(chave, valores = {}) {

        const textoOriginal =
            this.dadosBase.textos?.[chave] ?? chave;

        let texto = textoOriginal;

        if (this.idioma !== this.idiomaPadrao) {

            // 1) tradução própria; 2) tradução automática já guardada; 3) português.
            texto = this.traducoes[this.idioma]?.[chave]
                ?? this.cache[this.obterChaveCache(textoOriginal)]
                ?? textoOriginal;

        }

        return this.substituirVariaveis(
            texto,
            valores
        );

    }


    temTexto(chave) {

        return Boolean(
            this.dadosBase.textos?.[chave]
        );

    }


    substituirVariaveis(texto, valores = {}) {

        if (typeof texto !== 'string') {
            return texto;
        }

        return Object.entries(valores).reduce(
            (resultado, [nome, valor]) => {

                return resultado.replaceAll(
                    `{${nome}}`,
                    String(valor)
                );

            },
            texto
        );

    }


    /* =====================================================
       CACHE (localStorage)
    ===================================================== */

    obterChaveCache(texto) {

        return `${this.idioma}:${texto}`;

    }


    carregarCache() {

        try {

            const salvo = localStorage.getItem(
                this.chaveCache
            );

            return salvo ? JSON.parse(salvo) : {};

        } catch (erro) {

            console.warn(
                'Não foi possível carregar o cache:',
                erro
            );

            return {};

        }

    }


    salvarCache() {

        clearTimeout(this.temporizadorCache);
        this.temporizadorCache = null;

        try {

            localStorage.setItem(
                this.chaveCache,
                JSON.stringify(this.cache)
            );

        } catch (erro) {

            console.warn(
                'Não foi possível salvar o cache:',
                erro
            );

        }

    }


    // Várias traduções chegam em sequência: grava uma vez só, pouco depois da última.
    agendarSalvarCache() {

        if (this.temporizadorCache) {
            return;
        }

        this.temporizadorCache = setTimeout(
            () => this.salvarCache(),
            400
        );

    }


    // Remove do cache as traduções de textos que não existem mais em dados.js.
    podarCache(textosAtuais) {

        const prefixo = `${this.idioma}:`;
        const vigentes = new Set(
            [...textosAtuais].map(texto => this.obterChaveCache(texto))
        );

        Object.keys(this.cache).forEach(chave => {

            if (chave.startsWith(prefixo) && !vigentes.has(chave)) {
                delete this.cache[chave];
            }

        });

    }


    /* =====================================================
       LIMITE DA API
    ===================================================== */

    apiBloqueada() {

        try {

            return Number(
                localStorage.getItem(this.chaveBloqueio)
            ) > Date.now();

        } catch (erro) {

            return Boolean(this.bloqueioEmMemoria);

        }

    }


    bloquearApi() {

        this.bloqueioEmMemoria = true;

        try {

            localStorage.setItem(
                this.chaveBloqueio,
                String(Date.now() + this.duracaoBloqueio)
            );

        } catch (erro) {
            // Sem localStorage, o bloqueio vale só enquanto a página estiver aberta.
        }

    }


    /* =====================================================
       FILA DE REQUISIÇÕES
    ===================================================== */

    executarNaFila(tarefa) {

        return new Promise((resolve, reject) => {

            this.fila.push({ tarefa, resolve, reject });
            this.processarFila();

        });

    }


    processarFila() {

        while (
            this.ativas < this.requisicoesSimultaneas &&
            this.fila.length > 0
        ) {

            const { tarefa, resolve, reject } = this.fila.shift();

            this.ativas++;

            tarefa()
                .then(resolve, reject)
                .finally(() => {
                    this.ativas--;
                    this.processarFila();
                });

        }

    }


    /* =====================================================
       DIVISÃO DE TEXTOS LONGOS
    ===================================================== */

    bytes(texto) {

        return new TextEncoder().encode(texto).length;

    }


    // Divide por frases (melhor tradução); só corta por palavras se uma frase sozinha for grande demais.
    dividirTexto(texto) {

        if (this.bytes(texto) <= this.limiteBytes) {
            return [texto];
        }

        const frases = texto.match(/[^.!?]+[.!?]+\s*|[^.!?]+$/g) || [texto];
        const partes = [];

        let atual = '';

        for (const frase of frases) {

            if (this.bytes(atual + frase) <= this.limiteBytes) {
                atual += frase;
                continue;
            }

            if (atual.trim()) {
                partes.push(atual.trim());
                atual = '';
            }

            if (this.bytes(frase) <= this.limiteBytes) {
                atual = frase;
            } else {
                partes.push(...this.cortarPorPalavras(frase));
            }

        }

        if (atual.trim()) {
            partes.push(atual.trim());
        }

        return partes;

    }


    cortarPorPalavras(frase) {

        const partes = [];

        let atual = '';

        for (const palavra of frase.split(/\s+/).filter(Boolean)) {

            const candidata = atual ? `${atual} ${palavra}` : palavra;

            if (this.bytes(candidata) > this.limiteBytes && atual) {
                partes.push(atual);
                atual = palavra;
            } else {
                atual = candidata;
            }

        }

        if (atual) {
            partes.push(atual);
        }

        return partes;

    }


    /* =====================================================
       REQUISIÇÃO À API MYMEMORY
    ===================================================== */

    decodificarEntidades(texto) {

        return texto
            .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
            .replace(/&#(\d+);/g, (_, codigo) => String.fromCodePoint(Number(codigo)))
            .replace(/&quot;/g, '"')
            .replace(/&apos;/g, "'")
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .replace(/&amp;/g, '&');

    }


    async requisitarTraducao(texto) {

        if (this.apiBloqueada()) {

            throw new Error(
                'Limite diário da API de tradução atingido; nova tentativa mais tarde.'
            );

        }

        let ultimoErro;

        for (let tentativa = 1; tentativa <= this.tentativas; tentativa++) {

            const controller = new AbortController();

            const temporizador = setTimeout(
                () => controller.abort(),
                this.timeoutRequisicao
            );

            try {

                const parametros = new URLSearchParams({

                    q: texto,
                    langpair: `${this.idiomaPadrao}|${this.idioma}`

                });

                if (this.emailApi) {
                    parametros.set('de', this.emailApi);
                }

                const resposta = await fetch(
                    `${this.apiTraducao}?${parametros.toString()}`,
                    {
                        method: 'GET',
                        signal: controller.signal
                    }
                );

                if (resposta.status === 429) {

                    this.bloquearApi();
                    throw new Error('Limite da API de tradução atingido (HTTP 429).');

                }

                if (!resposta.ok) {

                    throw new Error(
                        `Erro HTTP: ${resposta.status}`
                    );

                }

                const dados = await resposta.json();
                const traduzido = dados.responseData?.translatedText;

                // Ao esgotar a cota, a API devolve um aviso no lugar da tradução.
                // Sem esta verificação, o aviso seria exibido e guardado no cache.
                if (
                    Number(dados.responseStatus) === 429 ||
                    /MYMEMORY WARNING/i.test(traduzido || '')
                ) {

                    this.bloquearApi();
                    throw new Error('Limite diário gratuito da API de tradução atingido.');

                }

                if (
                    Number(dados.responseStatus) !== 200 ||
                    !traduzido
                ) {

                    throw new Error(
                        'A API não retornou uma tradução válida.'
                    );

                }

                return this.decodificarEntidades(traduzido);

            } catch (erro) {

                ultimoErro = erro;

                // Limite atingido: não adianta tentar de novo.
                if (this.apiBloqueada()) {
                    break;
                }

            } finally {

                clearTimeout(temporizador);

            }

        }

        throw ultimoErro;

    }


    /* =====================================================
       TRADUÇÃO DE TEXTO DINÂMICO
    ===================================================== */

    // {n}, {total} e {nome} precisam continuar iguais depois da tradução.
    marcadoresIguais(original, traduzido) {

        const marcadores = texto =>
            (texto.match(/\{[^}]+\}/g) || []).sort().join('|');

        return marcadores(original) === marcadores(traduzido);

    }


    async traduzir(texto) {

        if (
            typeof texto !== 'string' ||
            !texto.trim()
        ) {

            return texto;

        }

        if (this.idioma === this.idiomaPadrao) {
            return texto;
        }

        const chave = this.obterChaveCache(texto);

        if (typeof this.cache[chave] === 'string') {
            return this.cache[chave];
        }

        if (this.pendentes.has(chave)) {

            return this.pendentes.get(chave);

        }

        const promessa = this.traduzirNovo(texto, chave)
            .finally(() => this.pendentes.delete(chave));

        this.pendentes.set(
            chave,
            promessa
        );

        return promessa;

    }


    async traduzirNovo(texto, chave) {

        try {

            const partes = this.dividirTexto(texto);

            const traducoes = await Promise.all(
                partes.map(parte =>
                    this.executarNaFila(() =>
                        this.requisitarTraducao(parte)
                    )
                )
            );

            const resultado = traducoes.join(' ');

            if (!this.marcadoresIguais(texto, resultado)) {
                return texto;
            }

            this.cache[chave] = resultado;
            this.agendarSalvarCache();

            return resultado;

        } catch (erro) {

            console.warn(
                'Falha na tradução. Mantendo texto original:',
                erro.message
            );

            return texto;

        }

    }


    /* =====================================================
       TRADUÇÃO CONTROLADA DOS CAMPOS
    ===================================================== */

    // Copia os dados aplicando "transformar" a cada texto dos campos traduzíveis.
    // Todo o resto (ids, cores, imagens, links, nomes de artistas...) é mantido como está.
    transformarCampos(transformar) {

        const dados = this.dadosBase;

        const aplicar = (valor, campo) => {

            if (Array.isArray(valor)) {
                return valor.map(item => aplicar(item, campo));
            }

            if (typeof valor !== 'string' || !/\p{L}/u.test(valor)) {
                return valor;
            }

            if (this.camposSeparadosPorVirgula.includes(campo)) {

                return valor
                    .split(',')
                    .map(parte => parte.trim())
                    .filter(Boolean)
                    .map(transformar)
                    .join(', ');

            }

            return transformar(valor);

        };

        const copiar = (objeto, campos) => {

            const copia = { ...objeto };

            campos.forEach(campo => {

                if (campo in copia) {
                    copia[campo] = aplicar(copia[campo], campo);
                }

            });

            return copia;

        };

        const resultado = { ...dados };

        Object.entries(this.camposTraduziveis).forEach(([grupo, campos]) => {

            const origem = dados[grupo];

            if (!origem) {
                return;
            }

            resultado[grupo] = Array.isArray(origem)
                ? origem.map(item => copiar(item, campos))
                : copiar(origem, campos);

        });

        return resultado;

    }


    // Todos os textos que precisam de tradução automática (sem repetições).
    coletarTextos() {

        const textos = new Set();

        this.transformarCampos(texto => {
            textos.add(texto);
            return texto;
        });

        // Textos fixos novos, ainda sem tradução própria no dicionário acima.
        Object.entries(this.dadosBase.textos || {}).forEach(([chave, texto]) => {

            if (!(chave in (this.traducoes[this.idioma] || {}))) {
                textos.add(texto);
            }

        });

        return textos;

    }


    montarDadosTraduzidos() {

        return this.transformarCampos(texto =>
            this.cache[this.obterChaveCache(texto)] ?? texto
        );

    }


    /* =====================================================
       OBTENÇÃO DOS DADOS TRADUZIDOS
    ===================================================== */

    async obterDados() {

        if (this.idioma === this.idiomaPadrao) {

            this.dadosAtuais = this.dadosBase;

            return this.dadosBase;

        }

        const textos = this.coletarTextos();

        const trabalho = Promise.all(
            [...textos].map(texto => this.traduzir(texto))
        );

        let temporizador;

        const limite = new Promise(resolve => {
            temporizador = setTimeout(resolve, this.tempoMaximoCarregamento);
        });

        await Promise.race([trabalho, limite]);

        clearTimeout(temporizador);

        this.podarCache(textos);
        this.salvarCache();

        // O que não ficou pronto a tempo (ou falhou) permanece em português.
        this.dadosAtuais = this.montarDadosTraduzidos();

        return this.dadosAtuais;

    }

}
