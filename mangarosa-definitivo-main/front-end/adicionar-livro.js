
const formLivro = document.getElementById('form-livro');
const campoCategoria = document.getElementById('categoria');

// Recupera o token do administrador.
const token = localStorage.getItem('token');

if (!token) {
    alert('Você precisa fazer login para acessar esta página.');
    window.location.href = 'login.html';
}

// Busca as categorias cadastradas no banco.
async function carregarCategorias() {
    try {
        const resposta = await fetch('http://localhost:3000/categorias');

        const categorias = await resposta.json();

        if (!resposta.ok) {
            throw new Error('Não foi possível carregar as categorias.');
        }

        categorias.forEach(categoria => {
            const opcao = document.createElement('option');

            opcao.value = categoria.id_categoria;
            opcao.textContent = categoria.nome_categoria;

            campoCategoria.appendChild(opcao);
        });

    } catch (erro) {
        console.error('Erro ao carregar categorias:', erro);
        alert('Não foi possível carregar as categorias.');
    }
}

// Envia o livro para o backend.
formLivro.addEventListener('submit', async (event) => {
    event.preventDefault();

    const dadosLivro = new FormData(formLivro);

    try {
        const resposta = await fetch('http://localhost:3000/livro', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            },
            body: dadosLivro
        });

        const dados = await resposta.json();

        if (!resposta.ok) {
            alert(typeof dados === 'string' ? dados : 'Erro ao cadastrar livro.');
            return;
        }

        alert('Livro cadastrado com sucesso!');

        formLivro.reset();

    } catch (erro) {
        console.error('Erro ao cadastrar livro:', erro);
        alert('Não foi possível conectar ao servidor.');
    }
});

// Executa a busca das categorias ao abrir a página.
carregarCategorias();
