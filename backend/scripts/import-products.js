
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const dotenv = require("dotenv");

// Cargar las variables del .env situado en la raíz del proyecto.
dotenv.config({
    path: path.resolve(__dirname, "../../.env")
});

const pool = require("../src/config/database");

// Ruta del catálogo original. No se modifica.
const productsPath = path.resolve(__dirname, "../../js/products.js");

async function importProducts() {
    const client = await pool.connect();

    try {
        console.log("Leyendo el catálogo original de Nexus Play...");

        if (!fs.existsSync(productsPath)) {
            throw new Error(`No se encuentra el archivo: ${productsPath}`);
        }

        const source = fs.readFileSync(productsPath, "utf8");

        // Adaptar temporalmente la exportación ES Modules
        // para leer el catálogo desde este importador CommonJS.
        const transformedSource = source.replace(
            /^\s*export\s+const\s+products\s*=/m,
            "const products ="
        );

        if (transformedSource === source) {
            throw new Error("No se encontró la declaración export const products.");
        }

        const sandbox = {
            module: { exports: {} }
        };

        vm.runInNewContext(
            `${transformedSource}\nmodule.exports = products;`,
            sandbox,
            { timeout: 3000 }
        );

        const products = sandbox.module.exports;

        if (!Array.isArray(products) || products.length === 0) {
            throw new Error("El catálogo está vacío o no tiene un formato válido.");
        }

        // Validar todos los productos antes de escribir en PostgreSQL.
        const ids = new Set();

        for (const product of products) {
            if (
                !Number.isInteger(product.id) ||
                product.id <= 0 ||
                typeof product.name !== "string" ||
                typeof product.category !== "string" ||
                !Number.isFinite(Number(product.price)) ||
                Number(product.price) < 0
            ) {
                throw new Error(
                    `Producto con datos inválidos: ${JSON.stringify(product)}`
                );
            }

            if (ids.has(product.id)) {
                throw new Error(`ID de producto duplicado: ${product.id}`);
            }

            ids.add(product.id);
        }

        console.log(`Se han validado ${products.length} videojuegos.`);
        console.log("Conectando con PostgreSQL...");

        await client.query("BEGIN");

        const sql = `
            INSERT INTO products (
                id,
                name,
                category,
                price,
                old_price,
                label,
                featured,
                image,
                description,
                active
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, TRUE)
            ON CONFLICT (id)
            DO UPDATE SET
                name = EXCLUDED.name,
                category = EXCLUDED.category,
                price = EXCLUDED.price,
                old_price = EXCLUDED.old_price,
                label = EXCLUDED.label,
                featured = EXCLUDED.featured,
                image = EXCLUDED.image,
                description = EXCLUDED.description,
                active = TRUE,
                updated_at = NOW()
        `;

        for (const product of products) {
            await client.query(sql, [
                product.id,
                product.name,
                product.category,
                Number(product.price),
                product.oldPrice == null ? null : Number(product.oldPrice),
                product.label ?? null,
                Boolean(product.featured),
                product.image ?? null,
                product.description ?? null
            ]);
        }

        await client.query("COMMIT");

        console.log("------------------------------------");
        console.log("IMPORTACIÓN COMPLETADA");
        console.log("------------------------------------");
        console.log(`Videojuegos procesados: ${products.length}`);
        console.log("Imágenes y datos originales conservados.");
        console.log("------------------------------------");

    } catch (error) {
        await client.query("ROLLBACK");
        console.error("Error durante la importación:", error.message);
        process.exitCode = 1;

    } finally {
        client.release();
        await pool.end();
    }
}

importProducts();
