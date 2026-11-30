import { HttpError } from "../utils/HttpError.js";

/** Responde 404 cuando ninguna ruta coincide. Va después de las rutas. */
const notFound = (req, res) => {
  res.status(404).json({ error: "Ruta no encontrada" });
};

/**
 * Manejador central de errores: convierte cualquier error en una respuesta JSON
 * con el código HTTP correcto. Va el último, después de las rutas y de notFound.
 * Express reconoce que es un manejador de errores porque tiene 4 parámetros.
 */
const errorHandler = (error, req, res, next) => {
  // Si ya se envió una respuesta, no se puede enviar otra
  if (res.headersSent) {
    return next(error);
  }

  // Errores nuestros: new HttpError(404, "...")
  if (error instanceof HttpError) {
    return res.status(error.status).json({ error: error.message });
  }

  // Mongoose: datos que no cumplen el esquema (required, enum, min...)
  if (error.name === "ValidationError") {
    const details = Object.values(error.errors).map((e) => e.message);
    return res.status(400).json({ error: "Datos no válidos", details });
  }

  // Mongoose: un valor con tipo incorrecto, por ejemplo un id mal formado
  if (error.name === "CastError") {
    return res.status(400).json({ error: `Valor no válido en "${error.path}"` });
  }

  // MongoDB: clave duplicada (email o nombre de usuario repetido)
  if (error.code === 11000) {
    const campo = Object.keys(error.keyPattern ?? {})[0] ?? "campo";
    return res.status(409).json({ error: `Ya existe un registro con ese valor en "${campo}"` });
  }

  // Cualquier otro error es nuestro: no se enseñan detalles al cliente
  console.error(error);
  res.status(500).json({ error: "Error interno del servidor" });
};

export { notFound, errorHandler };