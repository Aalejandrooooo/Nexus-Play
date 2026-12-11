
const AUTH_API = "http://127.0.0.1:3000/api/auth";

let currentUser = null;

async function authRequest(endpoint, data = null, method = null) {
  const requestMethod = method || (data ? "POST" : "GET");

  const options = {
    method: requestMethod,
    credentials: "include",
    headers: {
      "Content-Type": "application/json"
    }
  };

  if (data) {
    options.body = JSON.stringify(data);
  }

  const response = await fetch(`${AUTH_API}${endpoint}`, options);

  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(
      result.message || "No se ha podido completar la operación."
    );
  }

  return result;
}

// Crear una cuenta en PostgreSQL.
export async function registerUser({ name, email, password, consent }) {
  const result = await authRequest("/register", {
    name: String(name || "").trim(),
    email: String(email || "").trim(),
    password,
    consent: Boolean(consent)
  });

  currentUser = result.user;

  return currentUser;
}

// Iniciar sesión.
export async function loginUser({ email, password }) {
  const result = await authRequest("/login", {
    email: String(email || "").trim(),
    password
  });

  currentUser = result.user;

  return currentUser;
}

// Recuperar la sesión existente al abrir la página.
export async function restoreSession() {
  try {
    const result = await authRequest("/me");

    currentUser = result.user;

    return currentUser;
  } catch (error) {
    currentUser = null;
    return null;
  }
}

// Obtener el usuario actual.
export function getCurrentUser() {
  return currentUser;
}

// Comprobar si existe una sesión.
export function isRegistered() {
  return currentUser !== null;
}

// Cerrar sesión en el backend.
export async function logoutUser() {
  await authRequest("/logout", {}, "POST");
  currentUser = null;
}
