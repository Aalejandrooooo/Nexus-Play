
const { z } = require("zod");

const registerSchema = z.object({
    name: z.string().trim().min(2).max(100),
    email: z.string().trim().email().max(255),
    password: z.string().min(12).max(72),
    consent: z.boolean().default(false)
});

const loginSchema = z.object({
    email: z.string().trim().email().max(255),
    password: z.string().min(1).max(72)
});

module.exports = {
    registerSchema,
    loginSchema
};
