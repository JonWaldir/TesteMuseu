// =====================================================
// DADOS DO SITE MAM - PORTUGUÊS (PT-BR)
//
// Este é o único arquivo de dados do site e o português
// é o idioma original e padrão.
//
// A versão em inglês NÃO é cadastrada aqui nem em outro
// lugar: o i18n-service.js traduz estes textos na hora
// em que o visitante escolhe EN (e guarda as traduções
// no navegador para as próximas visitas).
//
// Para adicionar um novo conteúdo, basta cadastrá-lo
// em português aqui, com um "id" exclusivo.
//
// Imagens: arquivos na pasta imagem.
// Sem imagem, o site utiliza blocos coloridos.
// =====================================================

const dadosSite = {

    // Textos fixos do site (menu, botões, filtros, títulos...)
    textos: {
        menu_exposicoes: "exposições", menu_artistas: "artistas", menu_obras: "obras",
        menu_sobre: "sobre e visita", login: "login",
        pular: "Pular para o conteúdo", abrir_menu: "Abrir menu", aria_principal: "Principal", aria_idioma: "Idioma",
        aria_home: "MAM – página inicial", fechar_detalhes: "Fechar detalhes",
        titulo_index: "Museu de Arte Moderna de São Paulo", titulo_exposicoes: "Exposições",
        titulo_obras: "Obras", titulo_artistas: "Artistas", titulo_sobre: "Sobre e visita",
        filtros_aria: "Filtros", buscar_nome_artista: "Buscar por nome ou artista", buscar_artista: "Buscar por artista",
        digite_buscar: "Digite para buscar", digite_nome: "Digite o nome", situacao: "Situação", todas: "Todas",
        em_cartaz_opcao: "Em cartaz", encerradas_opcao: "Encerradas (arquivo)", area: "Área", limpar: "Limpar filtros",
        contador_exposicoes: "{n} de {total} exposições encontradas",
        contador_obras: "{n} de {total} obras encontradas", contador_artistas: "{n} de {total} artistas encontrados",
        vazio: "Nada encontrado. Tente outro nome ou limpe os filtros.", nenhum_artista: "Nenhum artista encontrado.",
        status_em_cartaz: "Em cartaz", status_encerrada: "Encerrada",
        secao_em_cartaz: "em cartaz", todas_exposicoes: "todas as exposições",
        secao_obras: "obras", ver_galeria: "ver galeria",
        secao_sobre: "sobre o mam", saiba_mais: "saiba mais", ver_exposicao: "ver exposição",
        rotulo_sobre: "sobre", artistas_dois_pontos: "Artistas:", visitacao: "Visitação", ingressos_oficial: "ingressos no site oficial",
        saiba_artistas: "saiba mais sobre nossos artistas", ver_todas_obras: "ver todas as obras",
        aba_bio: "biografia", aba_expo: "exposições", aba_cv: "cv", nada_cadastrado: "Nada cadastrado ainda.",
        outras_exposicoes: "outras exposições", outros_artistas: "outros artistas",
        obras_destaque: "obras em destaque", aria_imagens: "Imagens de {nome}", aria_texto: "Texto sobre {nome}",
        imagem_anterior: "Imagem anterior", proxima_imagem: "Próxima imagem", ver_imagem: "Ver imagem {n}", obra_de: "Obra de {nome}",
        visite: "visite", ingressos_informacoes: "ingressos e informações", site_oficial: "site oficial", instagram: "instagram",
        traduzindo: "Traduzindo o conteúdo…",
        login_titulo: "Entrar", login_usuario: "Usuário", login_senha: "Senha", login_entrar: "Entrar",
        login_campos: "Preencha o usuário e a senha.", login_erro_titulo: "Não foi possível entrar",
        login_erro: "Usuário ou senha inválidos. Confira os dados e tente novamente.",
        login_tentar_novamente: "Tentar novamente", login_fechar: "Fechar", ola_usuario: "Olá, {nome}", sair: "sair",
        adicionar: "adicionar", adicionar_exposicao: "Adicionar exposição", adicionar_artista: "Adicionar artista", adicionar_obra: "Adicionar obra",
        adicionar_dica: "Escreva o conteúdo em português: a versão em inglês é traduzida automaticamente.",
        adicionar_obrigatorio: "Campos com * são obrigatórios.",
        adicionar_erro_salvar: "Não foi possível salvar neste navegador. Verifique se o armazenamento do navegador está liberado.",
        salvar: "Salvar", limpar_formulario: "Limpar", campo_obrigatorio: "Preencha este campo.", escolha: "Escolha…", nenhuma: "Nenhuma",
        campo_nome: "Nome", campo_titulo: "Título", campo_area: "Área (separe por vírgula)", campo_cor: "Cor de destaque",
        campo_bio: "Biografia", campo_cv: "CV (um item por linha)", campo_artistas: "Artistas", campo_artista: "Artista",
        campo_curadoria: "Curadoria", campo_local: "Local", campo_periodo: "Período", campo_descricao: "Descrição",
        campo_texto: "Texto (um parágrafo por linha)", campo_visita: "Informações de visitação", campo_creditos: "Créditos das imagens",
        campo_imagens: "Imagens (um caminho por linha, ex.: imagem/expo1.jpg)", campo_imagem: "Imagem (caminho, ex.: imagem/obra1.jpg)",
        campo_alt: "Descrição da imagem (acessibilidade)", campo_exposicao: "Exposição", campo_ano: "Ano",
        campo_tecnica: "Técnica", campo_dimensoes: "Dimensões"
    },

    museu: {
        nome: "Museu de Arte Moderna de São Paulo",
        endereco: "Av. Pedro Álvares Cabral, s/nº – Parque Ibirapuera, São Paulo",
        horario: "Terça a domingo, das 10h às 18h (confirmar)",
        ingressos: "https://mam.org.br",
        instagram: "https://www.instagram.com/mamsaopaulo/",
        sobre: [
            "O MAM aproxima as pessoas da arte moderna e contemporânea, criando experiências que vão além da contemplação das obras.",
            "Exposições, atividades educativas e projetos estimulam reflexões, diálogos e diferentes formas de interpretação artística.",
            "O museu é um ambiente de troca e aprendizado: recebe estudantes, professores, artistas, pesquisadores, turistas e famílias."
        ]
    },

    artistas: [
        {
            id: "artista-1", nome: "Artista Exemplo Um", area: "Pintura", cor: "#c8553d",
            bio: "Pequena biografia do artista, com a trajetória e os principais trabalhos. Troque pelo texto real.",
            cv: ["2024 – Exposição individual (exemplo)", "2021 – Exposição coletiva (exemplo)", "2018 – Prêmio (exemplo)"]
        },
        {
            id: "artista-2", nome: "Artista Exemplo Dois", area: "Escultura", cor: "#5b7c99",
            bio: "Pequena biografia do artista, com a trajetória e os principais trabalhos. Troque pelo texto real.",
            cv: ["2023 – Exposição individual (exemplo)", "2020 – Residência artística (exemplo)"]
        },
        {
            id: "artista-3", nome: "Artista Exemplo Três", area: "Fotografia", cor: "#7a8450",
            bio: "Pequena biografia do artista, com a trajetória e os principais trabalhos. Troque pelo texto real.",
            cv: ["2022 – Exposição individual (exemplo)", "2019 – Bienal (exemplo)"]
        }
    ],

    exposicoes: [
        {
            id: "exposicao-exemplo-1", nome: "Exposição Exemplo Um", area: "Pintura, Escultura",
            artistas: ["artista-1", "artista-2"], curadoria: "Nome da curadoria",
            local: "Parque Ibirapuera, São Paulo", periodo: "Em cartaz até 15.03.2027",
            descricao: "Resumo curto da exposição, em uma ou duas linhas.",
            texto: [
                "Texto de apresentação conceitual da exposição. Troque pelo texto da curadoria.",
                "Segundo parágrafo, com o contexto histórico e as obras em destaque.",
                "Para textos mais longos, basta adicionar novos parágrafos nesta lista."
            ],
            visita: "Informações de visitação: horários, classificação e acessibilidade.",
            creditos: "Créditos das imagens: fotógrafo ou arquivo.",
            status: true, cor: "#e3262e", imagens: [], alt: "Imagem da exposição Exposição Exemplo Um"
        },
        {
            id: "exposicao-exemplo-2", nome: "Exposição Exemplo Dois", area: "Fotografia",
            artistas: ["artista-3"], curadoria: "Nome da curadoria",
            local: "Parque Ibirapuera, São Paulo", periodo: "Em cartaz até 30.01.2027",
            descricao: "Resumo curto da exposição, em uma ou duas linhas.",
            texto: ["Texto de apresentação conceitual da exposição.", "Segundo parágrafo."],
            visita: "Informações de visitação.", creditos: "Créditos das imagens.",
            status: true, cor: "#2b4c7e", imagens: [], alt: "Imagem da exposição Exposição Exemplo Dois"
        },
        {
            id: "exposicao-exemplo-3", nome: "Exposição Exemplo Três", area: "Pintura, Fotografia",
            artistas: ["artista-1", "artista-3"], curadoria: "Nome da curadoria",
            local: "Parque Ibirapuera, São Paulo", periodo: "02.2025 – 06.2025",
            descricao: "Exposição encerrada, mantida no arquivo do museu.",
            texto: ["Texto de apresentação da exposição encerrada."],
            visita: "", creditos: "Créditos das imagens.",
            status: false, cor: "#d9a441", imagens: [], alt: "Imagem da exposição Exposição Exemplo Três"
        }
    ],

    obras: [
        { id: "obra-1", nome: "Título da obra 1", artista: "artista-1", exposicao: "exposicao-exemplo-1", area: "Pintura", ano: "2019", tecnica: "Óleo sobre tela", dimensoes: "120 × 90 cm", descricao: "Pequeno texto que contextualiza a obra.", cor: "#c8553d", imagem: "", alt: "Obra Título da obra 1" },
        { id: "obra-2", nome: "Título da obra 2", artista: "artista-2", exposicao: "exposicao-exemplo-1", area: "Escultura", ano: "2021", tecnica: "Aço e tinta", dimensoes: "200 × 80 × 80 cm", descricao: "Pequeno texto que contextualiza a obra.", cor: "#5b7c99", imagem: "", alt: "Obra Título da obra 2" },
        { id: "obra-3", nome: "Título da obra 3", artista: "artista-3", exposicao: "exposicao-exemplo-2", area: "Fotografia", ano: "2022", tecnica: "Fotografia", dimensoes: "60 × 90 cm", descricao: "Pequeno texto que contextualiza a obra.", cor: "#7a8450", imagem: "", alt: "Obra Título da obra 3" },
        { id: "obra-4", nome: "Título da obra 4", artista: "artista-1", exposicao: "exposicao-exemplo-3", area: "Pintura", ano: "2017", tecnica: "Desenho", dimensoes: "50 × 70 cm", descricao: "Pequeno texto que contextualiza a obra.", cor: "#d9a441", imagem: "", alt: "Obra Título da obra 4" }
    ]
};
