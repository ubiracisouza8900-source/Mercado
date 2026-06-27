import express from "express";
import cors from "cors";
import { banco } from "./DB.ts";

import type { Request, Response } from "express";

const app = express();

app.use(cors());
app.use(express.json());

/* =========================
   SEGURANÇA SIMPLES
========================= */
let requests = 0;

app.use((req, res, next) => {
    requests++;

    if (requests > 5000) {
        return res.status(429).json({ mensagem: "Muitas requisições" });
    }

    next();
});

/* =========================
   LOGIN PDV (NOVO)
========================= */
// app.post("/login", async (req: Request, res: Response) => {
//     const { user, pass } = req.body;

//     const r = await banco.query(
//         "SELECT * FROM usuarios WHERE user = $1",
//         [user]
//     );

//     const usuario = r.rows[0];

//     if (!usuario) {
//         return res.status(401).json({ ok: false, msg: "Usuário não existe" });
//     }

//     if (usuario.pass !== pass) {
//         return res.status(401).json({ ok: false, msg: "Senha inválida" });
//     }

//     res.json({
//         ok: true,
//         usuario: {
//             id: usuario.id,
//             nome: usuario.adm,
//             senha:Number
        
//         }
//     });
// });
 app.post("/login", async (req: Request, res: Response) => {
    const { user, pass } = req.body;

    const r = await banco.query(
        "SELECT * FROM usuario WHERE nome = $1",
        [user]
    );

    const usuario = r.rows[0];

    if (!usuario) {
        return res.status(401).json({ ok: false, msg: "Usuário não existe" });
    }

    if (usuario.pass !== pass) {
        return res.status(401).json({ ok: false, msg: "Senha inválida" });
    }

    res.json({
        ok: true,
        usuario: {
            id: usuario.id,
            nome: usuario.nome,
            nivel: usuario.nivel
        }
    });
});
/* =========================
   CAIXA (NOVO PDV)
========================= */
app.post("/caixa/abrir", async (req, res) => {
    await banco.query(
        `INSERT INTO caixa (data_abertura, aberto)
         VALUES (NOW(), true)`
    );

    res.json({ ok: true });
});

app.post("/caixa/fechar", async (req, res) => {
    await banco.query(
        `UPDATE caixa
         SET aberto = false,
             data_fechamento = NOW()
         WHERE aberto = true`
    );

    res.json({ ok: true });
});

/* =========================
   PRODUTOS (MELHORADO)
========================= */
app.post("/produtos", async (req: Request, res: Response) => {
    const { nome, preco, estoque } = req.body;

    if (!nome || preco <= 0) {
        return res.status(400).json({ erro: "Dados inválidos" });
    }

    await banco.query(
        `INSERT INTO produtos (nome, preco, estoque)
         VALUES ($1, $2, $3)`,
        [nome, preco, estoque]
    );

    res.json({ ok: true });
});

app.get("/produtos", async (_req, res) => {
    const r = await banco.query(
        "SELECT * FROM produtos ORDER BY id DESC"
    );

    res.json(r.rows);
});

/* =========================
   CLIENTES (IGUAL MAS USANDO PDV)
========================= */
app.post("/clientes", async (req, res) => {
    const { nome } = req.body;

    await banco.query(
        `INSERT INTO clientes (nome)
         VALUES ($1)`,
        [nome]
    );

    res.json({ ok: true });
});

/* =========================
   VENDA PDV PROFISSIONAL
========================= */
app.post("/venda", async (req, res) => {
    const { itens, total } = req.body;

    // 1. cria venda
    const venda = await banco.query(
        `INSERT INTO vendas (total, data)
         VALUES ($1, NOW())
         RETURNING id`,
        [total]
    );

    const vendaId = venda.rows[0].id;

    // 2. salva itens + baixa estoque
    for (let item of itens) {

        await banco.query(
            `INSERT INTO vendas_itens (venda_id, produto_id, quantidade, preco)
             VALUES ($1, $2, $3, $4)`,
            [vendaId, item.produto_id, item.quantidade, item.preco]
        );

        await banco.query(
            `UPDATE produtos
             SET estoque = estoque - $1
             WHERE id = $2`,
            [item.quantidade, item.produto_id]
        );
    }

    res.json({ ok: true, vendaId });
});

/* =========================
   FIADO (MANTIDO + MELHOR)
========================= */
app.post("/fiado", async (req, res) => {
    const { cliente_id, valor } = req.body;

    await banco.query(
        `UPDATE clientes
         SET saldo = COALESCE(saldo,0) - $1
         WHERE id = $2`,
        [valor, cliente_id]
    );

    await banco.query(
        `INSERT INTO fiados (cliente_id, valor, data)
         VALUES ($1, $2, NOW())`,
        [cliente_id, valor]
    );

    res.json({ ok: true });
});

/* =========================
   RELATÓRIO PDV
========================= */
app.get("/relatorio/hoje", async (_req, res) => {
    const vendas = await banco.query(
        `SELECT SUM(total) as total
         FROM vendas
         WHERE DATE(data) = CURRENT_DATE`
    );

    res.json({
        vendas: vendas.rows[0].total || 0
    });
});

/* =========================
   START
========================= */
app.listen(3000, () => {
    console.log("PDV rodando na porta 3000");
});