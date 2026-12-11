
const express = require("express");
const { rateLimit } = require("express-rate-limit");

const controller = require("../controllers/auth.controller");
const { authenticateToken } = require("../middlewares/auth.middleware");

const router = express.Router();

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Demasiados intentos. Inténtalo más tarde."
    }
});

router.post("/register", authLimiter, controller.register);
router.post("/login", authLimiter, controller.login);
router.get("/me", authenticateToken, controller.me);
router.post("/logout", controller.logout);

module.exports = router;
