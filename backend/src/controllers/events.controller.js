
const pool = require("../config/database");
const { z } = require("zod");

const eventSchema = z.object({
    eventType: z.enum([
        "page_view",
        "registration",
        "login_success",
        "login_failed",
        "educational_warning",
        "simulation_completed"
    ]),
    description: z.string().max(500).optional(),
    metadata: z.record(z.string(), z.union([
        z.string().max(100),
        z.number(),
        z.boolean()
    ])).optional()
});

const createEvent = async (req, res, next) => {
    try {
        const validation = eventSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                message: "Los datos del evento no son válidos."
            });
        }

        const { eventType, description, metadata = {} } =
            validation.data;

        // Evitar almacenar información sensible.
        const forbiddenKeys =
            /password|contrase|email|correo|card|tarjeta|cvv|token|secret/i;

        if (Object.keys(metadata).some(key => forbiddenKeys.test(key))) {
            return res.status(400).json({
                success: false,
                message: "Los metadatos contienen campos no permitidos."
            });
        }

        const result = await pool.query(
            `INSERT INTO security_events
                (event_type, description, metadata)
             VALUES ($1, $2, $3)
             RETURNING id, event_type, created_at`,
            [
                eventType,
                description || null,
                JSON.stringify(metadata)
            ]
        );

        return res.status(201).json({
            success: true,
            message: "Evento registrado correctamente.",
            event: result.rows[0]
        });

    } catch (error) {
        next(error);
    }
};

module.exports = {
    createEvent
};
