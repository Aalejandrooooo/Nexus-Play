
const jwt = require("jsonwebtoken");

function authenticateToken(req, res, next) {
    const token = req.cookies?.nexus_session;

    if (!token) {
        return res.status(401).json({
            success: false,
            message: "Debes iniciar sesión."
        });
    }

    try {
        req.auth = jwt.verify(token, process.env.JWT_SECRET);
        next();
    } catch (error) {
        res.clearCookie("nexus_session", {
            httpOnly: true,
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production",
            path: "/"
        });

        return res.status(401).json({
            success: false,
            message: "La sesión ha caducado o no es válida."
        });
    }
}

module.exports = {
    authenticateToken
};
