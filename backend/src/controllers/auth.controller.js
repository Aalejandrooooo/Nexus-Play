
const authService = require("../services/auth.service");
const {
    registerSchema,
    loginSchema
} = require("../validators/auth.validator");

const COOKIE_NAME = "nexus_session";

function cookieOptions() {
    return {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 2 * 60 * 60 * 1000,
        path: "/"
    };
}

async function register(req, res, next) {
    try {
        const validation = registerSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                message: "Los datos del registro no son válidos.",
                errors: validation.error.issues.map(issue => ({
                    field: issue.path.join("."),
                    message: issue.message
                }))
            });
        }

        const result = await authService.registerUser(validation.data);

        res.cookie(COOKIE_NAME, result.token, cookieOptions());

        return res.status(201).json({
            success: true,
            message: "Cuenta creada correctamente.",
            user: result.user
        });
    } catch (error) {
        next(error);
    }
}

async function login(req, res, next) {
    try {
        const validation = loginSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                message: "Introduce un correo y una contraseña válidos."
            });
        }

        const result = await authService.loginUser(validation.data);

        if (!result) {
            return res.status(401).json({
                success: false,
                message: "Correo electrónico o contraseña incorrectos."
            });
        }

        res.cookie(COOKIE_NAME, result.token, cookieOptions());

        return res.status(200).json({
            success: true,
            message: "Sesión iniciada correctamente.",
            user: result.user
        });
    } catch (error) {
        next(error);
    }
}

async function me(req, res, next) {
    try {
        const user = await authService.getUserById(req.auth.sub);

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "La cuenta ya no está disponible."
            });
        }

        return res.json({
            success: true,
            user
        });
    } catch (error) {
        next(error);
    }
}

function logout(req, res) {
    res.clearCookie(COOKIE_NAME, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/"
    });

    return res.json({
        success: true,
        message: "Sesión cerrada correctamente."
    });
}

module.exports = {
    register,
    login,
    me,
    logout
};
