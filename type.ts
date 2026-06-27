export type Produto = {
    id?: number;
    nome: string;
    preco: number;
    estoque: number;
};

export type Cliente = {
    id?: number;
    nome: string;
    telefone: string;
    cpf: string;
    saldo?: number;
};

export type Fiado = {
    cliente_id: number;
    valor: number;
};