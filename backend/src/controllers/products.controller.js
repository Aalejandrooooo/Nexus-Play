
const productsService = require("../services/products.service");

async function getProducts(req, res, next) {
    try {
        const products = await productsService.getAllProducts();

        res.status(200).json({
            success: true,
            total: products.length,
            products
        });
    } catch (error) {
        next(error);
    }
}

module.exports = {
    getProducts
};
