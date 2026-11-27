
const tituloLivro = document.getElementById('titulo-livro');
const autorLivro = document.getElementById('autor-livro');
const descricaoLivro = document.getElementById('descricao-livro');
const precoLivro = document.getElementById('preco-livro');
const imagemLivro = document.getElementById('imagem-livro');
const estoqueLivro = document.getElementById('estoque-livro');

const btnComprar = document.getElementById('btn-comprar');
const btnFavoritar = document.getElementById('btn-favoritar');

const parametros = new URLSearchParams(window.location.search);
const idLivro = parametros.get('id');

let livroAtual = null;


// =====================================
// FUNÇÕES DE ARMAZENAMENTO
// =====================================

function obterDados(chave) {
    try {
        return JSON.parse(localStorage.getItem(chave)) || [];
    } catch (erro) {
        console.error(`Erro ao ler ${chave}:`, erro);
        return [];
    }
}

function salvarDados(chave, dados) {
    localStorage.setItem(chave, JSON.stringify(dados));
}


// =====================================
// CARREGAR LIVRO
// =====================================

async function carregarLivro() {

    if (!idLivro || !Number.isInteger(Number(idLivro)) || Number(idLivro) <= 0) {
        tituloLivro.textContent = 'Livro não encontrado';
        return;
    }

    try {

        const resposta = await fetch(`${API}/livros`);

        if (!resposta.ok) {
            throw new Error(`Erro ${resposta.status} ao buscar livros.`);
        }

        const livros = await resposta.json();

        livroAtual = livros.find(item =>
            Number(item.id_livro) === Number(idLivro)
        );

        if (!livroAtual) {
            tituloLivro.textContent = 'Livro não encontrado';
            return;
        }

        tituloLivro.textContent = livroAtual.titulo;
        autorLivro.textContent = livroAtual.autor;
        descricaoLivro.textContent = livroAtual.descricao;

        precoLivro.textContent =
            `R$ ${Number(livroAtual.preco).toFixed(2).replace('.', ',')}`;

        estoqueLivro.textContent =
            Number(livroAtual.estoque) > 0
                ? `Disponíveis: ${livroAtual.estoque}`
                : 'Produto indisponível';

        if (livroAtual.imagem) {
            imagemLivro.src = `${API}${livroAtual.imagem}`;
            imagemLivro.alt = livroAtual.titulo;
        } else {
            imagemLivro.alt = 'Capa não cadastrada';
        }

        imagemLivro.onerror = () => {
            imagemLivro.alt = 'Imagem não encontrada';
        };

        atualizarBotaoFavorito();

    } catch (erro) {

        console.error('Erro ao carregar livro:', erro);
        tituloLivro.textContent = 'Erro ao carregar livro';

    }
}


// =====================================
// FAVORITOS
// =====================================

function atualizarBotaoFavorito() {

    if (!livroAtual || !btnFavoritar) return;

    const favoritos = obterDados('favoritos');

    const jaFavoritado = favoritos.some(item =>
        Number(item.id_livro) === Number(livroAtual.id_livro)
    );

    btnFavoritar.setAttribute('aria-pressed', String(jaFavoritado));
    btnFavoritar.title = jaFavoritado
        ? 'Remover dos favoritos'
        : 'Adicionar aos favoritos';
}


function alternarFavorito() {

    if (!livroAtual) return;

    let favoritos = obterDados('favoritos');

    const jaFavoritado = favoritos.some(item =>
        Number(item.id_livro) === Number(livroAtual.id_livro)
    );

    if (jaFavoritado) {

        favoritos = favoritos.filter(item =>
            Number(item.id_livro) !== Number(livroAtual.id_livro)
        );

        alert('Livro removido dos favoritos!');

    } else {

        favoritos.push({
            id_livro: livroAtual.id_livro,
            titulo: livroAtual.titulo,
            autor: livroAtual.autor,
            preco: Number(livroAtual.preco),
            imagem: livroAtual.imagem
        });

        alert('Livro adicionado aos favoritos!');

    }

    salvarDados('favoritos', favoritos);
    atualizarBotaoFavorito();
}


// =====================================
// CARRINHO
// =====================================

function adicionarCarrinho() {

    if (!livroAtual) return;

    if (Number(livroAtual.estoque) <= 0) {
        alert('Este livro está indisponível no momento.');
        return;
    }

    let carrinho = obterDados('carrinho');

    const itemExistente = carrinho.find(item =>
        Number(item.id_livro) === Number(livroAtual.id_livro)
    );

    if (itemExistente) {

        if (Number(itemExistente.quantidade) >= Number(livroAtual.estoque)) {
            alert('Você atingiu o limite de estoque deste livro.');
            return;
        }

        itemExistente.quantidade++;

    } else {

        carrinho.push({
            id_livro: livroAtual.id_livro,
            titulo: livroAtual.titulo,
            autor: livroAtual.autor,
            preco: Number(livroAtual.preco),
            imagem: livroAtual.imagem,
            estoque: Number(livroAtual.estoque),
            quantidade: 1
        });

    }

    salvarDados('carrinho', carrinho);

    alert('Livro adicionado ao carrinho!');
}


// =====================================
// EVENTOS DOS BOTÕES
// =====================================

if (btnFavoritar) {
    btnFavoritar.addEventListener('click', alternarFavorito);
}

if (btnComprar) {
    btnComprar.addEventListener('click', adicionarCarrinho);
}


// =====================================
// INICIALIZAÇÃO
// =====================================

carregarLivro();
