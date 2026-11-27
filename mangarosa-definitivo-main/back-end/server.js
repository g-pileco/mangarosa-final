import express from 'express';
import Database from 'better-sqlite3';
import path from 'node:path';
import multer from 'multer';
import { fileURLToPath } from 'node:url';
import { unlink } from 'node:fs/promises';
import jwt from 'jsonwebtoken';
import 'dotenv/config';
import cors from 'cors';

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
    throw new Error("JWT_SECRET não configurado.");
}

const app = express();
const db = new Database ('server.db');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(cors());

app.use(express.json());
app.use(express.urlencoded({ extended: true}));
app.use(express.static(path.join(__dirname, '../front-end')));
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, path.join(__dirname, 'uploads'));
    },
    filename: (req, file, cb) => {
        const nomeArquivo = Date.now() + path.extname(file.originalname);
        cb(null, nomeArquivo);
    }
});

const upload = multer({
    storage, 
    limits: {
        fileSize: 5 * 1024 * 1024
    },

    fileFilter: (req, file, cb) => {
        const formatosPermitidos = ['image/jpeg', 'image/png', 'image/webp'];
    if (formatosPermitidos.includes(file.mimetype)){
        cb(null, true);
    } else {
        cb(new Error ('Formato de imagem inválido'))
    }

    }

})

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

db.pragma('foreign_keys = ON');

db.exec(`
    CREATE TABLE IF NOT EXISTS usuario(
    id integer primary key autoincrement,
    nome text not null,
    email text not null unique,
    senha text not null,
    cep text not null,
    dataNascimento text not null,
    tipo text not null default 'cliente',
    check (tipo in ('admin', 'cliente')));
    
    CREATE TABLE IF NOT EXISTS categoria(
    id_categoria integer primary key autoincrement,
    nome_categoria text not null unique);

    CREATE TABLE IF NOT EXISTS livro(
    id_livro integer primary key autoincrement,
    titulo text not null,
    preco float not null,
    autor text not null,
    descricao text not null,
    imagem text not null,
    estoque integer not null,
    id_categoria integer not null,
    FOREIGN KEY (id_categoria) REFERENCES categoria(id_categoria));
    `);

const inserirUsuario = db.prepare(`
    INSERT INTO usuario(nome, email, senha, cep, dataNascimento)
    VALUES (?, ?, ?, ?, ?)`);

const inserirLivro = db.prepare(`
    INSERT INTO livro(titulo, preco, autor, descricao, imagem, estoque, id_categoria)
    VALUES(?, ?, ?, ?, ?, ?, ?)`);

const inserirCategoria = db.prepare(`
    INSERT INTO categoria (nome_categoria)
    VALUES (?);`);

const verificarCategoriaById = db.prepare(`
    SELECT id_categoria, nome_categoria FROM categoria WHERE id_categoria = ?`);

const verificarCategoriaByName = db.prepare(`
    SELECT id_categoria, nome_categoria FROM categoria WHERE nome_categoria = ?`);

const verificarUsuarioByEmail = db.prepare(`
    SELECT id, nome, email, senha, tipo, dataNascimento, cep FROM usuario WHERE email = ?`);

const verificarUsuarioById = db.prepare(`
    SELECT id, nome, email, tipo FROM usuario WHERE id = ?`)

const listarLivros = db.prepare(`
    SELECT livro.*, categoria.nome_categoria FROM livro INNER JOIN categoria ON livro.id_categoria = categoria.id_categoria`);

const atualizarLivro = db.prepare(`
    UPDATE livro SET titulo = ?, preco = ?, autor = ?, descricao = ?, imagem = ?, estoque = ?, id_categoria = ? WHERE id_livro = ?`);

const atualizarUsuario = db.prepare(`
    UPDATE usuario SET nome = ?, senha = ?, cep = ?, dataNascimento = ? WHERE id = ?`);

/*const atualizarCategoria = db.prepare(`
    UPDATE categoria SET categoria = ?, nome = ?`);*/

const verificarLivroById = db.prepare(`
    SELECT * FROM livro WHERE id_livro = ?`);

const removerLivro = db.prepare(`
    DELETE FROM livro WHERE id_livro = ?`);

const removerUsuario = db.prepare(`
    DELETE FROM usuario WHERE id = ?`);

const removerCategoria = db.prepare(`
    DELETE FROM categoria WHERE id_categoria = ?`);

const listarUsuario = db.prepare(`
    SELECT id, nome, email, dataNascimento, cep, tipo FROM usuario`)

const buscarUsuarioById = db.prepare(`
    SELECT id, nome, email, cep, dataNascimento, tipo FROM usuario WHERE id = ?`);

const listarCategorias = db.prepare(`
    SELECT * FROM categoria`);

const buscarCategoriaById = db.prepare(`
    SELECT * FROM categoria WHERE id_categoria = ?`);

const atualizarCategoria = db.prepare(`
    UPDATE categoria SET nome_categoria = ? WHERE id_categoria = ?`);

function autenticar(req, res, next) {
    const autorizacao = req.headers.authorization;
    

    if (!autorizacao) {
        return res.status(401).json("Token não informado");
    }

    const token = autorizacao.split(' ')[1];

    if (!autorizacao.startsWith('Bearer ') || !token) {
    return res.status(401).json("Formato de token inválido");
    }

    try {
        const dadosToken = jwt.verify(token, JWT_SECRET)
        const usuario = verificarUsuarioById.get(dadosToken.id);

        if(!usuario) {
            return res.status(401).json("Usuário não encontrado");
        }

        req.usuario = usuario;
        next();

    } catch (error){ 
        return res.status(401).json("Token inválido ou expirado")
    }
}

function somenteAdmin (req, res, next){
    if(req.usuario.tipo !== 'admin'){
        return res.status(403).json("Acesso negado")
    }
    next();
}

app.post('/cadastro', (req, res) => {
        const { senha, nome, email, cep, dataNascimento } = req.body;

        if(typeof senha !== 'string' || senha.trim() === "" || /\s/.test(senha)){
            return res.status(400).json("Coloque uma senha.")
        }
   
        else if(!/[A-Z]/.test(senha) || !/[0-9]/.test(senha) || senha.length < 8 || !/[^a-zA-Z0-9]/.test(senha)){
            return res.status(400).json("Sua senha não cumpre os requisitos mínimos.")
        }
        
        else if (typeof nome !== "string" || nome.trim() === ""){
            return res.status(400).json("Insira um nome.")
        }

        else if (/[^\p{L}\s'-]/u.test(nome.trim()) || nome.trim().length < 3){
            return res.status(400).json("Nome inválido.")
        }

        else if (typeof email !== 'string' || email.trim() === ""){
            return res.status(400).json("Insira um email.")
        }

        else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())){
            return res.status(400).json("Email inválido.")
        }
            
        else if(typeof cep !== 'string' || cep.trim() === ""){
            return res.status(400).json("Insira um CEP.")
        }

        else if(!/^\d{8}$/.test(cep.trim())){
            return res.status(400).json("CEP inválido.")
        }

        else if(typeof dataNascimento !== 'string' || dataNascimento.trim() === ""){
            return res.status(400).json("Insira uma data de nascimento")
        }

        else if(!/^\d{2}\/\d{2}\/\d{4}$/.test(dataNascimento.trim())){
            return res.status(400).json("Data de nascimento inválida")
        }
        
        const partesData = dataNascimento.trim().split('/');
        const dia = Number(partesData[0]);
        const mes = Number(partesData[1]);
        const ano = Number(partesData[2]);
        const data = new Date(ano, mes - 1, dia);
        const hoje = new Date();
        hoje.setHours(0, 0, 0, 0);

        if(data.getDate() !== dia || data.getMonth() !== mes - 1 || data.getFullYear() !== ano){
            return res.status(400).json("Data de nascimento não existente")
        }

        else if(data > hoje){
            return res.status(400).json("Data de nascimento não pode ser do futuro")
        }

        else{
            try{
                inserirUsuario.run(
                    nome.trim(),
                    email.trim(),
                    senha,
                    cep.trim(),
                    dataNascimento.trim()
                );

                return res.status(201).json("Conta criada com sucesso!");
            } catch (error) {
                if(error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
                    return res.status(409).json("Este email já está cadastrado.");
                }

                console.error(error);
                return res.status(500).json("Erro ao criar conta.")
            }
        }
    });


app.post('/livro', autenticar, somenteAdmin, upload.single('imagem'), (req, res) => {
    const { titulo, preco, autor, descricao, estoque, id_categoria } = req.body;
    const imagem = req.file

    let livroCadastrado = false;

    if(req.file){
        res.on('finish', () => {
        if(!livroCadastrado){
            unlink(req.file.path).catch(console.error);
        }
    });
}

    if(typeof autor !== 'string' || autor.trim() === ""){
        return res.status(400).json("Insira um autor.")
    }

    else if(/[^\p{L}\s.'-]/u.test(autor.trim())){
        return res.status(400).json("Autor inválido.")
    }

    else if(typeof titulo !== 'string' || titulo.trim() === ""){
        return res.status(400).json("Insira um título.")
    }

    else if(typeof descricao !== 'string' || descricao.trim() === "") {
        return res.status(400).json("Insira uma descrição.")
    }
    
    else if(descricao.trim().length > 500){
        return res.status(400).json("Descrição grande demais.")
    }

    else if(typeof preco !== 'string' || preco.trim() === ""){
        return res.status(400).json("Insira um preço para o livro.")
    }

    else if(!Number.isFinite(Number(preco)) || Number(preco)<= 0){
        return res.status(400).json("Valor inválido.")
    }

    else if(!req.file){
        return res.status(400).json("Imagem inválida.")
    }

    else if(typeof estoque !== 'string' || estoque.trim() === ""){
        return res.status(400).json("Insira um estoque.")
    }
    
    else if(!Number.isInteger(Number(estoque)) || Number(estoque) < 0){
        return res.status(400).json("Estoque inválido.")
    }

    else if(!Number.isInteger(Number(id_categoria)) || Number(id_categoria) <= 0){
        return res.status(400).json("Categoria inválida.")
    }

    else if(!verificarCategoriaById.get(Number(id_categoria))) {
        return res.status(400).json("Essa categoria não existe")
    }

    else{
        try{
            inserirLivro.run(
                titulo.trim(),
                Number(preco),
                autor.trim(),
                descricao.trim(),
                imagem.filename,
                Number(estoque),
                Number(id_categoria)
            );
            livroCadastrado = true;
        return res.status(201).json("Livro cadastrado com sucesso!!!!!");
        } catch (error) {
            console.error(error);
            return res.status(500).json("Erro ao cadastrar livro")
        }
    }
        
});

app.post('/categoria', autenticar, somenteAdmin, (req, res) =>{
    const { nome_categoria } = req.body;
    if(typeof nome_categoria !== 'string' || nome_categoria.trim() === ""){
        return res.status(400).json("Insira uma categoria.")
    }

    else if(verificarCategoriaByName.get(nome_categoria.trim())){
        return res.status(409).json("Uma categoria com esse nome já existe.")
    }

    else {
        try {
            inserirCategoria.run(nome_categoria.trim());
            
            return res.status(201).json("Categoria cadastrada com sucesso!");
        } catch (error){
            if (error.code === 'SQLITE_CONSTRAINT_UNIQUE'){
                return res.status(409).json("Uma categoria com esse nome já existe.");
            }

            console.error(error);
            return res.status(500).json("Erro ao cadastrar categoria.");
        }
    }
});

app.post('/login', (req, res) => {
    const { email, senha } = req.body;

    if(typeof email !== 'string' || email.trim() === ""){
        return res.status(400).json("Insira seu email")
    }

    else if(typeof senha !== 'string' || senha.trim() === ""){
        return res.status(400).json("Insira sua senha")
    }

    try{
    const usuario = verificarUsuarioByEmail.get(email.trim());

    if(!usuario){
        return res.status(401).json("Email ou senha incorretos")
    }

    if(usuario.senha !== senha){
        return res.status(401).json("Email ou senha incorretos")
    }

    const token = jwt.sign(
        { id: usuario.id },
        JWT_SECRET,
        { expiresIn: '2h' }
    );

    return res.status(200).json({
        mensagem: "Login realizado com sucesso",
        token: token,
        usuario: {
            id: usuario.id,
            nome: usuario.nome,
            tipo: usuario.tipo,
            email: usuario.email,
            dataNascimento: usuario.dataNascimento,
            cep: usuario.cep
        }
    });
    } catch (error) {
        console.error(error);
        return res.status(500).json("Erro interno no servidor.")
    }
})

app.get('/livros', (req, res) =>{
    try{
        const livros = listarLivros.all().map(livro => ({
            ...livro,
            imagem: `/uploads/${livro.imagem}`
        }));

        return res.status(200).json(livros);
    
    } catch (error) {
        console.error(error);
        return res.status(500).json("Erro interno no servidor.")
    }
})

app.put('/livro/:id', autenticar, somenteAdmin, upload.single('imagem'), async (req, res) => {
    
    let livroAtualizado = false;
    
    if(req.file){
    res.on('finish', () => {
        if(!livroAtualizado){
            unlink(req.file.path).catch(console.error);
            }
        });
    } 
    const id = Number(req.params.id);

    if(!Number.isInteger(id) || id <= 0){
        return res.status(400).json("Id de livro inválido")
    }

    const livroAtual = verificarLivroById.get(id);
    
    if(!livroAtual){
        return res.status(404).json("Livro não encontrado")
    }

    const { titulo, preco , autor, descricao, estoque, id_categoria } = req.body;
    const imagem = req.file ? req.file.filename : livroAtual.imagem;

    if(typeof autor !== 'string' || autor.trim() === ""){
        return res.status(400).json("Insira um autor.")
    }

    else if(/[^\p{L}\s.'-]/u.test(autor.trim())){
        return res.status(400).json("Autor inválido.")
    }

    else if(typeof titulo !== 'string' || titulo.trim() === ""){
        return res.status(400).json("Insira um título.")
    }

    else if(typeof descricao !== 'string' || descricao.trim() === "") {
        return res.status(400).json("Insira uma descrição.")
    }
    
    else if(descricao.trim().length > 500){
        return res.status(400).json("Descrição grande demais.")
    }

    else if(typeof preco !== 'string' || preco.trim() === ""){
        return res.status(400).json("Insira um preço para o livro.")
    }

    else if(!Number.isFinite(Number(preco)) || Number(preco)<= 0){
        return res.status(400).json("Valor inválido.")
    }

    else if(typeof estoque !== 'string' || estoque.trim() === ""){
        return res.status(400).json("Insira um estoque.")
    }
    
    else if(!Number.isInteger(Number(estoque)) || Number(estoque) < 0){
        return res.status(400).json("Estoque inválido.")
    }

    else if(!Number.isInteger(Number(id_categoria)) || Number(id_categoria) <= 0){
        return res.status(400).json("Categoria inválida.")
    }

    else if(!verificarCategoriaById.get(Number(id_categoria))) {
        return res.status(400).json("Essa categoria não existe")
    }
    
    else{
        try {
        atualizarLivro.run(
            titulo.trim(),
            Number(preco),
            autor.trim(),
            descricao.trim(),
            imagem,
            Number(estoque),
            Number(id_categoria),
            id
        )

        livroAtualizado = true;

        if(req.file){
            const caminhoImagemAntiga = path.join(__dirname, 'uploads', livroAtual.imagem);

            await unlink(caminhoImagemAntiga).catch(console.error);
                }
        return res.status(200).json("Livro atualizado com sucesso");

        } catch (error) {
            console.error(error);
            return res.status(500).json("Erro interno no servidor");
        }
    }
})

app.delete('/livro/:id', autenticar, somenteAdmin, async (req, res) => {
    const id = Number(req.params.id);
    if(!Number.isInteger(id) || id <= 0){
        return res.status(400).json("Id de livro inválido")
    }

    const livroAtual = verificarLivroById.get(id);

    if(!livroAtual){
        return res.status(404).json("Livro não encontrado.")
    }

    try{
        removerLivro.run(id);
        const caminhoImagem = path.join(__dirname, 'uploads', livroAtual.imagem);
        await unlink(caminhoImagem).catch(console.error);
        return res.status(200).json("Livro deletado com sucesso")

    } catch (error){
        console.error(error);
        return res.status(500).json("Erro interno no servidor")
    }
});

app.get('/usuarios', autenticar, somenteAdmin, (req, res) =>{
    try{
        const usuarios = listarUsuario.all();
        return res.status(200).json(usuarios);
    } catch (error) {
        console.error(error)
        return res.status(500).json("Erro ao listar os usuários")
    }
})

app.get('/usuario/:id', autenticar, somenteAdmin, (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json("ID de usuário inválido.");
    }

    const usuario = buscarUsuarioById.get(id);

    if (!usuario) {
        return res.status(404).json("Usuário não encontrado.");
    }

    return res.status(200).json(usuario);
});

app.put('/usuario/:id', autenticar, (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json("ID de usuário inválido.");
    }

    if (id !== req.usuario.id) {
        return res.status(403).json("Você não pode alterar os dados de outro usuário.");
    }

    const { nome, senha, cep, dataNascimento } = req.body;

    if (typeof nome !== 'string' || typeof senha !== 'string' || typeof cep !== 'string' || typeof dataNascimento !== 'string') {
        return res.status(400).json("Preencha todos os campos.");
    }

    const nomeLimpo = nome.trim();
    const senhaLimpa = senha;
    const cepLimpo = cep.trim();
    const dataLimpa = dataNascimento.trim();

    if (!nomeLimpo || !senhaLimpa || !cepLimpo || !dataLimpa) {
        return res.status(400).json("Preencha todos os campos.");
    }

    if (/[^\p{L}\s'-]/u.test(nomeLimpo) || nomeLimpo.length < 3) {
        return res.status(400).json("Nome inválido.");
    }


    if (senhaLimpa.length < 8 || !/[A-Z]/.test(senhaLimpa) || !/[0-9]/.test(senhaLimpa) || !/[^A-Za-z0-9]/.test(senhaLimpa) || /\s/.test(senhaLimpa)) {
        return res.status(400).json("A senha não atende aos requisitos.");
    }

    if (!/^\d{8}$/.test(cepLimpo)) {
        return res.status(400).json("CEP inválido.");
    }

    if (!/^\d{2}\/\d{2}\/\d{4}$/.test(dataLimpa)) {
    return res.status(400).json("Data de nascimento inválida.");
}

    const partesData = dataLimpa.split('/');
    const dia = Number(partesData[0]);
    const mes = Number(partesData[1]);
    const ano = Number(partesData[2]);

    const data = new Date(ano, mes - 1, dia);
    const hoje = new Date();

    hoje.setHours(0, 0, 0, 0);

    if (data.getDate() !== dia || data.getMonth() !== mes - 1 || data.getFullYear() !== ano) {
        return res.status(400).json("Data de nascimento inexistente.");
    }

    if (data > hoje) {
        return res.status(400).json("Data de nascimento não pode ser do futuro.");
    }

    try {
        atualizarUsuario.run(
            nomeLimpo,
            senhaLimpa,
            cepLimpo,
            dataLimpa,
            id
        );

        return res.status(200).json("Dados atualizados com sucesso.");

    } catch (error) {
        console.error(error);
        return res.status(500).json("Erro ao atualizar usuário.");
    }
});

app.delete('/usuario/:id', autenticar, (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json("ID de usuário inválido.");
    }

    if (req.usuario.tipo !== 'admin' && id !== req.usuario.id) {
        return res.status(403).json("Você não pode excluir outro usuário.");
    }

    const usuario = verificarUsuarioById.get(id);

    if (!usuario) {
        return res.status(404).json("Usuário não encontrado.");
    }

    try {
        removerUsuario.run(id);

        return res.status(200).json("Usuário excluído com sucesso.");

    } catch (error) {
        console.error(error);
        return res.status(500).json("Erro ao excluir usuário.");
    }
});

app.get('/categorias', (req, res) => {
    try {
        const categorias = listarCategorias.all();

        return res.status(200).json(categorias);

    } catch (error) {
        console.error(error);
        return res.status(500).json("Erro ao listar categorias.");
    }
});

app.get('/categoria/:id', (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json("ID de categoria inválido.");
    }

    const categoria = buscarCategoriaById.get(id);

    if (!categoria) {
        return res.status(404).json("Categoria não encontrada.");
    }

    return res.status(200).json(categoria);
});

app.put('/categoria/:id', autenticar, somenteAdmin, (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json("ID de categoria inválido.");
    }

    const categoriaAtual = verificarCategoriaById.get(id);

    if (!categoriaAtual) {
        return res.status(404).json("Categoria não encontrada.");
    }

    const { nome_categoria } = req.body;

    if (typeof nome_categoria !== 'string' || nome_categoria.trim() === '') {
        return res.status(400).json("Insira um nome para a categoria.");
    }

    const nomeLimpo = nome_categoria.trim();

    const categoriaDuplicada = verificarCategoriaByName.get(nomeLimpo);

    if (categoriaDuplicada && categoriaDuplicada.id_categoria !== id) {
        return res.status(409).json("Já existe uma categoria com esse nome.");
    }

    try {
        atualizarCategoria.run(nomeLimpo, id);

        return res.status(200).json("Categoria atualizada com sucesso.");
    } catch (error) {
        if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
            return res.status(409).json("Já existe uma categoria com esse nome.");
        }

        console.error(error);
        return res.status(500).json("Erro ao atualizar categoria.");
    }
});


app.delete('/categoria/:id', autenticar, somenteAdmin, (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json("ID de categoria inválido.");
    }

    const categoria = verificarCategoriaById.get(id);

    if (!categoria) {
        return res.status(404).json("Categoria não encontrada.");
    }

    try {
        removerCategoria.run(id);

        return res.status(200).json("Categoria excluída com sucesso.");

    } catch (error) {
        if (error.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
            return res.status(409).json(
                "Não é possível excluir esta categoria porque existem livros vinculados a ela."
            );
        }

        console.error(error);
        return res.status(500).json("Erro ao excluir categoria.");
    }
});

app.get('/perfil', autenticar, (req, res) => {
    const usuario = buscarUsuarioById.get(req.usuario.id);

    if (!usuario) {
        return res.status(404).json("Usuário não encontrado.");
    }

    return res.status(200).json(usuario);
});


app.use((err, req, res, next) => {
    if(err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json("A imagem inserida passa o limite de 5MB.")
    }

    if(err.message === 'Formato de imagem inválido'){
        return res.status(400).json("Formato de imagem inválido")
    }

    console.error(err);
    return res.status(500).json("Erro interno do servidor.");
})

app.listen(3000, ()=> {
    console.log ("O servidor está no ar!")
})



