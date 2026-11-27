/* =========================================================
   LOGIN - MAM
   - usuariosSite: relação de usuários e senhas cadastrados.
   - AuthService: confere usuário e senha e guarda quem entrou.

   Para cadastrar um usuário, acrescente um item na lista abaixo.

   ATENÇÃO: este arquivo roda no navegador, então qualquer pessoa
   consegue ler a lista. Serve para uma área simples do site; para
   proteger conteúdo sigiloso, a validação precisa ser feita em servidor.
========================================================= */

const usuariosSite = [

    // Exemplos para teste. Troque ou apague antes de publicar o site.
    { usuario: 'maria', senha: 'mam@2026', nome: 'Maria' },
    { usuario: 'joao', senha: 'museu123', nome: 'João' }

];


class AuthService {

    constructor(usuarios) {

        this.usuarios = usuarios;

        // sessionStorage: o login vale enquanto a aba estiver aberta.
        this.chaveSessao = 'mam-usuario-logado';

    }


    buscarUsuario(login) {

        const alvo = String(login || '').trim().toLowerCase();

        return this.usuarios.find(u => u.usuario.toLowerCase() === alvo) || null;

    }


    // Confere se usuário e senha existem na lista. Devolve o usuário ou null.
    validar(login, senha) {

        const usuario = this.buscarUsuario(login);

        return usuario && usuario.senha === senha
            ? usuario
            : null;

    }


    // Valida e, se estiver correto, guarda quem entrou. Devolve o usuário ou null.
    entrar(login, senha) {

        const usuario = this.validar(login, senha);

        if (!usuario) {
            return null;
        }

        try {
            sessionStorage.setItem(this.chaveSessao, usuario.usuario);
        } catch (erro) {
            // Sem sessionStorage, o login vale só nesta página.
            this.usuarioEmMemoria = usuario.usuario;
        }

        return usuario;

    }


    usuarioLogado() {

        let login = this.usuarioEmMemoria;

        try {
            login = sessionStorage.getItem(this.chaveSessao) || login;
        } catch (erro) {
            // usa o valor em memória
        }

        return this.buscarUsuario(login);

    }


    sair() {

        this.usuarioEmMemoria = null;

        try {
            sessionStorage.removeItem(this.chaveSessao);
        } catch (erro) {
            // nada a fazer
        }

    }

}
