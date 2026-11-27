const formLogin = document.getElementById('form-login');

formLogin.addEventListener('submit', async (event) => {
    event.preventDefault();

    const email = document.getElementById('login-email').value.trim();
    const senha = document.getElementById('login-password').value;

    try {
        const resposta = await fetch('http://localhost:3000/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                email: email,
                senha: senha
            })
        });

        const dados = await resposta.json();

        if (!resposta.ok) {
            alert(typeof dados === 'string' ? dados : 'Erro ao realizar login.');
            return;
        }

        // Guarda o token e os dados do usuário no navegador.
        localStorage.setItem('token', dados.token);
        localStorage.setItem('usuario', JSON.stringify(dados.usuario));

        alert(`Bem-vindo(a), ${dados.usuario.nome}!`);

        // Encaminha o usuário conforme seu tipo.
        if (dados.usuario.tipo === 'admin') {
            window.location.href = 'produtos.html';
        } else {
            window.location.href = 'index.html';
        }

    } catch (erro) {
        console.error('Erro no login:', erro);
        alert('Não foi possível conectar ao servidor.');
    }
});


const formCadastro = document.getElementById('form-cadastro');

formCadastro.addEventListener('submit', async (event) => {
    event.preventDefault();

    const email = document.getElementById('register-email').value.trim();
    const senha = document.getElementById('register-password').value;
    const nome = document.getElementById('register-name').value.trim();
    const cep = document.getElementById('register-cep').value.trim();
    const dataNascimento = document.getElementById('register-birth').value.trim();
    const confirmarSenha = document.getElementById('register-confirm-password').value;

    // Confere se as senhas são iguais.
    if (senha !== confirmarSenha) {
        alert('As senhas não são iguais!');
        return;
    }

    try {
        const resposta = await fetch('http://localhost:3000/cadastro', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                email: email,
                senha: senha,
                nome: nome,
                cep: cep,
                dataNascimento: dataNascimento
            })
        });

        const dados = await resposta.json();

        if (!resposta.ok) {
            alert(typeof dados === 'string' ? dados : 'Erro ao criar conta.');
            return;
        }

        alert('Conta criada com sucesso! Agora você já pode fazer login.');

        formCadastro.reset();

    } catch (erro) {
        console.error('Erro no cadastro:', erro);
        alert('Não foi possível conectar ao servidor.');
    }
});

