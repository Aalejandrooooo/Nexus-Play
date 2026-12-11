
const EMAILJS_PUBLIC_KEY = "TU_PUBLIC_KEY";
const EMAILJS_SERVICE_ID = "TU_SERVICE_ID";
const EMAILJS_TEMPLATE_ID = "TU_TEMPLATE_ID";

export function scheduleEducationalEmail(user, total) {
  if (!user || !user.email || !user.consent) {
    throw new Error("No existe consentimiento para enviar el aviso.");
  }

  // La página debe permanecer abierta durante estos diez minutos.
  return new Promise((resolve, reject) => {
    window.setTimeout(async () => {
      try {
        if (!window.emailjs) {
          throw new Error("La biblioteca de EmailJS no está disponible.");
        }

        if (
          EMAILJS_PUBLIC_KEY === "TU_PUBLIC_KEY" ||
          EMAILJS_SERVICE_ID === "TU_SERVICE_ID" ||
          EMAILJS_TEMPLATE_ID === "TU_TEMPLATE_ID"
        ) {
          throw new Error("Configura primero los identificadores de EmailJS.");
        }

        await window.emailjs.send(
          EMAILJS_SERVICE_ID,
          EMAILJS_TEMPLATE_ID,
          {
            to_email: user.email,
            user_name: user.name || "Participante",
            subject: "Aviso de tu simulación educativa",
            order_total: total.toFixed(2) + " €",
            message:
              "Has participado en una simulación educativa de ciberseguridad. " +
              "Nexus Play es una tienda ficticia. No se ha realizado ningún " +
              "cobro ni se han solicitado contraseñas o datos bancarios. " +
              "Recuerda verificar los dominios antes de iniciar sesión o comprar."
          },
          { publicKey: EMAILJS_PUBLIC_KEY }
        );

        resolve();
      } catch (error) {
        reject(error);
      }
    }, 10 * 60 * 1000);
  });
}
