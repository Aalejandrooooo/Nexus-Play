
import {
  addToCart,
  removeFromCart,
  getCart,
  getCartCount,
  getCartTotal,
  clearCart,
  formatPrice
} from "./cart.js";

import {
  registerUser,
  loginUser,
  getCurrentUser,
  isRegistered,
  restoreSession,
  logoutUser
} from "./auth.js";

import { scheduleEducationalEmail } from "./email.js";

document.addEventListener("DOMContentLoaded", () => {
  const $ = selector => document.querySelector(selector);

  // Conexión con el backend de Nexus Play.
  const API_URL = "http://localhost:3000/api/products";

  // El catálogo se cargará desde PostgreSQL.
  let products = [];

  const gamesGrid = $("#gamesGrid");
  const featuredGrid = $("#featuredGrid");
  const searchInput = $("#searchInput");
  const categoryFilter = $("#categoryFilter");

  const authModal = $("#authModal");
  const cartModal = $("#cartModal");
  const paymentModal = $("#paymentModal");
  const educationModal = $("#educationModal");
  const phishingModal = $("#phishingAlert");

  let emailScheduled = false;
  let authMode = "login";

  function openModal(modal) {
    modal.classList.remove("hidden");
  }

  function closeModal(modal) {
    modal.classList.add("hidden");
  }

  document.querySelectorAll("[data-close]").forEach(button => {
    button.addEventListener("click", () => {
      closeModal(button.closest(".modal"));
    });
  });

  document.querySelectorAll(".modal").forEach(modal => {
    modal.addEventListener("click", event => {
      if (event.target === modal) closeModal(modal);
    });
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      document.querySelectorAll(".modal").forEach(closeModal);
    }
  });

  // Descargar el catálogo desde PostgreSQL mediante la API.
  async function loadProducts() {
    const resultCount = $("#resultCount");
    const emptyMessage = $("#emptyMessage");

    try {
      resultCount.textContent = "Cargando videojuegos...";
      emptyMessage.classList.add("hidden");

      const response = await fetch(API_URL);

      if (!response.ok) {
        throw new Error(
          `Error HTTP ${response.status}: no se pudo obtener el catálogo.`
        );
      }

      const data = await response.json();

      if (!data.success || !Array.isArray(data.products)) {
        throw new Error("La respuesta del servidor no tiene un formato válido.");
      }

      products = data.products;

      console.log(
        `Nexus Play: ${products.length} videojuegos cargados desde PostgreSQL.`
      );

      renderFeatured();
      renderCatalog();

    } catch (error) {
      console.error("Error cargando los videojuegos:", error);

      products = [];

      gamesGrid.replaceChildren();
      featuredGrid.replaceChildren();

      resultCount.textContent = "No se pudo cargar el catálogo.";

      emptyMessage.textContent =
        "No ha sido posible conectar con el servidor. Comprueba que el backend de Nexus Play está funcionando.";

      emptyMessage.classList.remove("hidden");
    }
  }

  function createGameCard(game, featured = false) {
    const article = document.createElement("article");
    article.className = featured ? "featured-card" : "game-card";

    const imageContainer = document.createElement("div");
    imageContainer.className = "game-image";

    const image = document.createElement("img");
    image.src = game.image;
    image.alt = `Portada de ${game.name}`;
    image.loading = "lazy";

    image.addEventListener("error", () => {
      imageContainer.classList.add("image-fallback");
      image.remove();

      const fallback = document.createElement("span");
      fallback.textContent = game.name;
      imageContainer.appendChild(fallback);
    });

    imageContainer.appendChild(image);

    const details = document.createElement("div");
    details.className = "game-details";

    const category = document.createElement("span");
    category.className = "game-category";
    category.textContent = game.category;

    const name = document.createElement("h3");
    name.textContent = game.name;

    const description = document.createElement("p");
    description.textContent = game.description || "";

    const bottom = document.createElement("div");
    bottom.className = "game-card-bottom";

    const priceArea = document.createElement("div");
    priceArea.className = "price-area";

    const price = document.createElement("strong");
    price.textContent = game.price === 0
      ? "Gratis"
      : formatPrice(game.price);

    priceArea.appendChild(price);

    if (game.oldPrice) {
      const oldPrice = document.createElement("del");
      oldPrice.textContent = formatPrice(game.oldPrice);
      priceArea.appendChild(oldPrice);
    }

    const addButton = document.createElement("button");
    addButton.className = "add-button";
    addButton.textContent = "Añadir";

    addButton.addEventListener("click", () => {
      addToCart(game);
      updateCart();

      addButton.textContent = "Añadido";

      window.setTimeout(() => {
        addButton.textContent = "Añadir";
      }, 900);
    });

    bottom.append(priceArea, addButton);
    details.append(category, name, description, bottom);
    article.append(imageContainer, details);

    if (game.label) {
      const label = document.createElement("span");
      label.className = "game-label";
      label.textContent = game.label;
      imageContainer.appendChild(label);
    }

    return article;
  }

  function renderFeatured() {
    featuredGrid.replaceChildren();

    products
      .filter(game => game.featured)
      .forEach(game => {
        featuredGrid.appendChild(createGameCard(game, true));
      });
  }

  function renderCatalog() {
    const search = searchInput.value.trim().toLowerCase();
    const category = categoryFilter.value;

    const filtered = products.filter(game => {
      const matchesName =
        game.name.toLowerCase().includes(search) ||
        (game.description || "").toLowerCase().includes(search);

      const matchesCategory =
        category === "all" || game.category === category;

      return matchesName && matchesCategory;
    });

    gamesGrid.replaceChildren();

    filtered.forEach(game => {
      gamesGrid.appendChild(createGameCard(game));
    });

    $("#resultCount").textContent =
      `${filtered.length} videojuegos`;

    $("#emptyMessage").classList.toggle(
      "hidden",
      filtered.length !== 0
    );
  }

  searchInput.addEventListener("input", renderCatalog);
  categoryFilter.addEventListener("change", renderCatalog);

  $("#searchForm").addEventListener("submit", event => {
    event.preventDefault();
    renderCatalog();
  });

  // --------------------------------------------------
  // REGISTRO E INICIO DE SESIÓN CON POSTGRESQL
  // --------------------------------------------------

  const authTitle = $("#authTitle");
  const authDescription = $("#authDescription");
  const authForm = $("#authForm");
  const authFeedback = $("#authFeedback");

  const userName = $("#userName");
  const userNameLabel = $("#userNameLabel");
  const userEmail = $("#userEmail");
  const userPassword = $("#userPassword");
  const emailConsent = $("#emailConsent");
  const emailConsentRow = $("#emailConsentRow");

  const authSubmitButton = $("#authSubmitButton");
  const authModeButton = $("#authModeButton");

  function updateAuthMode() {
    const registering = authMode === "register";

    authTitle.textContent = registering
      ? "Crear una cuenta"
      : "Inicia sesión";

    authDescription.textContent = registering
      ? "Regístrate para acceder a tu cuenta de Nexus Play."
      : "Introduce tus datos para acceder a tu cuenta.";

    userName.classList.toggle("hidden", !registering);
    userNameLabel.classList.toggle("hidden", !registering);

    userName.required = registering;

    userEmail.autocomplete = "email";

    userPassword.autocomplete = registering
      ? "new-password"
      : "current-password";

    userPassword.minLength = registering ? 12 : 1;

    emailConsentRow.classList.toggle("hidden", !registering);

    authSubmitButton.textContent = registering
      ? "Crear cuenta"
      : "Iniciar sesión";

    authModeButton.textContent = registering
      ? "¿Ya tienes cuenta? Iniciar sesión"
      : "¿No tienes cuenta? Crear una cuenta";

    authFeedback.textContent = "";
  }

  // Abrir el modal o cerrar la sesión.
  $("#loginButton").addEventListener("click", async () => {
    if (isRegistered()) {
      try {
        await logoutUser();

        $("#loginButton").textContent = "Acceder";

        authFeedback.textContent = "";

        console.info("Sesión cerrada correctamente.");

      } catch (error) {
        console.error("Error cerrando sesión:", error);

        alert(
          "No se ha podido cerrar la sesión. Inténtalo de nuevo."
        );
      }

      return;
    }

    authMode = "login";
    updateAuthMode();

    userPassword.value = "";

    openModal(authModal);
  });

  // Alternar entre registro e inicio de sesión.
  authModeButton.addEventListener("click", () => {
    authMode = authMode === "login"
      ? "register"
      : "login";

    updateAuthMode();
  });

  // Enviar los datos al backend.
  authForm.addEventListener("submit", async event => {
    event.preventDefault();

    authSubmitButton.disabled = true;

    authFeedback.textContent =
      "Conectando con Nexus Play...";

    try {
      let user;

      if (authMode === "register") {
        user = await registerUser({
          name: userName.value,
          email: userEmail.value,
          password: userPassword.value,
          consent: emailConsent.checked
        });
      } else {
        user = await loginUser({
          email: userEmail.value,
          password: userPassword.value
        });
      }

      $("#loginButton").textContent = "Cerrar sesión";

      authFeedback.textContent =
        `Bienvenido/a, ${user.name}.`;

      userPassword.value = "";

      window.setTimeout(() => {
        closeModal(authModal);
        authFeedback.textContent = "";
      }, 1200);

    } catch (error) {
      authFeedback.textContent = error.message;

    } finally {
      authSubmitButton.disabled = false;
    }
  });

  updateAuthMode();

  // --------------------------------------------------
  // CARRITO
  // --------------------------------------------------

  function updateCart() {
    const itemsContainer = $("#cartItems");
    itemsContainer.replaceChildren();

    const items = getCart();

    $("#cartCount").textContent = getCartCount();
    $("#cartTotal").textContent = formatPrice(getCartTotal());

    if (items.length === 0) {
      itemsContainer.textContent = "Tu carrito está vacío.";
    }

    items.forEach(item => {
      const row = document.createElement("div");
      row.className = "cart-row";

      const name = document.createElement("span");
      name.textContent = `${item.name} × ${item.quantity}`;

      const price = document.createElement("strong");
      price.textContent = formatPrice(item.price * item.quantity);

      const removeButton = document.createElement("button");
      removeButton.className = "remove-button";
      removeButton.textContent = "Eliminar";

      removeButton.addEventListener("click", () => {
        removeFromCart(item.id);
        updateCart();
      });

      row.append(name, price, removeButton);
      itemsContainer.appendChild(row);
    });

    $("#checkoutButton").disabled = items.length === 0;
  }

  $("#cartButton").addEventListener("click", () => {
    $("#checkoutFeedback").textContent = "";

    updateCart();
    openModal(cartModal);
  });

  // El botón de finalizar abre la pasarela ficticia.
  $("#checkoutButton").addEventListener("click", () => {
    const feedback = $("#checkoutFeedback");

    if (!isRegistered()) {
      feedback.textContent =
        "Primero inicia sesión con tu cuenta de Nexus Play.";

      return;
    }

    if (getCart().length === 0) {
      feedback.textContent = "Tu carrito está vacío.";
      return;
    }

    if (emailScheduled) {
      feedback.textContent =
        "La simulación de compra ya se ha completado en esta sesión.";

      return;
    }

    closeModal(cartModal);

    $("#paymentFeedback").textContent = "";

    openModal(paymentModal);
  });

  // --------------------------------------------------
  // PAGO FICTICIO Y AVISO DE PHISHING EDUCATIVO
  // --------------------------------------------------

  $("#demoPaymentForm").addEventListener("submit", event => {
    event.preventDefault();

    if (!isRegistered() || getCart().length === 0 || emailScheduled) {
      $("#paymentFeedback").textContent =
        "No hay una compra de demostración pendiente.";

      return;
    }

    const user = getCurrentUser();
    const total = getCartTotal();

    // No se leen los campos de tarjeta.
    // Los datos de la tarjeta son ficticios, estáticos y de solo lectura.

    clearCart();
    updateCart();

    emailScheduled = true;

    closeModal(paymentModal);

    // El aviso educativo aparece siempre tras la simulación.
    openModal(phishingModal);

    // El correo solo se programa si existe consentimiento.
    if (user.email_consent === true) {
      scheduleEducationalEmail(
        {
          ...user,
          consent: true
        },
        total
      )
        .then(() => {
          console.info(
            "Aviso educativo enviado al correo autorizado."
          );
        })
        .catch(error => {
          console.error(
            "Error en el correo educativo:",
            error
          );
        });
    }
  });

  // --------------------------------------------------
  // INFORMACIÓN EDUCATIVA
  // --------------------------------------------------

  function showEducation() {
    openModal(educationModal);
  }

  $("#educationButton").addEventListener("click", showEducation);
  $("#footerEducation").addEventListener("click", showEducation);

  // --------------------------------------------------
  // INICIALIZACIÓN
  // --------------------------------------------------

  updateCart();

  // Cargar los videojuegos desde PostgreSQL.
  loadProducts();

  // Recuperar una sesión anterior si existe.
  restoreSession()
    .then(user => {
      if (user) {
        $("#loginButton").textContent = "Cerrar sesión";

        console.info("Sesión de Nexus Play recuperada.");
      }
    })
    .catch(error => {
      console.error(
        "No se pudo recuperar la sesión:",
        error
      );
    });
});
