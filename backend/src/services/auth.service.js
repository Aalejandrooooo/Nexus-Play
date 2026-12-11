
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const pool = require("../config/database");

const SALT_ROUNDS = 12;

function createToken(user) {
    return jwt.sign(
        {
            sub: user.id,
            role: user.role
        },
        process.env.JWT_SECRET,
        {
            expiresIn: process.env.JWT_EXPIRES_IN || "2h"
        }
    );
}

async function registerUser({ name, email, password, consent }) {
    const normalizedEmail = email.toLowerCase();
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    try {
        const result = await pool.query(
            `INSERT INTO users
                (name, email, password_hash, email_consent)
             VALUES ($1, $2, $3, $4)
             RETURNING id, name, email, email_consent, role, created_at`,
            [name, normalizedEmail, passwordHash, consent]
        );

        const user = result.rows[0];

        return {
            user,
            token: createToken(user)
        };
    } catch (error) {
        if (error.code === "23505") {
            const conflict = new Error(
                "Ya existe una cuenta con ese correo electrónico."
            );
            conflict.status = 409;
            throw conflict;
        }

        throw error;
    }
}

async function loginUser({ email, password }) {
    const normalizedEmail = email.toLowerCase();

    const result = await pool.query(
        `SELECT id, name, email, password_hash, email_consent, role
         FROM users
         WHERE email = $1`,
        [normalizedEmail]
    );

    const user = result.rows[0];

    if (!user || !user.password_hash) {
        return null;
    }

    const passwordMatches = await bcrypt.compare(
        password,
        user.password_hash
    );

    if (!passwordMatches) {
        return null;
    }

    const safeUser = {
        id: user.id,
        name: user.name,
        email: user.email,
        email_consent: user.email_consent,
        role: user.role
    };

    return {
        user: safeUser,
        token: createToken(safeUser)
    };
}

async function getUserById(id) {
    const result = await pool.query(
        `SELECT id, name, email, email_consent, role, created_at
         FROM users
         WHERE id = $1`,
        [id]
    );

    return result.rows[0] || null;
}

module.exports = {
    registerUser,
    loginUser,
    getUserById
};
