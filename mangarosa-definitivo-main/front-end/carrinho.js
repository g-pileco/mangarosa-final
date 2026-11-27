
const listaCarrinho = document.getElementById('lista-carrinho');
const subtotalElemento = document.getElementById('subtotal');
const totalElemento = document.getElementById('total');
const btnFinalizar = document.getElementById('btn-finalizar');

function obterCarrinho() {
    try {
        return JSON.parse(localStorage.getItem('carrinho')) || [];
    } catch (erro) {
        console.error('Erro ao carregar carrinho:', erro);
        return [];
    }
}

function salvarCarrinho(carrinho) {
    localStorage.setItem('carrinho', JSON.stringify(carrinho));
}

function formatarPreco(valor) {
    return `R$ ${Number(valor).toFixed(2).replace('.', ',')}`;
}

function carregarCarrinho() {

    const carrinho = obterCarrinho();

    listaCarrinho.innerHTML = '';

    let subtotal = 0;

    if (carrinho.length === 0) {
        listaCarrinho.textContent = 'Seu carrinho está vazio.';
        subtotalElemento.textContent = formatarPreco(0);
        totalElemento.textContent = formatarPreco(0);
        return;
    }

    carrinho.forEach(livro => {

        const quantidade = Number(livro.quantidade) || 1;
        const preco = Number(livro.preco) || 0;

        subtotal += preco * quantidade;

        const card = document.createElement('article');
        card.classList.add('item-carrinho');

        const imagem = document.createElement('img');

        if (livro.imagem) {
            imagem.src = `http://localhost:3000${livro.imagem}`;
        }

        imagem.alt = livro.titulo;

        const informacoes = document.createElement('div');
        informacoes.classList.add('informacoes-carrinho');

        const titulo = document.createElement('h2');
        titulo.textContent = livro.titulo;

        const autor = document.createElement('p');
        autor.textContent = livro.autor;

        const precoElemento = document.createElement('p');
        precoElemento.textContent = formatarPreco(preco);

        const estoque = document.createElement('p');
        estoque.textContent = `Estoque: ${livro.estoque}`;

        const controles = document.createElement('div');
        controles.classList.add('controles-quantidade');

        const diminuir = document.createElement('button');
        diminuir.textContent = '-';

        const quantidadeTexto = document.createElement('span');
        quantidadeTexto.textContent = quantidade;

        const aumentar = document.createElement('button');
        aumentar.textContent = '+';

        diminuir.addEventListener('click', () => {

            if (quantidade <= 1) return;

            alterarQuantidade(livro.id_livro, -1);

        });

        aumentar.addEventListener('click', () => {

            if (quantidade >= Number(livro.estoque)) {
                alert('Limite de estoque atingido.');
                return;
            }

            alterarQuantidade(livro.id_livro, 1);

        });

        controles.appendChild(diminuir);
        controles.appendChild(quantidadeTexto);
        controles.appendChild(aumentar);

        const remover = document.createElement('button');
        remover.classList.add('btn-remover-carrinho');
        remover.textContent = 'REMOVER';

        remover.addEventListener('click', () => {
            removerLivro(livro.id_livro);
        });

        informacoes.appendChild(titulo);
        informacoes.appendChild(autor);
        informacoes.appendChild(precoElemento);
        informacoes.appendChild(estoque);
        informacoes.appendChild(controles);
        informacoes.appendChild(remover);

        card.appendChild(imagem);
        card.appendChild(informacoes);

        listaCarrinho.appendChild(card);

    });

    subtotalElemento.textContent = formatarPreco(subtotal);
    totalElemento.textContent = formatarPreco(subtotal);

}

function alterarQuantidade(id, alteracao) {

    const carrinho = obterCarrinho();

    const livro = carrinho.find(item =>
        Number(item.id_livro) === Number(id)
    );

    if (!livro) return;

    livro.quantidade += alteracao;

    salvarCarrinho(carrinho);
    carregarCarrinho();

}

function removerLivro(id) {

    const carrinho = obterCarrinho();

    const novoCarrinho = carrinho.filter(item =>
        Number(item.id_livro) !== Number(id)
    );

    salvarCarrinho(novoCarrinho);
    carregarCarrinho();

}

btnFinalizar.addEventListener('click', () => {

    const carrinho = obterCarrinho();

    if (carrinho.length === 0) {
        alert('Seu carrinho está vazio!');
        return;
    }

    alert('O carrinho está funcionando! A finalização da compra ainda será implementada.');

});

carregarCarrinho();
