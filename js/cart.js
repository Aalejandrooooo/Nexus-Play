
let cart = [];

export function addToCart(product) {
  const existing = cart.find(item => item.id === product.id);

  if (existing) {
    existing.quantity += 1;
  } else {
    cart.push({ ...product, quantity: 1 });
  }

  return getCart();
}

export function removeFromCart(productId) {
  cart = cart.filter(item => item.id !== Number(productId));
  return getCart();
}

export function getCart() {
  return cart.map(item => ({ ...item }));
}

export function getCartCount() {
  return cart.reduce((sum, item) => sum + item.quantity, 0);
}

export function getCartTotal() {
  return cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
}

export function clearCart() {
  cart = [];
}

export function formatPrice(price) {
  return new Intl.NumberFormat("es-ES", {
    style: "currency",
    currency: "EUR"
  }).format(price);
}
