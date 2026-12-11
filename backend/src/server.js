
const path = require("path");
const dotenv = require("dotenv");

// Cargar el .env situado en la carpeta principal
dotenv.config({
    path: path.resolve(__dirname, "../../.env")
});

const app = require("./app");
const pool = require("./config/database");

const PORT = Number(process.env.PORT || 3000);

async function startServer() {
    try {
        // Comprobar conexión con PostgreSQL
        await pool.query("SELECT 1");

        console.log("PostgreSQL conectado correctamente.");

        const server = app.listen(PORT, () => {
            console.log("------------------------------------");
            console.log("       NEXUS PLAY API");
            console.log("------------------------------------");
            console.log(`Servidor: http://localhost:${PORT}`);
            console.log(`Salud: http://localhost:${PORT}/api/health`);
            console.log("Estado: ONLINE");
            console.log("------------------------------------");
        });
        server.on("error", (error) => {
    console.error("Error del servidor HTTP:", error);
});

server.on("close", () => {
    console.log("El servidor HTTP se ha cerrado.");
});

        // Cierre controlado
        const shutdown = async (signal) => {
            console.log(`\nRecibida señal ${signal}. Cerrando servidor...`);

            server.close(async () => {
                await pool.end();
                console.log("Conexiones cerradas correctamente.");
                process.exit(0);
            });
        };

        process.on("SIGINT", () => shutdown("SIGINT"));
        process.on("SIGTERM", () => shutdown("SIGTERM"));

    } catch (error) {
        console.error("No se pudo iniciar Nexus Play API.");
        console.error(error.message);

        await pool.end();
        process.exit(1);
    }
}

startServer();
