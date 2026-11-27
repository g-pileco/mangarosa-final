
// Elementos da página
const listaUsuarios = document.querySelector('.usuarios-lista');
const campoBusca = document.querySelector('.usuarios-busca input');
const botoesFiltro = document.querySelectorAll('.usuarios-filtro button');

let usuarios = [];
let filtroAtual = 'todos';

// Verifica se existe um administrador logado
const token = localStorage.getItem('token');
const usuarioLogado = JSON.parse(localStorage.getItem('usuario') || 'null');

if (!token || !usuarioLogado || usuarioLogado.tipo !== 'admin') {
    alert('Acesso permitido somente para administradores.');
    window.location.href = 'login.html';
}

// Protege textos exibidos na página
function escaparHTML(texto) {
    return String(texto ?? '').replace(/[&<>"']/g, caractere => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[caractere]);
}

// Busca os usuários no banco de dados
async function carregarUsuarios() {
    try {
        const resposta = await fetch(`${API}/usuarios`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!resposta.ok) {
            throw new Error(`Erro ${resposta.status}: Não foi possível carregar os usuários.`);
        }

        const dados = await resposta.json();

        usuarios = Array.isArray(dados) ? dados : dados.usuarios;

        if (!Array.isArray(usuarios)) {
            throw new Error('O servidor retornou uma lista inválida.');
        }

        renderizarUsuarios();

    } catch (erro) {
        console.error('Erro ao carregar usuários:', erro);

        if (listaUsuarios) {
            listaUsuarios.innerHTML = '<p>Erro ao carregar os usuários.</p>';
        }
    }
}

// Exibe os usuários na tela
function renderizarUsuarios() {
    if (!listaUsuarios || !campoBusca) return;

    const pesquisa = campoBusca.value.toLowerCase().trim();

    const usuariosFiltrados = usuarios.filter(usuario => {
        const nome = String(usuario.nome ?? '').toLowerCase();
        const email = String(usuario.email ?? '').toLowerCase();

        const correspondePesquisa =
            nome.includes(pesquisa) || email.includes(pesquisa);

        const correspondeTipo =
            filtroAtual === 'todos' || usuario.tipo === filtroAtual;

        return correspondePesquisa && correspondeTipo;
    });

    if (usuariosFiltrados.length === 0) {
        listaUsuarios.innerHTML = '<p>Nenhum usuário encontrado.</p>';
        return;
    }

    listaUsuarios.innerHTML = usuariosFiltrados.map(usuario => {
        const tipo = usuario.tipo === 'admin' ? 'A' : 'C';
        const nomeTipo = usuario.tipo === 'admin' ? 'Administrador' : 'Cliente';

        return `
            <article class="usuario-card" data-tipo="${tipo}">
                <div class="usuario-info">
                    <div class="usuario-icon">
                        ${escaparHTML(String(usuario.nome ?? '?').charAt(0).toUpperCase())}
                    </div>

                    <div>
                        <h3 class="usuario-nome">
                            ${escaparHTML(usuario.nome)}
                        </h3>

                        <p class="usuario-email">
                            ${escaparHTML(usuario.email)}
                        </p>

                        <span class="usuario-tipo">
                            ${nomeTipo}
                        </span>
                    </div>
                </div>

                <div class="usuario-acoes">
                    <button
                        type="button"
                        class="btn-excluir"
                        data-id="${escaparHTML(usuario.id)}">
                        Excluir
                    </button>
                </div>
            </article>
        `;
    }).join('');
}

// Pesquisa em tempo real
if (campoBusca) {
    campoBusca.addEventListener('input', renderizarUsuarios);
}

// Filtros de tipo
botoesFiltro.forEach(botao => {
    botao.addEventListener('click', () => {
        const texto = botao.textContent.trim().toLowerCase();

        if (texto.includes('cliente')) {
            filtroAtual = 'cliente';
        } else if (texto.includes('admin')) {
            filtroAtual = 'admin';
        } else {
            filtroAtual = 'todos';
        }

        renderizarUsuarios();
    });
});

// Exclui um usuário
if (listaUsuarios) {
    listaUsuarios.addEventListener('click', async evento => {
        const botao = evento.target.closest('.btn-excluir');

        if (!botao) return;

        const id = botao.dataset.id;
        const usuario = usuarios.find(item => String(item.id) === id);

        if (!usuario) return;

        if (Number(id) === Number(usuarioLogado.id)) {
            alert('Você não pode excluir sua própria conta por aqui.');
            return;
        }

        const confirmou = confirm(
            `Tem certeza que deseja excluir o usuário ${usuario.nome}?`
        );

        if (!confirmou) return;

        try {
            const resposta = await fetch(`${API}/usuario/${id}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (!resposta.ok) {
                let mensagem = 'Erro ao excluir usuário.';

                try {
                    const erro = await resposta.json();
                    mensagem = erro.message || erro.erro || mensagem;
                } catch {
                    // Mantém a mensagem padrão se a resposta não for JSON.
                }

                throw new Error(`Erro ${resposta.status}: ${mensagem}`);
            }

            alert('Usuário excluído com sucesso!');
            await carregarUsuarios();

        } catch (erro) {
            console.error('Erro ao excluir usuário:', erro);
            alert(erro.message);
        }
    });
}

// Inicia a página
carregarUsuarios();
