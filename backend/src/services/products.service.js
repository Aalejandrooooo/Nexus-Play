
const pool = require("../config/database");

async function getAllProducts() {
    const query = `
        SELECT
            id,
            name,
            category,
            price,
            old_price,
            label,
            featured,
            image,
            description
        FROM products
        WHERE active = TRUE
        ORDER BY id ASC
    `;

    const result = await pool.query(query);

    // Adaptar los datos de PostgreSQL al formato del frontend.
    return result.rows.map((product) => ({
        id: product.id,
        name: product.name,
        category: product.category,
        price: Number(product.price),
        oldPrice: product.old_price === null
            ? null
            : Number(product.old_price),
        label: product.label,
        featured: product.featured,
        image: product.image,
        description: product.description
    }));
}

module.exports = {
    getAllProducts
};
