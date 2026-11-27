/* =========================================================
   REGISTROS ADICIONADOS - MAM
   Guarda no navegador (localStorage) as exposições, artistas e obras
   criadas pelo botão "adicionar" e as junta aos dados de dados.js
   toda vez que uma página abre.

   IMPORTANTE: o site é estático (HTML, CSS e JavaScript no GitHub Pages),
   e o navegador não consegue alterar o arquivo dados.js do servidor.
   Por isso os registros ficam salvos só neste navegador e neste
   computador: não aparecem para outros visitantes nem em outros
   aparelhos, e somem se o histórico/dados do navegador for apagado.
   Para torná-los permanentes, é preciso copiá-los para o dados.js.
========================================================= */

class RegistrosService {

    constructor() {

        this.chave = 'mam-registros-adicionados';
        this.listas = ['exposicoes', 'artistas', 'obras'];

    }


    carregar() {

        try {

            const salvo = JSON.parse(localStorage.getItem(this.chave));

            return salvo && typeof salvo === 'object' ? salvo : {};

        } catch (erro) {

            return {};

        }

    }


    // Guarda um novo item. Devolve false se o navegador não permitir salvar.
    salvar(lista, item) {

        if (!this.listas.includes(lista)) {
            return false;
        }

        try {

            const registros = this.carregar();

            registros[lista] = [...(registros[lista] || []), item];

            localStorage.setItem(this.chave, JSON.stringify(registros));

            return true;

        } catch (erro) {

            console.warn('Não foi possível salvar o registro:', erro);

            return false;

        }

    }


    // Apaga todos os registros adicionados neste navegador.
    limpar() {

        try {
            localStorage.removeItem(this.chave);
        } catch (erro) {
            // nada a fazer
        }

    }


    // Garante que o item guardado tem o formato que o site espera.
    normalizar(item) {

        if (!item || typeof item.id !== 'string' || typeof item.nome !== 'string') {
            return null;
        }

        ['artistas', 'texto', 'imagens', 'cv'].forEach(campo => {

            if (campo in item && !Array.isArray(item[campo])) {
                item[campo] = [];
            }

        });

        return item;

    }


    // Acrescenta os registros guardados às listas de dados.js (sem repetir ids).
    mesclarEm(dados) {

        const registros = this.carregar();

        this.listas.forEach(lista => {

            if (!Array.isArray(dados[lista]) || !Array.isArray(registros[lista])) {
                return;
            }

            registros[lista].forEach(bruto => {

                const item = this.normalizar(bruto);

                if (item && !dados[lista].some(existente => existente.id === item.id)) {
                    dados[lista].push(item);
                }

            });

        });

        return dados;

    }

}
