import { Pool } from "pg";

export const banco = new Pool({
    host: "localhost",
    port: 5432,
    user: "postgres",
    password: "",
    database: "mercado"
});