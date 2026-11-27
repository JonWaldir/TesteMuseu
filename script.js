// Pego a página atual (definida no <body data-pagina="...">) e os elementos que uso nos filtros.
const pagina = document.body.dataset.pagina;
const tela = document.getElementById('tela');
const filtroInput = document.getElementById('filtroInput');
const filtroArea = document.getElementById('filtroArea');
const filtroStatus = document.getElementById('filtroStatus');
const limparFiltros = document.getElementById('limparFiltros');
const contador = document.getElementById('contador');

// Os dados vêm de dados.js (única fonte, em português). O I18nService (i18n-service.js)
// devolve esses mesmos dados já traduzidos para o idioma escolhido.
// Exposições, artistas e obras adicionados pelo botão "adicionar" (guardados neste navegador)
// entram nos dados antes da tradução.
const registros = new RegistrosService();
registros.mesclarEm(dadosSite);

const i18n = new I18nService(dadosSite);
const idioma = i18n.idioma;

// Usuários e validação do login (auth-service.js).
const auth = new AuthService(usuariosSite);
let museu, artistas, exposicoes, obras, tipos;


// ---------- Idioma ----------

// Ao clicar em PT ou EN, o serviço guarda a escolha e a página recarrega (continua na mesma exposição, feira ou artista).
document.addEventListener('click', evento => {
    const botao = evento.target.closest('.botao-idioma');

    if (!botao) return;

    const novoIdioma = botao.dataset.idioma;

    if (!novoIdioma || novoIdioma === i18n.idioma) {
        return;
    }

    const alterado = i18n.definirIdioma(novoIdioma);

    if (alterado) {
        window.location.reload();
    }
});

// Busca um texto fixo do idioma atual. Troca {n}, {nome}, {total} pelos valores informados.
function t(chave, valores = {}) {
    return i18n.t(chave, valores);
}


// Evita que textos dos dados sejam interpretados como código HTML.
function escaparHTML(valor) {
    return String(valor ?? '').replace(/[&<>"']/g, caractere => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[caractere]);
}

// Texto fixo já protegido, pronto para colocar no HTML.
function te(chave, valores) {
    return escaparHTML(t(chave, valores));
}


// O valor pode estar como booleano ou como texto nos dados.
function obterBooleano(valor) {
    return valor === true || valor === 'true';
}


// Não deixo endereços com esquemas perigosos serem usados nas imagens.
function obterImagemSegura(valor) {
    const url = String(valor ?? '').trim();

    if (
        url.startsWith('javascript:') ||
        url.startsWith('data:') ||
        url.startsWith('vbscript:')
    ) {
        return '';
    }

    return url;
}


// As áreas podem estar em uma lista ou separadas por vírgulas.
function obterAreas(item) {
    const areas = Array.isArray(item.area)
        ? item.area
        : String(item.area || '').split(',');

    return areas
        .map(area => String(area).trim())
        .filter(Boolean);
}


// Busca artistas pelo id.
function obterNomeArtista(id) {
    const artista = artistas.find(a => a.id === id);
    return artista ? artista.nome : '';
}

function obterNomesArtistas(ids) {
    return ids.map(obterNomeArtista).filter(Boolean).join(', ');
}

// Lista de artistas com link para a página de cada um.
function montarLinksArtistas(ids) {
    return ids
        .map(id => artistas.find(a => a.id === id))
        .filter(Boolean)
        .map(a => `<a class="texto-link" href="artista.html?id=${escaparHTML(a.id)}">${escaparHTML(a.nome)}</a>`)
        .join(', ');
}


// Se existir foto, mostro a foto. Se não existir, mostro um bloco colorido (o matiz muda a cor de cada slide).
function montarImagem(src, cor, alt, matiz = 0) {
    const imagem = obterImagemSegura(src);

    if (imagem) {
        return `<img src="${escaparHTML(imagem)}" class="imagem-cartao" alt="${escaparHTML(alt)}" loading="lazy">`;
    }

    return `<div class="bloco-cor" style="--cor:${escaparHTML(cor)}; filter:hue-rotate(${Number(matiz) || 0}deg)" role="img" aria-label="${escaparHTML(alt)}"></div>`;
}


// Troca os textos fixos que já estão escritos no HTML (títulos e filtros das páginas de lista).
function aplicarTextosFixos() {
    document.documentElement.lang = i18n.locale;

    document.querySelectorAll('[data-texto]').forEach(elemento => {
        elemento.textContent = t(elemento.dataset.texto);
    });

    document.querySelectorAll('[data-placeholder]').forEach(elemento => {
        elemento.placeholder = t(elemento.dataset.placeholder);
    });

    document.querySelectorAll('[data-aria]').forEach(elemento => {
        elemento.setAttribute('aria-label', t(elemento.dataset.aria));
    });

    document.querySelectorAll('[data-title]').forEach(elemento => {
    elemento.title = t(elemento.dataset.title);
    });

    // As páginas de detalhe usam o nome do item como título; as outras usam o texto fixo.
    if (i18n.temTexto('titulo_' + pagina)) {
        document.title = t('titulo_' + pagina) + ' – MAM';
    }
}


// ---------- Login ----------

// Área do menu: botão "login" ou, depois de entrar, só "Olá, [nome]".
function htmlAreaLogin() {
    const usuario = auth.usuarioLogado();

    if (usuario) {
        return `
            <span class="saudacao-usuario">${te('ola_usuario', { nome: usuario.nome })}</span>
            <button type="button" class="botao-sair" id="botaoSair">${te('sair')}</button>
        `;
    }

    return `<button type="button" class="botao-escuro" data-bs-toggle="modal" data-bs-target="#modalLogin">${te('login')}</button>`;
}

function atualizarAreaLogin() {
    const area = document.getElementById('areaLogin');

    if (area) {
        area.innerHTML = htmlAreaLogin();
    }

    atualizarBotaoAdicionar();
}

// Indica que o pop-up de erro foi aberto e que o login deve voltar depois dele.
let reabrirLoginAposErro = false;

// Cria uma vez só as janelas de login e de erro (mesmo visual da janela das obras).
function montarJanelasLogin() {
    if (document.getElementById('janelasLogin')) {
        return;
    }

    const area = document.createElement('div');
    area.id = 'janelasLogin';

    area.innerHTML = `
        <div class="modal fade" id="modalLogin" tabindex="-1" aria-labelledby="tituloLogin" aria-hidden="true">
            <div class="modal-dialog modal-dialog-centered modal-sm-login">
                <div class="modal-content rounded-0">
                    <div class="modal-body p-4">
                        <button type="button" class="btn-close float-end" data-bs-dismiss="modal" aria-label="${te('login_fechar')}"></button>
                        <hr class="linha">
                        <h2 id="tituloLogin" class="titulo-secao">${te('login_titulo')}</h2>
                        <form id="formLogin" novalidate>
                            <div class="mb-3">
                                <label class="form-label fw-semibold" for="loginUsuario">${te('login_usuario')}</label>
                                <input type="text" class="form-control" id="loginUsuario" name="usuario" autocomplete="username" autocapitalize="none" spellcheck="false">
                            </div>
                            <div class="mb-4">
                                <label class="form-label fw-semibold" for="loginSenha">${te('login_senha')}</label>
                                <input type="password" class="form-control" id="loginSenha" name="senha" autocomplete="current-password">
                            </div>
                            <button type="submit" class="botao-escuro w-100">${te('login_entrar')}</button>
                        </form>
                    </div>
                </div>
            </div>
        </div>

        <div class="modal fade" id="modalLoginErro" tabindex="-1" aria-labelledby="tituloLoginErro" aria-describedby="mensagemLoginErro" aria-hidden="true">
            <div class="modal-dialog modal-dialog-centered modal-sm-login">
                <div class="modal-content rounded-0">
                    <div class="modal-body p-4">
                        <button type="button" class="btn-close float-end" data-bs-dismiss="modal" aria-label="${te('login_fechar')}"></button>
                        <hr class="linha linha-erro">
                        <h2 id="tituloLoginErro" class="titulo-secao">${te('login_erro_titulo')}</h2>
                        <p id="mensagemLoginErro" role="alert"></p>
                        <button type="button" class="botao-escuro w-100" data-bs-dismiss="modal">${te('login_tentar_novamente')}</button>
                    </div>
                </div>
            </div>
        </div>
    `;

    document.body.appendChild(area);

    const janelaLogin = document.getElementById('modalLogin');
    const janelaErro = document.getElementById('modalLoginErro');
    const campoUsuario = document.getElementById('loginUsuario');
    const campoSenha = document.getElementById('loginSenha');

    janelaLogin.addEventListener('shown.bs.modal', () => {
        (campoUsuario.value ? campoSenha : campoUsuario).focus();
    });

    // A senha nunca fica no campo; o usuário só é mantido quando o login volta depois de um erro.
    janelaLogin.addEventListener('hidden.bs.modal', () => {
        campoSenha.value = '';

        if (!reabrirLoginAposErro) {
            campoUsuario.value = '';
        }
    });

    janelaErro.addEventListener('hidden.bs.modal', () => {
        if (reabrirLoginAposErro) {
            reabrirLoginAposErro = false;
            bootstrap.Modal.getOrCreateInstance(janelaLogin).show();
        }
    });
}

// Fecha uma janela mesmo que ela ainda esteja abrindo (o Bootstrap ignora hide() durante a animação).
function fecharJanela(janela) {
    const instancia = bootstrap.Modal.getOrCreateInstance(janela);
    const aoMostrar = () => instancia.hide();

    janela.addEventListener('shown.bs.modal', aoMostrar, { once: true });
    janela.addEventListener('hidden.bs.modal', () => janela.removeEventListener('shown.bs.modal', aoMostrar), { once: true });

    instancia.hide();
}

// Fecha o login e abre o pop-up de erro.
function mostrarErroLogin(chaveMensagem) {
    const janelaLogin = document.getElementById('modalLogin');
    const janelaErro = document.getElementById('modalLoginErro');

    document.getElementById('mensagemLoginErro').textContent = t(chaveMensagem);
    reabrirLoginAposErro = true;

    janelaLogin.addEventListener('hidden.bs.modal', () => {
        bootstrap.Modal.getOrCreateInstance(janelaErro).show();
    }, { once: true });

    fecharJanela(janelaLogin);
}

// Botão "sair": desfaz o login e volta o botão "login" ao menu.
document.addEventListener('click', evento => {
    if (!evento.target.closest('#botaoSair')) {
        return;
    }

    auth.sair();
    atualizarAreaLogin();
});

// Envio do formulário (botão "entrar" ou tecla Enter).
document.addEventListener('submit', evento => {
    if (evento.target.id !== 'formLogin') {
        return;
    }

    evento.preventDefault();

    const login = document.getElementById('loginUsuario').value.trim();
    const senha = document.getElementById('loginSenha').value;

    if (!login || !senha) {
        mostrarErroLogin('login_campos');
        return;
    }

    if (auth.entrar(login, senha)) {
        fecharJanela(document.getElementById('modalLogin'));
        atualizarAreaLogin();
    } else {
        mostrarErroLogin('login_erro');
    }
});


// ---------- Adicionar (exposição, artista ou obra) ----------

// Campos de cada formulário, conforme dados.js. tipo: texto | area-texto | lista (um item por linha)
// | cor | status | artistas (várias caixas) | artista / exposicao (lista de escolha).
const CAMPOS_ARTISTA = [
    { nome: 'nome', rotulo: 'campo_nome', tipo: 'texto', obrigatorio: true },
    { nome: 'area', rotulo: 'campo_area', tipo: 'texto', obrigatorio: true },
    { nome: 'cor', rotulo: 'campo_cor', tipo: 'cor', padrao: '#c8553d', meia: true },
    { nome: 'bio', rotulo: 'campo_bio', tipo: 'area-texto', linhas: 4 },
    { nome: 'cv', rotulo: 'campo_cv', tipo: 'lista', linhas: 4 }
];

const CAMPOS_EXPOSICAO = [
    { nome: 'nome', rotulo: 'campo_nome', tipo: 'texto', obrigatorio: true },
    { nome: 'area', rotulo: 'campo_area', tipo: 'texto', obrigatorio: true },
    { nome: 'artistas', rotulo: 'campo_artistas', tipo: 'artistas' },
    { nome: 'curadoria', rotulo: 'campo_curadoria', tipo: 'texto' },
    { nome: 'local', rotulo: 'campo_local', tipo: 'texto' },
    { nome: 'periodo', rotulo: 'campo_periodo', tipo: 'texto', obrigatorio: true },
    { nome: 'descricao', rotulo: 'campo_descricao', tipo: 'area-texto', linhas: 2 },
    { nome: 'texto', rotulo: 'campo_texto', tipo: 'lista', linhas: 5 },
    { nome: 'visita', rotulo: 'campo_visita', tipo: 'area-texto', linhas: 2 },
    { nome: 'creditos', rotulo: 'campo_creditos', tipo: 'texto' },
    { nome: 'status', rotulo: 'situacao', tipo: 'status', meia: true },
    { nome: 'cor', rotulo: 'campo_cor', tipo: 'cor', padrao: '#e3262e', meia: true },
    { nome: 'imagens', rotulo: 'campo_imagens', tipo: 'lista', linhas: 3 },
    { nome: 'alt', rotulo: 'campo_alt', tipo: 'texto' }
];

const CAMPOS_OBRA = [
    { nome: 'nome', rotulo: 'campo_titulo', tipo: 'texto', obrigatorio: true },
    { nome: 'artista', rotulo: 'campo_artista', tipo: 'artista', obrigatorio: true },
    { nome: 'area', rotulo: 'campo_area', tipo: 'texto', obrigatorio: true },
    { nome: 'ano', rotulo: 'campo_ano', tipo: 'texto', meia: true },
    { nome: 'dimensoes', rotulo: 'campo_dimensoes', tipo: 'texto', meia: true },
    { nome: 'tecnica', rotulo: 'campo_tecnica', tipo: 'texto' },
    { nome: 'exposicao', rotulo: 'campo_exposicao', tipo: 'exposicao' },
    { nome: 'descricao', rotulo: 'campo_descricao', tipo: 'area-texto', linhas: 3 },
    { nome: 'cor', rotulo: 'campo_cor', tipo: 'cor', padrao: '#c8553d', meia: true },
    { nome: 'imagem', rotulo: 'campo_imagem', tipo: 'texto' },
    { nome: 'alt', rotulo: 'campo_alt', tipo: 'texto' }
];

// Só as telas de exposições, artistas e obras têm o botão "adicionar".
const formularios = {
    exposicoes: { tipo: 'exposicao', lista: 'exposicoes', titulo: 'adicionar_exposicao', campos: CAMPOS_EXPOSICAO },
    artistas: { tipo: 'artista', lista: 'artistas', titulo: 'adicionar_artista', campos: CAMPOS_ARTISTA },
    obras: { tipo: 'obra', lista: 'obras', titulo: 'adicionar_obra', campos: CAMPOS_OBRA }
};

const formulario = formularios[pagina];


function htmlCampoAdicionar(c) {
    const id = 'add-' + c.nome;
    const rotulo = `${te(c.rotulo)}${c.obrigatorio ? ' *' : ''}`;
    const aviso = `<div class="invalid-feedback">${te('campo_obrigatorio')}</div>`;
    const obrig = c.obrigatorio ? ' aria-required="true"' : '';
    let controle;

    if (c.tipo === 'texto') {
        controle = `<input type="text" class="form-control rounded-0" id="${id}" name="${c.nome}"${obrig}>${aviso}`;
    } else if (c.tipo === 'area-texto' || c.tipo === 'lista') {
        controle = `<textarea class="form-control rounded-0" id="${id}" name="${c.nome}" rows="${c.linhas || 3}"></textarea>`;
    } else if (c.tipo === 'cor') {
        controle = `<input type="color" class="form-control form-control-color rounded-0" id="${id}" name="${c.nome}" value="${c.padrao}">`;
    } else if (c.tipo === 'status') {
        controle = `<select class="form-select rounded-0" id="${id}" name="${c.nome}">
            <option value="true">${te('status_em_cartaz')}</option>
            <option value="false">${te('status_encerrada')}</option>
        </select>`;
    } else if (c.tipo === 'artista') {
        controle = `<select class="form-select rounded-0" id="${id}" name="${c.nome}"${obrig}>
            <option value="">${te('escolha')}</option>
            ${artistas.map(a => `<option value="${escaparHTML(a.id)}">${escaparHTML(a.nome)}</option>`).join('')}
        </select>${aviso}`;
    } else if (c.tipo === 'exposicao') {
        controle = `<select class="form-select rounded-0" id="${id}" name="${c.nome}">
            <option value="">${te('nenhuma')}</option>
            ${exposicoes.map(e => `<option value="${escaparHTML(e.id)}">${escaparHTML(e.nome)}</option>`).join('')}
        </select>`;
    } else if (c.tipo === 'artistas') {
        const caixas = artistas.map((a, i) => `
            <div class="form-check">
                <input type="checkbox" class="form-check-input" name="artistas" value="${escaparHTML(a.id)}" id="${id}-${i}">
                <label class="form-check-label" for="${id}-${i}">${escaparHTML(a.nome)}</label>
            </div>`).join('');

        return `
            <div class="col-12">
                <span class="form-label fw-semibold d-block" id="rot-${id}">${rotulo}</span>
                <div class="lista-areas" role="group" aria-labelledby="rot-${id}">${caixas || `<span class="texto-pequeno">${te('nada_cadastrado')}</span>`}</div>
            </div>`;
    }

    return `
        <div class="col-12 ${c.meia ? 'col-md-6' : ''}">
            <label class="form-label fw-semibold" for="${id}">${rotulo}</label>
            ${controle}
        </div>`;
}


// Cria uma vez só a janela do formulário (com o "x" no canto, "Limpar" e "Salvar").
function montarJanelaAdicionar() {
    if (!formulario || document.getElementById('janelaAdicionar')) {
        return;
    }

    const area = document.createElement('div');
    area.id = 'janelaAdicionar';

    area.innerHTML = `
        <div class="modal fade" id="modalAdicionar" tabindex="-1" aria-labelledby="tituloAdicionar" aria-hidden="true">
            <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable modal-lg">
                <div class="modal-content rounded-0">
                    <div class="modal-header">
                        <h2 id="tituloAdicionar" class="titulo-secao">${te(formulario.titulo)}</h2>
                        <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="${te('login_fechar')}"></button>
                    </div>
                    <div class="modal-body px-4">
                        <p class="texto-pequeno">${te('adicionar_dica')} ${te('adicionar_obrigatorio')}</p>
                        <form id="formAdicionar" novalidate>
                            <div class="row g-3">${formulario.campos.map(htmlCampoAdicionar).join('')}</div>
                        </form>
                        <div id="erroAdicionar" class="alert alert-danger rounded-0 mt-3 d-none" role="alert">${te('adicionar_erro_salvar')}</div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="botao-contorno" id="botaoLimparAdicionar">${te('limpar_formulario')}</button>
                        <button type="submit" class="botao-escuro" form="formAdicionar">${te('salvar')}</button>
                    </div>
                </div>
            </div>
        </div>
    `;

    document.body.appendChild(area);

    const janela = document.getElementById('modalAdicionar');

    document.getElementById('botaoLimparAdicionar').addEventListener('click', limparFormularioAdicionar);

    // Ao fechar (no "x", fora da janela ou com Esc), o formulário volta em branco.
    janela.addEventListener('hidden.bs.modal', limparFormularioAdicionar);

    janela.addEventListener('shown.bs.modal', () => {
        janela.querySelector('input[type="text"], textarea').focus();
    });
}


// Deixa o formulário em branco.
function limparFormularioAdicionar() {
    const form = document.getElementById('formAdicionar');

    form.reset();
    form.querySelectorAll('.is-invalid').forEach(campo => campo.classList.remove('is-invalid'));
    document.getElementById('erroAdicionar').classList.add('d-none');
}


// Próximo id livre: exposicao-4, artista-4, obra-5...
function gerarIdNovo(tipo, lista) {
    const maior = lista.reduce((m, item) => {
        const numero = Number((String(item.id).match(/(\d+)$/) || [])[1]) || 0;
        return Math.max(m, numero);
    }, 0);

    let n = maior + 1;

    while (lista.some(item => item.id === `${tipo}-${n}`)) {
        n++;
    }

    return `${tipo}-${n}`;
}


function lerCampoAdicionar(c, form) {
    if (c.tipo === 'artistas') {
        return Array.from(form.querySelectorAll('input[name="artistas"]:checked')).map(caixa => caixa.value);
    }

    const valor = document.getElementById('add-' + c.nome).value;

    if (c.tipo === 'lista') {
        return valor.split('\n').map(linha => linha.trim()).filter(Boolean);
    }

    if (c.tipo === 'status') {
        return valor === 'true';
    }

    return valor.trim();
}


// Confere os campos obrigatórios e guarda o novo registro.
function salvarNovoRegistro() {
    const form = document.getElementById('formAdicionar');
    const dados = {};
    let primeiroInvalido = null;

    document.getElementById('erroAdicionar').classList.add('d-none');

    formulario.campos.forEach(c => {
        dados[c.nome] = lerCampoAdicionar(c, form);

        const campo = document.getElementById('add-' + c.nome);

        if (campo && campo.classList.contains('is-invalid')) {
            campo.classList.remove('is-invalid');
        }

        if (c.obrigatorio && !dados[c.nome]) {
            campo.classList.add('is-invalid');
            primeiroInvalido = primeiroInvalido || campo;
        }
    });

    if (primeiroInvalido) {
        primeiroInvalido.focus();
        return;
    }

    const item = { id: gerarIdNovo(formulario.tipo, dadosSite[formulario.lista]), ...dados };

    // Os dados são em português; sem descrição da imagem, uso uma padrão.
    if (!item.alt && formulario.tipo === 'exposicao') {
        item.alt = 'Imagem da exposição ' + item.nome;
    }

    if (!item.alt && formulario.tipo === 'obra') {
        item.alt = 'Obra ' + item.nome;
    }

    if (!registros.salvar(formulario.lista, item)) {
        document.getElementById('erroAdicionar').classList.remove('d-none');
        return;
    }

    // Fecha a janela e recarrega a página para o novo item aparecer (e ser traduzido, em EN).
    const janela = document.getElementById('modalAdicionar');

    janela.addEventListener('hidden.bs.modal', () => window.location.reload(), { once: true });
    fecharJanela(janela);
}

document.addEventListener('submit', evento => {
    if (evento.target.id === 'formAdicionar') {
        evento.preventDefault();
        salvarNovoRegistro();
    }
});


// Botão vermelho "adicionar" no canto inferior direito do painel de filtros; só aparece com login.
function atualizarBotaoAdicionar() {
    const painel = document.querySelector('.painel-filtros');

    if (!formulario || !painel || !document.getElementById('modalAdicionar')) {
        return;
    }

    let barra = painel.querySelector('.acoes-filtros');

    if (!barra) {
        barra = document.createElement('div');
        barra.className = 'acoes-filtros';

        // O botão "limpar filtros" (quando existe) passa para a mesma linha.
        const limpar = document.getElementById('limparFiltros');

        if (limpar) {
            barra.appendChild(limpar);
        }

        painel.appendChild(barra);
    }

    const botao = barra.querySelector('.botao-adicionar');

    if (auth.usuarioLogado()) {
        if (!botao) {
            barra.insertAdjacentHTML('beforeend', `<button type="button" class="botao-adicionar" data-bs-toggle="modal" data-bs-target="#modalAdicionar">${te('adicionar')}</button>`);
        }
    } else if (botao) {
        botao.remove();
    }

    if (!barra.children.length) {
        barra.remove();
    }
}


// Monta o cabeçalho (menu do Bootstrap) e as janelas de login. Só depende dos textos fixos,
// por isso pode aparecer antes de os dados serem traduzidos.
function montarCabecalho() {
    const links = [
        ['exposicoes.html', 'menu_exposicoes', ['exposicoes', 'exposicao']],
        ['artistas.html', 'menu_artistas', ['artistas', 'artista']],
        ['obras.html', 'menu_obras', ['obras']],
        ['sobre.html', 'menu_sobre', ['sobre']]
    ];

    document.getElementById('cabecalho').innerHTML = `
        <a class="pular-conteudo" href="#tela">${te('pular')}</a>
        <header class="cabecalho">
            <nav class="navbar navbar-expand-lg container py-3" aria-label="${te('aria_principal')}">
                <a class="logo navbar-brand" href="index.html" aria-label="${te('aria_home')}">m<b>a</b>m</a>
                <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#menuPrincipal" aria-controls="menuPrincipal" aria-expanded="false" aria-label="${te('abrir_menu')}">
                    <span class="navbar-toggler-icon"></span>
                </button>
                <div class="collapse navbar-collapse justify-content-end" id="menuPrincipal">
                    <ul class="navbar-nav align-items-lg-center gap-lg-2">
                        ${links.map(l => `
                            <li class="nav-item"><a class="nav-link ${l[2].includes(pagina) ? 'ativo' : ''}" href="${l[0]}">${te(l[1])}</a></li>
                        `).join('')}
                        <li class="nav-item ms-lg-2 seletor-idioma" role="group" aria-label="${te('aria_idioma')}">
                            ${i18n.idiomas.map((codigo, i) => `${i > 0 ? '<span aria-hidden="true">|</span>' : ''}<button type="button" class="botao-idioma ${idioma === codigo ? 'ativo' : ''}" data-idioma="${codigo}" lang="${codigo}" aria-pressed="${idioma === codigo}">${codigo.toUpperCase()}</button>`).join('')}
                        </li>
                        <li class="nav-item ms-lg-3" id="areaLogin">${htmlAreaLogin()}</li>
                    </ul>
                </div>
            </nav>
        </header>
    `;

    montarJanelasLogin();
}


// Monta o rodapé e a janela das obras, que se repetem em todas as páginas.
function montarRodape() {
    const iconeInstagram = `
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" aria-hidden="true" viewBox="0 0 16 16">
            <path d="M8 0C5.829 0 5.556.01 4.703.048 3.85.088 3.269.222 2.76.42a3.9 3.9 0 0 0-1.417.923A3.9 3.9 0 0 0 .42 2.76C.222 3.268.087 3.85.048 4.7.01 5.555 0 5.827 0 8.001c0 2.172.01 2.444.048 3.297.04.852.174 1.433.372 1.942.205.526.478.972.923 1.417.444.445.89.719 1.416.923.51.198 1.09.333 1.942.372C5.555 15.99 5.827 16 8 16s2.444-.01 3.298-.048c.851-.04 1.434-.174 1.943-.372a3.9 3.9 0 0 0 1.416-.923c.445-.445.718-.891.923-1.417.197-.509.332-1.09.372-1.942C15.99 10.445 16 10.173 16 8s-.01-2.445-.048-3.299c-.04-.851-.175-1.433-.372-1.941a3.9 3.9 0 0 0-.923-1.417A3.9 3.9 0 0 0 13.24.42c-.51-.198-1.092-.333-1.943-.372C10.443.01 10.172 0 7.998 0zm-.717 1.442h.718c2.136 0 2.389.007 3.232.046.78.035 1.204.166 1.486.275.373.145.64.319.92.599s.453.546.598.92c.11.281.24.705.275 1.485.039.843.047 1.096.047 3.231s-.008 2.389-.047 3.232c-.035.78-.166 1.203-.275 1.485a2.5 2.5 0 0 1-.599.919c-.28.28-.546.453-.92.598-.28.11-.704.24-1.485.276-.843.038-1.096.047-3.232.047s-2.39-.009-3.233-.047c-.78-.036-1.203-.166-1.485-.276a2.5 2.5 0 0 1-.92-.598 2.5 2.5 0 0 1-.6-.92c-.109-.281-.24-.705-.275-1.485-.038-.843-.046-1.096-.046-3.233s.008-2.388.046-3.231c.036-.78.166-1.204.276-1.486.145-.373.319-.64.599-.92s.546-.453.92-.598c.282-.11.705-.24 1.485-.276.738-.034 1.024-.044 2.515-.045zm4.988 1.328a.96.96 0 1 0 0 1.92.96.96 0 0 0 0-1.92m-4.27 1.122a4.109 4.109 0 1 0 0 8.217 4.109 4.109 0 0 0 0-8.217m0 1.441a2.667 2.667 0 1 1 0 5.334 2.667 2.667 0 0 1 0-5.334"/>
        </svg>
    `;

    document.getElementById('rodape').innerHTML = `
        <footer class="rodape">
            <div class="container row g-4 mx-auto">
                <div class="col-md-4"><span class="logo">m<b>a</b>m</span><p class="mt-3">${escaparHTML(museu.nome)}</p></div>
                <div class="col-md-5"><p>${escaparHTML(museu.endereco)}</p><p>${escaparHTML(museu.horario)}</p></div>
                <div class="col-md-3 d-flex flex-column align-items-start gap-2">
                    <a class="d-inline-flex align-items-center gap-2" href="${escaparHTML(museu.instagram)}" target="_blank" rel="noopener">
                        ${iconeInstagram}
                        <span>${te('instagram')}</span>
                    </a>
                    <a href="${escaparHTML(museu.ingressos)}" target="_blank" rel="noopener">${te('site_oficial')}</a>
                </div>
            </div>
        </footer>

        <div class="modal fade" id="modalObra" tabindex="-1" aria-labelledby="tituloModal" aria-hidden="true">
            <div class="modal-dialog modal-dialog-centered modal-lg">
                <div class="modal-content rounded-0">
                    <div class="modal-body p-4">
                        <button type="button" class="btn-close float-end" data-bs-dismiss="modal" aria-label="${te('fechar_detalhes')}"></button>
                        <div id="conteudoModal"></div>
                    </div>
                </div>
            </div>
        </div>
    `;
}


// Cartões que se repetem em várias páginas.
function montarCartaoEvento(tipo, e) {
    const ativa = obterBooleano(e.status);

    return `
        <article class="cartao">
            <a href="${tipos[tipo].detalhe}?id=${escaparHTML(e.id)}">
                <hr class="linha">
                ${montarImagem(e.imagens[0], e.cor, e.alt || e.nome)}
                <span class="selo-status ${ativa ? 'status-ativo' : 'status-inativo'}">${te(ativa ? 'status_em_cartaz' : 'status_encerrada')}</span>
                <h3>${escaparHTML(e.nome)}</h3>
                <p class="texto-pequeno">${escaparHTML(obterNomesArtistas(e.artistas))}<br>${escaparHTML(e.periodo)}</p>
            </a>
        </article>
    `;
}

const montarCartaoExposicao = e => montarCartaoEvento('exposicao', e);


function montarCartaoArtista(a) {
    const obra = obras.find(o => o.artista === a.id);

    return `
        <article class="cartao">
            <a href="artista.html?id=${escaparHTML(a.id)}">
                <hr class="linha">
                ${montarImagem(obra ? obra.imagem : '', a.cor, t('obra_de', { nome: a.nome }))}
                <h3>${escaparHTML(a.nome)}</h3>
                <p class="texto-pequeno">${escaparHTML(a.area)}</p>
            </a>
        </article>
    `;
}

function montarCartaoObra(o) {
    return `
        <article class="cartao">
            <button type="button" class="abrir-obra" data-obra="${escaparHTML(o.id)}">
                <hr class="linha">
                ${montarImagem(o.imagem, o.cor, o.alt || o.nome)}
                <h3>${escaparHTML(o.nome)}</h3>
                <p class="texto-pequeno">${escaparHTML(obterNomeArtista(o.artista))}, ${escaparHTML(o.ano)}</p>
            </button>
        </article>
    `;
}


// Coloca cada cartão em uma coluna da grade do Bootstrap.
function montarGrade(lista, montarCartao) {
    return `<div class="row g-4">${lista.map(item => `<div class="col-12 col-sm-6 col-lg-4">${montarCartao(item)}</div>`).join('')}</div>`;
}

function montarTopoSecao(titulo, link, textoLink) {
    return `
        <hr class="linha">
        <div class="d-flex flex-wrap justify-content-between align-items-baseline gap-2">
            <h2 class="titulo-secao">${titulo}</h2>
            ${link ? `<a href="${link}">${textoLink}</a>` : ''}
        </div>
    `;
}


// Abre a janela (modal do Bootstrap) com as informações completas da obra.
function abrirModal(obra) {
    const exposicao = exposicoes.find(e => e.id === obra.exposicao);

    document.getElementById('conteudoModal').innerHTML = `
        ${montarImagem(obra.imagem, obra.cor, obra.alt || obra.nome)}
        <h2 id="tituloModal" class="h4 mt-3">${escaparHTML(obra.nome)}</h2>
        <p class="mb-1">${escaparHTML(obterNomeArtista(obra.artista))}, ${escaparHTML(obra.ano)}</p>
        <p class="texto-pequeno">${escaparHTML(obra.tecnica)} | ${escaparHTML(obra.dimensoes)}</p>
        <p>${escaparHTML(obra.descricao)}</p>
        ${exposicao ? `<a class="botao-contorno" href="exposicao.html?id=${escaparHTML(exposicao.id)}">${te('ver_exposicao')}</a>` : ''}
    `;

    bootstrap.Modal.getOrCreateInstance(document.getElementById('modalObra')).show();
}

// Um único evento na página inteira descobre qual obra foi clicada.
document.addEventListener('click', evento => {
    const botao = evento.target.closest('.abrir-obra');

    if (!botao) {
        return;
    }

    const obra = obras.find(o => o.id === botao.dataset.obra);

    if (obra) {
        abrirModal(obra);
    }
});


// Cria a lista de áreas (sem repetir) a partir dos itens da página.
function carregarAreas(lista) {
    const areas = new Set();

    lista.forEach(item => {
        obterAreas(item).forEach(area => areas.add(area));
    });

    const areasOrdenadas = [...areas].sort((a, b) => a.localeCompare(b, idioma));

    filtroArea.innerHTML = areasOrdenadas
        .map((area, indice) => `
            <div class="form-check">
                <input type="checkbox" class="form-check-input filtro-area-checkbox" value="${escaparHTML(area)}" id="area-${indice}">
                <label class="form-check-label" for="area-${indice}">${escaparHTML(area)}</label>
            </div>
        `)
        .join('');
}


// Junta as condições dos filtros. Serve para exposições, feiras e obras.
function filtrarLista(lista) {
    const termoBusca = filtroInput.value.trim().toLocaleLowerCase(idioma);

    const areasSelecionadas = Array.from(
        filtroArea.querySelectorAll('.filtro-area-checkbox:checked')
    ).map(opcao => opcao.value);

    // Só exposições e feiras têm o filtro de status.
    const statusSelecionado = filtroStatus ? filtroStatus.value : '';

    return lista.filter(item => {
        const nomesArtistas = item.artistas ? obterNomesArtistas(item.artistas) : obterNomeArtista(item.artista);
        const textoBusca = (item.nome + ' ' + nomesArtistas).toLocaleLowerCase(idioma);

        const correspondeNome = textoBusca.includes(termoBusca);

        const correspondeArea =
            areasSelecionadas.length === 0 ||
            obterAreas(item).some(area => areasSelecionadas.includes(area));

        const correspondeStatus =
            statusSelecionado === '' ||
            obterBooleano(item.status) === (statusSelecionado === 'true');

        return correspondeNome && correspondeArea && correspondeStatus;
    });
}


// Liga os filtros de uma página de lista.
function iniciarLista(lista, montarCartao, chaveContador) {
    function aplicarFiltros() {
        const filtrados = filtrarLista(lista);

        contador.textContent = t(chaveContador, { n: filtrados.length, total: lista.length });

        tela.innerHTML = filtrados.length === 0
            ? `<p class="mensagem-vazia">${te('vazio')}</p>`
            : filtrados.map(item => `<div class="col-12 col-sm-6 col-lg-4">${montarCartao(item)}</div>`).join('');
    }

    carregarAreas(lista);

    filtroInput.addEventListener('input', aplicarFiltros);
    filtroArea.addEventListener('change', aplicarFiltros);

    if (filtroStatus) {
        filtroStatus.addEventListener('change', aplicarFiltros);
    }

    limparFiltros.addEventListener('click', () => {
        filtroInput.value = '';
        filtroArea.querySelectorAll('.filtro-area-checkbox').forEach(o => { o.checked = false; });

        if (filtroStatus) {
            filtroStatus.value = '';
        }

        aplicarFiltros();
    });

    aplicarFiltros();
}


// ---------- Página de detalhe (exposição, feira e artista) ----------

// Monta as imagens do carrossel. Para o artista, usa as imagens das obras dele.
function obterSlides(tipo, item) {
    let slides;

    if (tipo === 'artista') {
        slides = obras
            .filter(o => o.artista === item.id)
            .map(o => ({ src: o.imagem, cor: o.cor, alt: o.alt || o.nome, legenda: o.nome + ', ' + o.ano }));
    } else {
        slides = (item.imagens || [])
            .map(src => ({ src, cor: item.cor, alt: item.alt || item.nome, legenda: item.creditos || '' }));
    }

    // Se ainda não existem imagens, mostro blocos coloridos para o carrossel já funcionar.
    if (slides.length === 0) {
        slides = [0, 1, 2, 3].map(() => ({ src: '', cor: item.cor || '#999999', alt: item.alt || item.nome, legenda: '' }));
    }

    return slides.map((s, i) => ({ ...s, matiz: s.src ? 0 : i * 28 }));
}


// Texto pequeno que aparece ao lado do título (período e local).
function obterMeta(tipo, item) {
    if (tipo === 'artista') {
        return item.area;
    }

    return [item.local, item.periodo].filter(Boolean).join(' | ');
}


// Lado direito: texto "sobre" (exposição e feira) ou abas (artista).
function montarCabecalhoDireito(tipo) {
    if (tipo !== 'artista') {
        return `<span class="rotulo-sobre">${te('rotulo_sobre')}</span>`;
    }

   const abas = [['bio', 'aba_bio'], ['expo', 'aba_expo'], ['cv', 'aba_cv']];

    return `
        <ul class="nav abas-texto" role="tablist">
            ${abas.map((a, i) => `
                <li class="nav-item" role="presentation">
                    <button class="nav-link ${i === 0 ? 'active' : ''}" type="button" role="tab" data-bs-toggle="tab" data-bs-target="#aba-${a[0]}" aria-selected="${i === 0}">${te(a[1])}</button>
                </li>
            `).join('')}
        </ul>
    `;
}

function montarListaLinks(lista, tipo) {
    if (lista.length === 0) {
        return `<p class="texto-pequeno">${te('nada_cadastrado')}</p>`;
    }

    return `<ul class="lista-simples">${lista.map(i => `
        <li><a class="texto-link" href="${tipos[tipo].detalhe}?id=${escaparHTML(i.id)}">${escaparHTML(i.nome)}</a>
        <span class="texto-pequeno"> ${escaparHTML(i.periodo)}</span></li>`).join('')}</ul>`;
}

function montarCorpoDireito(tipo, item) {
    if (tipo === 'artista') {
        return `
            <div class="painel-texto tab-content" tabindex="0">
                <div class="tab-pane fade show active" id="aba-bio" role="tabpanel"><p>${escaparHTML(item.bio)}</p></div>
                <div class="tab-pane fade" id="aba-expo" role="tabpanel">${montarListaLinks(exposicoes.filter(e => e.artistas.includes(item.id)), 'exposicao')}</div>
                <div class="tab-pane fade" id="aba-cv" role="tabpanel"><ul class="lista-simples">${(item.cv || []).map(l => `<li>${escaparHTML(l)}</li>`).join('')}</ul></div>
            </div>
            <a class="link-saiba" href="obras.html">${te('ver_todas_obras')}</a>
        `;
    }

    return `
        <div class="painel-texto" tabindex="0" aria-label="${te('aria_texto', { nome: item.nome })}">
            <p>${te('artistas_dois_pontos')} ${montarLinksArtistas(item.artistas)}.</p>
            ${item.texto.map(p => `<p>${escaparHTML(p)}</p>`).join('')}
            ${item.visita ? `
                <div class="caixa-info">
                    <strong>${te('visitacao')}</strong><br>
                    ${escaparHTML(item.visita)}<br>${escaparHTML(museu.horario)}<br>
                    <a class="texto-link" href="${escaparHTML(museu.ingressos)}" target="_blank" rel="noopener">${te('ingressos_oficial')}</a>
                </div>` : ''}
        </div>
        <a class="link-saiba" href="artistas.html">${te('saiba_artistas')}</a>
    `;
}


// Uma única página para cada tipo: o conteúdo troca conforme o id, sem recarregar.
function mostrarDetalhe(tipo, id, guardarHistorico) {
    const config = tipos[tipo];
    const item = config.lista.find(x => x.id === id) || config.lista[0];

    if (guardarHistorico) {
        history.pushState({ id: item.id }, '', '?id=' + item.id);
    }

    document.title = item.nome + ' – MAM';

    const slides = obterSlides(tipo, item);
    const outros = config.lista.filter(x => x.id !== item.id);
    const obrasDaExposicao = tipo === 'exposicao' ? obras.filter(o => o.exposicao === item.id) : [];

    const montarCartaoOutro = tipo === 'artista' ? montarCartaoArtista : montarCartaoExposicao;

    tela.innerHTML = `
        <section class="container secao">
            <div class="row g-4 g-lg-5">

                <div class="col-lg-7">
                    <div class="cabecalho-detalhe">
                        <h1 class="titulo-detalhe">${escaparHTML(item.nome)}</h1>
                        <span class="texto-pequeno">${escaparHTML(obterMeta(tipo, item))}</span>
                    </div>

                    <div id="carrosselDetalhe" class="carousel carousel-dark slide area-carrossel" data-bs-interval="false" aria-label="${te('aria_imagens', { nome: item.nome })}">
                        <div class="carousel-inner">
                            ${slides.map((s, i) => `
                                <div class="carousel-item ${i === 0 ? 'active' : ''}">
                                    ${montarImagem(s.src, s.cor, s.alt, s.matiz)}
                                    ${s.legenda ? `<p class="legenda-slide texto-pequeno">${escaparHTML(s.legenda)}</p>` : ''}
                                </div>
                            `).join('')}
                        </div>
                        ${slides.length > 1 ? `
                            <button class="carousel-control-prev" type="button" data-bs-target="#carrosselDetalhe" data-bs-slide="prev">
                                <span class="seta seta-esquerda" aria-hidden="true"></span><span class="visually-hidden">${te('imagem_anterior')}</span>
                            </button>
                            <button class="carousel-control-next" type="button" data-bs-target="#carrosselDetalhe" data-bs-slide="next">
                                <span class="seta seta-direita" aria-hidden="true"></span><span class="visually-hidden">${te('proxima_imagem')}</span>
                            </button>` : ''}
                    </div>

                    ${slides.length > 1 ? `
                        <div class="miniaturas">
                            ${slides.map((s, i) => `
                                <button type="button" class="${i === 0 ? 'ativa' : ''}" data-bs-target="#carrosselDetalhe" data-bs-slide-to="${i}" aria-label="${te('ver_imagem', { n: i + 1 })}">
                                    ${montarImagem(s.src, s.cor, '', s.matiz)}
                                </button>
                            `).join('')}
                        </div>` : ''}
                </div>

                <div class="col-lg-5">
                    <div class="cabecalho-detalhe">${montarCabecalhoDireito(tipo)}</div>
                    ${montarCorpoDireito(tipo, item)}
                </div>

            </div>
        </section>

        ${obrasDaExposicao.length > 0 ? `
            <section class="container secao">
                ${montarTopoSecao(te('obras_destaque'))}
                ${montarGrade(obrasDaExposicao, montarCartaoObra)}
            </section>` : ''}

        <section class="container secao">
            ${montarTopoSecao(te(tipo === 'artista' ? 'outros_artistas' : 'outras_exposicoes'))}
            ${montarGrade(outros, montarCartaoOutro).replaceAll('<a href=', '<a data-troca="1" href=')}
        </section>
    `;

    // Marca a miniatura da imagem que está aparecendo no carrossel.
    const carrossel = tela.querySelector('#carrosselDetalhe');

    if (carrossel) {
        carrossel.addEventListener('slid.bs.carousel', evento => {
            tela.querySelectorAll('.miniaturas button').forEach((b, i) => {
                b.classList.toggle('ativa', i === evento.to);
            });
        });
    }

    // Ao clicar em outro item da mesma lista, troco o conteúdo sem recarregar a página.
    tela.querySelectorAll('[data-troca]').forEach(link => {
        link.addEventListener('click', evento => {
            evento.preventDefault();
            const novoId = new URL(link.href).searchParams.get('id');
            mostrarDetalhe(tipo, novoId, true);
            window.scrollTo(0, 0);
        });
    });
}

function iniciarDetalhe(tipo) {
    const pegarId = () => new URLSearchParams(window.location.search).get('id');

    mostrarDetalhe(tipo, pegarId(), false);
    window.addEventListener('popstate', () => mostrarDetalhe(tipo, pegarId(), false));
}


// ---------- Outras páginas ----------

function iniciarInicio() {
    const rotulosVideo = obterRotulosVideo();
    const emCartaz = exposicoes.filter(e => obterBooleano(e.status));
    const destaque = emCartaz[0] || exposicoes[0];

    tela.innerHTML = `
        <section class="destaque banner-video">
            <video id="videoBanner" muted loop playsinline preload="none" aria-label="${escaparHTML(rotulosVideo.descricao)}"></video>
            <div class="container legenda-destaque">
                <p class="texto-pequeno">${escaparHTML(destaque.periodo)}</p>
                <h1>${escaparHTML(destaque.nome)}</h1>
                <p>${escaparHTML(destaque.descricao)}</p>
                <a class="botao-escuro" href="exposicao.html?id=${escaparHTML(destaque.id)}">${te('ver_exposicao')}</a>
            </div>
        </section>

        <section class="container secao">
            ${montarTopoSecao(te('secao_em_cartaz'), 'exposicoes.html', te('todas_exposicoes'))}
            ${montarGrade(emCartaz, montarCartaoExposicao)}
        </section>


        <section class="container secao">
            ${montarTopoSecao(te('secao_obras'), 'obras.html', te('ver_galeria'))}
            ${montarGrade(obras.slice(0, 3), montarCartaoObra)}
        </section>


        <section class="container secao">
            ${montarTopoSecao(te('secao_sobre'), 'sobre.html', te('saiba_mais'))}
            <p class="texto-grande">${escaparHTML(museu.sobre[0])}</p>
        </section>
    `;

    iniciarVideoBanner();
}


// Texto do banner em vídeo (fica aqui para não gastar a API de tradução).
function obterRotulosVideo() {
    if (idioma === 'en') {
        return { descricao: 'MAM institutional video showing visitors at the exhibitions' };
    }

    return { descricao: 'Vídeo institucional do MAM com visitantes nas exposições' };
}


// Banner em vídeo: carrega SÓ a versão certa (celular ou computador) e só depois que a página carregou.
function iniciarVideoBanner() {
    const video = document.getElementById('videoBanner');

    if (!video) {
        return;
    }

    // Celular = tela de até 767px (a mesma medida que o CSS usa para trocar o formato do vídeo).
    const telaCelular = window.matchMedia('(max-width: 767px)');
    const reducaoMovimento = window.matchMedia('(prefers-reduced-motion: reduce)');
    let versaoCarregada = '';

    // Conexão lenta, "economia de dados" ou movimento reduzido: não baixo o vídeo, fica só a imagem de capa.
    const conexao = navigator.connection;
    const conexaoFraca = Boolean(conexao && (conexao.saveData || /(^|-)2g$/.test(conexao.effectiveType)));
    const deveTocar = !conexaoFraca && !reducaoMovimento.matches;

    function escolherVersao() {
        return telaCelular.matches ? 'video/mam-banner-mobile-v03-comprimido' : 'video/mam-banner-web';
    }

    // A capa aparece na hora, antes mesmo do vídeo começar a baixar.
    function mostrarCapa() {
        video.poster = escolherVersao() + '.jpg';
    }

    // Só baixa o arquivo da versão atual (e só uma vez por versão).
    function tocar() {
        const versao = escolherVersao();

        if (versao !== versaoCarregada) {
            versaoCarregada = versao;
            video.src = versao + '.mp4';
            video.load();
        }

        video.play().catch(() => {});
    }

    mostrarCapa();

    // Se a pessoa girar o celular ou redimensionar a janela, troco para a versão adequada.
    telaCelular.addEventListener('change', () => {
        mostrarCapa();

        if (deveTocar) {
            tocar();
        }
    });

    // Espero a página terminar de carregar para o vídeo não atrasar o site.
    if (deveTocar) {
        if (document.readyState === 'complete') {
            tocar();
        } else {
            window.addEventListener('load', tocar);
        }
    }
}


function iniciarArtistas() {
    function aplicarFiltros() {
        const termo = filtroInput.value.trim().toLocaleLowerCase(idioma);
        const filtrados = artistas.filter(a => a.nome.toLocaleLowerCase(idioma).includes(termo));

        contador.textContent = t('contador_artistas', { n: filtrados.length, total: artistas.length });

        tela.innerHTML = filtrados.length === 0
            ? `<p class="mensagem-vazia">${te('nenhum_artista')}</p>`
            : filtrados.map(a => `<div class="col-12 col-sm-6 col-lg-4">${montarCartaoArtista(a)}</div>`).join('');
    }

    filtroInput.addEventListener('input', aplicarFiltros);
    aplicarFiltros();
}


function iniciarSobre() {
    tela.innerHTML = `
        <section class="container secao">
            <div class="row g-5">
                <div class="col-lg-7">
                    ${montarTopoSecao(te('secao_sobre'))}
                    ${museu.sobre.map(p => `<p class="texto-grande">${escaparHTML(p)}</p>`).join('')}
                </div>
                <div class="col-lg-5">
                    ${montarTopoSecao(te('visite'))}
                    <p>${escaparHTML(museu.endereco)}</p>
                    <p>${escaparHTML(museu.horario)}</p>
                    <a class="botao-escuro" href="${escaparHTML(museu.ingressos)}" target="_blank" rel="noopener">${te('ingressos_informacoes')}</a>
                </div>
            </div>
        </section>
    `;
}


// Guardo os dados (já no idioma escolhido) e monto a página.
function iniciarSite(dados) {
    museu = dados.museu;
    artistas = dados.artistas;
    exposicoes = dados.exposicoes;
    obras = dados.obras;

    // Cada tipo de página de detalhe (exposição, artista) usa a mesma estrutura, só mudam estes dados.
    tipos = {
        exposicao: { lista: exposicoes, detalhe: 'exposicao.html' },
        artista: { lista: artistas, detalhe: 'artista.html' }
    };

    aplicarTextosFixos();
    montarCabecalho();
    montarRodape();

    if (pagina === 'index') iniciarInicio();
    if (pagina === 'exposicoes') iniciarLista(exposicoes, montarCartaoExposicao, 'contador_exposicoes');
    if (pagina === 'exposicao') iniciarDetalhe('exposicao');
    if (pagina === 'obras') iniciarLista(obras, montarCartaoObra, 'contador_obras');
    if (pagina === 'artistas') iniciarArtistas();
    if (pagina === 'artista') iniciarDetalhe('artista');
    if (pagina === 'sobre') iniciarSobre();

    montarJanelaAdicionar();
    atualizarBotaoAdicionar();
}

// Inicializa o site somente depois de obter os dados
// no idioma escolhido pelo visitante.
async function inicializarAplicacao() {

    // Em inglês, a primeira visita pode levar alguns segundos para traduzir o conteúdo.
    // Enquanto isso o menu já aparece (com o seletor de idioma, para voltar ao português).
    if (idioma !== i18n.idiomaPadrao) {
        aplicarTextosFixos();
        montarCabecalho();

        tela.innerHTML = `<p class="mensagem-vazia" role="status">${te('traduzindo')}</p>`;
    }

    try {

        // Em português, utiliza diretamente os dados originais.
        // Em inglês, solicita as traduções necessárias ao serviço.
        const dados = await i18n.obterDados();

        // Só monta a interface depois de receber os dados.
        iniciarSite(dados);

    } catch (erro) {

        console.error(
            'Erro ao inicializar o site:',
            erro
        );

        tela.innerHTML = `
            <p class="mensagem-vazia">
                Não foi possível carregar o conteúdo do site.
                Tente atualizar a página.
            </p>
        `;
    }
}

// Inicia a aplicação.
inicializarAplicacao();
