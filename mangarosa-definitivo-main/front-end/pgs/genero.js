
const listaLivros = document.getElementById('lista-livros');
const tituloGenero = document.getElementById('titulo-genero');

// Descobre qual gênero foi selecionado pela URL
const parametros = new URLSearchParams(window.location.search);

const idCategoria = Number(parametros.get('id_categoria'));
const nomeGenero = parametros.get('nome');

tituloGenero.textContent = nomeGenero || 'Livros';

async function carregarLivros() {
    try {
        const resposta = await fetch(`${API}/livros`);

        if (!resposta.ok) {
            throw new Error(`Erro ${resposta.status} ao buscar livros.`);
        }

        const livros = await resposta.json();

        if (!Array.isArray(livros)) {
            throw new Error('O servidor retornou uma lista inválida.');
        }

        // Filtra somente os livros da categoria selecionada
        const livrosFiltrados = livros.filter(livro =>
            Number(livro.id_categoria) === idCategoria
        );

        listaLivros.innerHTML = '';

        if (livrosFiltrados.length === 0) {
            listaLivros.textContent =
                'Nenhum livro cadastrado neste gênero ainda.';
            return;
        }

        livrosFiltrados.forEach(livro => {
            const card = document.createElement('article');
            card.classList.add('livro-genero-card');

            card.style.cursor = 'pointer';

            card.addEventListener('click', () => {
                window.location.href = `../livro.html?id=${livro.id_livro}`;
            });

            const imagem = document.createElement('img');
            imagem.classList.add('livro-genero-capa');

            if (livro.imagem) {
                imagem.src = `${API}${livro.imagem}`;
            } else {
                imagem.alt = 'Capa não cadastrada';
            }

            imagem.alt = livro.titulo || 'Capa do livro';

            imagem.onerror = () => {
                imagem.alt = 'Imagem não encontrada';
            };

            const detalhes = document.createElement('div');
            detalhes.classList.add('livro-genero-detalhes');

            const titulo = document.createElement('h2');
            titulo.textContent = livro.titulo;

            const autor = document.createElement('p');
            autor.textContent = `Autor: ${livro.autor}`;

            const preco = document.createElement('p');
            preco.textContent =
                `R$ ${Number(livro.preco).toFixed(2).replace('.', ',')}`;

            detalhes.appendChild(titulo);
            detalhes.appendChild(autor);
            detalhes.appendChild(preco);

            card.appendChild(imagem);
            card.appendChild(detalhes);

            listaLivros.appendChild(card);
        });

    } catch (erro) {
        console.error('Erro ao carregar livros:', erro);
        listaLivros.textContent =
            'Não foi possível carregar os livros.';
    }
}

if (idCategoria > 0) {
    carregarLivros();
} else {
    tituloGenero.textContent = 'Gênero não encontrado';
    listaLivros.textContent = 'Categoria inválida.';
}
