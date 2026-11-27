
const listaLivros = document.getElementById('lista-livros');

async function carregarLivros() {
    try {
        const resposta = await fetch(`${API}/livros`);

        if (!resposta.ok) {
            throw new Error(`Erro ${resposta.status} ao buscar livros.`);
        }

        const livros = await resposta.json();

        listaLivros.innerHTML = '';

        if (!Array.isArray(livros) || livros.length === 0) {
            listaLivros.textContent = 'Nenhum livro cadastrado.';
            return;
        }

        livros.forEach(livro => {
            const card = document.createElement('article');
            card.classList.add('produto-card');

            const imagem = document.createElement('img');
            imagem.classList.add('produto-capa');

            imagem.src = livro.imagem
                ? `${API}${livro.imagem}`
                : '';

            imagem.alt = livro.titulo || 'Capa do livro';

            const detalhes = document.createElement('div');
            detalhes.classList.add('produto-detalhes');

            const titulo = document.createElement('h2');
            titulo.textContent = livro.titulo;

            const estoque = document.createElement('p');
            estoque.textContent = `Estoque: ${livro.estoque}`;

            const preco = document.createElement('p');
            preco.textContent = `Preço: R$ ${Number(livro.preco).toFixed(2).replace('.', ',')}`;

            imagem.onerror = () => {
                imagem.alt = 'Imagem não encontrada';
            };

            detalhes.appendChild(titulo);
            detalhes.appendChild(estoque);
            detalhes.appendChild(preco);

            card.appendChild(imagem);
            card.appendChild(detalhes);

            listaLivros.appendChild(card);
        });

    } catch (erro) {
        console.error('Erro ao carregar livros:', erro);
        listaLivros.textContent = 'Não foi possível carregar os livros.';
    }
}
