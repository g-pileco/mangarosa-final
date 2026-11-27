
const listaMangas = document.getElementById('lista-mangas');

async function carregarMangas() {
    try {
        const resposta = await fetch(`${API}/livros`);

        if (!resposta.ok) {
            throw new Error(`Erro ${resposta.status} ao buscar livros.`);
        }

        const livros = await resposta.json();

        if (!Array.isArray(livros)) {
            throw new Error('O servidor retornou uma lista inválida.');
        }

        // Categoria Mangá: ID 10
        const mangas = livros.filter(livro =>
            Number(livro.id_categoria) === 10
        );

        if (mangas.length === 0) {
            listaMangas.innerHTML = '<p>Nenhum mangá cadastrado.</p>';
            return;
        }

        listaMangas.innerHTML = '';

        mangas.forEach(manga => {
            const card = document.createElement('a');

            card.className = 'livro-genero-card';
            card.href = `livro.html?id=${manga.id_livro}`;

            const imagem = document.createElement('img');
            imagem.className = 'livro-genero-capa';

            imagem.src = manga.imagem
                ? `${API}${manga.imagem}`
                : 'img/livro.png';

            imagem.alt = manga.titulo || 'Capa do mangá';

            imagem.onerror = () => {
                imagem.src = 'img/livro.png';
            };

            const detalhes = document.createElement('div');
            detalhes.className = 'livro-genero-detalhes';

            const titulo = document.createElement('h2');
            titulo.textContent = manga.titulo;

            const autor = document.createElement('p');
            autor.textContent = `Autor: ${manga.autor || 'Não informado'}`;

            const preco = document.createElement('p');
            preco.textContent = Number(manga.preco).toLocaleString(
                'pt-BR',
                {
                    style: 'currency',
                    currency: 'BRL'
                }
            );

            detalhes.appendChild(titulo);
            detalhes.appendChild(autor);
            detalhes.appendChild(preco);

            card.appendChild(imagem);
            card.appendChild(detalhes);

            listaMangas.appendChild(card);
        });

    } catch (erro) {
        console.error('Erro ao carregar mangás:', erro);
        listaMangas.innerHTML = '<p>Não foi possível carregar os mangás.</p>';
    }
}

carregarMangas();
