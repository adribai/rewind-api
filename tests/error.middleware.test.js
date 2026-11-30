import { jest } from "@jest/globals";
import { errorHandler } from "../src/middlewares/error.middleware.js";

test("errorHandler: un ValidationError de Mongoose responde 400 con la lista de detalles", () => {
  const error = {
    name: "ValidationError",
    errors: {
      userEmail: { message: "El email no es válido" },
      userName: { message: "Path `userName` is required." },
    },
  };
  const res = { headersSent: false };
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);

  errorHandler(error, {}, res, jest.fn());

  expect(res.status).toHaveBeenCalledWith(400);
  expect(res.json).toHaveBeenCalledWith({
    error: "Datos no válidos",
    details: ["El email no es válido", "Path `userName` is required."],
  });
});
