
const pool = require("../config/database");

const getOverview = async (req, res, next) => {
    try {
        const result = await pool.query(`
            SELECT
                (SELECT COUNT(*) FROM users) AS total_users,
                (SELECT COUNT(*) FROM products
                    WHERE active = TRUE) AS total_products,
                (SELECT COUNT(*) FROM orders) AS total_orders,
                (SELECT COUNT(*) FROM security_events)
                    AS total_events
        `);

        const stats = result.rows[0];

        res.status(200).json({
            success: true,
            statistics: {
                users: Number(stats.total_users),
                products: Number(stats.total_products),
                orders: Number(stats.total_orders),
                events: Number(stats.total_events)
            }
        });

    } catch (error) {
        next(error);
    }
};

module.exports = {
    getOverview
};
