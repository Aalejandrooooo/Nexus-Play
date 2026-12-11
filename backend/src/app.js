
const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const pool = require("./config/database");
const eventsRoutes = require("./routes/events.routes");
const statsRoutes = require("./routes/stats.routes");
const productsRoutes = require("./routes/products.routes");
const cookieParser = require("cookie-parser");
const authRoutes = require("./routes/auth.routes");

const app = express();

// Seguridad HTTP
app.use(helmet());

// Configuración CORS

app.use(cors({
    origin: [
        "http://localhost:5500",
        "http://127.0.0.1:5500",
        "http://localhost:5503",
        "http://127.0.0.1:5503",
        "http://localhost:3000",
        "http://127.0.0.1:3000"
    ],
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"]
}));


// Lectura de JSON
app.use(express.json({ limit: "100kb" }));
// API de eventos educativos
app.use("/api/events", eventsRoutes);

// API de estadísticas
app.use("/api/stats", statsRoutes);

app.use("/api/products", productsRoutes);

app.use(cookieParser());

app.use("/api/auth", authRoutes);

// Ruta principal
app.get("/", (req, res) => {
    res.json({
        success: true,
        application: "Nexus Play API",
        version: "1.0.0",
        message: "Backend funcionando correctamente"
    });
});

// Comprobación de salud y base de datos
app.get("/api/health", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                current_database() AS database,
                NOW() AS server_time
        `);

        res.status(200).json({
            success: true,
            status: "online",
            database: {
                connected: true,
                name: result.rows[0].database,
                serverTime: result.rows[0].server_time
            }
        });

    } catch (error) {
        console.error("Error comprobando PostgreSQL:", error.message);

        res.status(503).json({
            success: false,
            status: "degraded",
            database: {
                connected: false
            },
            message: "No se puede conectar con PostgreSQL"
        });
    }
});

// Middleware para rutas inexistentes
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "La ruta solicitada no existe"
    });
});

// Middleware global de errores
app.use((error, req, res, next) => {
    console.error("Error del servidor:", error);

    res.status(error.status || 500).json({
        success: false,
        message: "Error interno del servidor"
    });
});

module.exports = app;
