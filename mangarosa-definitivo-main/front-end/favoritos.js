
const listaFavoritos = document.getElementById('lista-favoritos');

function obterFavoritos() {
    try {
        return JSON.parse(localStorage.getItem('favoritos')) || [];
    } catch (erro) {
        console.error('Erro ao carregar favoritos:', erro);
        return [];
    }
}

function carregarFavoritos() {

    const favoritos = obterFavoritos();

    listaFavoritos.innerHTML = '';

    if (favoritos.length === 0) {
        listaFavoritos.textContent = 'Você ainda não possui livros favoritos.';
        return;
    }

    favoritos.forEach(livro => {

        const card = document.createElement('div');
        card.classList.add('livro-favorito');

        const imagem = document.createElement('img');

        if (livro.imagem) {
            imagem.src = `http://localhost:3000${livro.imagem}`;
        } else {
            imagem.alt = 'Capa não cadastrada';
        }

        imagem.alt = livro.titulo;

        const informacoes = document.createElement('div');
        informacoes.classList.add('informacoes-favorito');

        const titulo = document.createElement('h2');
        titulo.textContent = livro.titulo;

        const autor = document.createElement('p');
        autor.textContent = livro.autor;

        const botao = document.createElement('button');
        botao.classList.add('btn-desfavoritar');
        botao.textContent = 'DESFAVORITAR';

        botao.addEventListener('click', () => {

            let favoritosAtualizados = obterFavoritos();

            favoritosAtualizados = favoritosAtualizados.filter(item =>
                Number(item.id_livro) !== Number(livro.id_livro)
            );

            localStorage.setItem(
                'favoritos',
                JSON.stringify(favoritosAtualizados)
            );

            carregarFavoritos();

        });

        informacoes.appendChild(titulo);
        informacoes.appendChild(autor);
        informacoes.appendChild(botao);

        card.appendChild(imagem);
        card.appendChild(informacoes);

        listaFavoritos.appendChild(card);

    });
}

carregarFavoritos();
