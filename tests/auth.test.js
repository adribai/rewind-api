import { jest } from "@jest/globals";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

// env.js lanza un error si faltan estas variables, así que se definen antes de importar nada del proyecto
process.env.JWT_SECRET = "secreto-de-test";
process.env.MONGO_HOST = "localhost";
process.env.MONGO_PORT = "27017";
process.env.MONGO_USER = "test";
process.env.MONGO_PASSWORD = "test";
process.env.MONGO_DB = "test";

// En ESM los mocks se registran con unstable_mockModule ANTES del import dinámico
const mockUserRepository = { getByEmail: jest.fn(), create: jest.fn(), getById: jest.fn() };
jest.unstable_mockModule("../src/repositories/user.repository.js", () => ({
  default: mockUserRepository,
}));

const { isAuthenticated, isSelfOrAdmin } = await import("../src/middlewares/auth.middleware.js");
const { errorHandler } = await import("../src/middlewares/error.middleware.js");
const { default: authController } = await import("../src/controllers/auth/auth.api.controller.js");

// Helper: un res falso de Express, con métodos encadenables
const mockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  res.cookie = jest.fn().mockReturnValue(res);
  return res;
};

describe("auth.middleware", () => {
  test("isAuthenticated: sin token responde con un HttpError 401", () => {
    const req = { headers: {}, cookies: {} };
    const next = jest.fn();

    isAuthenticated(req, mockRes(), next);

    const error = next.mock.calls[0][0];
    expect(error.status).toBe(401);
    expect(error.message).toBe("No hay token de autenticación");
  });

  test("isAuthenticated: con un token Bearer válido rellena req.user y continúa", () => {
    const token = jwt.sign(
      { _id: "abc123", userRole: "user", userName: "adri" },
      process.env.JWT_SECRET
    );
    const req = { headers: { authorization: `Bearer ${token}` } };
    const next = jest.fn();

    isAuthenticated(req, mockRes(), next);

    expect(req.user).toEqual({ _id: "abc123", role: "user", username: "adri" });
    expect(next).toHaveBeenCalledWith(); // sin argumentos = sin error
  });

  test("isSelfOrAdmin: un usuario normal no puede acceder al :id de otro usuario (403)", () => {
    const req = { user: { _id: "abc123", role: "user" }, params: { id: "otro-id" } };
    const next = jest.fn();

    isSelfOrAdmin(req, mockRes(), next);

    expect(next.mock.calls[0][0].status).toBe(403);
  });
});

describe("error.middleware", () => {
  test("errorHandler: una clave duplicada de MongoDB (11000) responde 409 indicando el campo", () => {
    const error = { code: 11000, keyPattern: { userEmail: 1 } };
    const res = mockRes();

    errorHandler(error, {}, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith({
      error: 'Ya existe un registro con ese valor en "userEmail"',
    });
  });
});

describe("auth.api.controller", () => {
  test("login: con credenciales correctas guarda la cookie y devuelve un token válido", async () => {
    const hashed = await bcrypt.hash("password123", 4);
    mockUserRepository.getByEmail.mockResolvedValue({
      _id: { toString: () => "user-id-1" },
      userName: "adri",
      userRole: "user",
      userPassword: hashed,
    });
    const req = { body: { email: "adri@test.com", password: "password123" } };
    const res = mockRes();

    await authController.login(req, res);

    // La cookie se crea con el token y es httpOnly
    expect(res.cookie).toHaveBeenCalledWith(
      "token",
      expect.any(String),
      expect.objectContaining({ httpOnly: true })
    );
    // El token de la respuesta se puede verificar y contiene los datos del usuario
    const { token } = res.json.mock.calls[0][0].data;
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    expect(payload).toMatchObject({ _id: "user-id-1", userRole: "user", userName: "adri" });
  });
});
