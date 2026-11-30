import { jest } from "@jest/globals";
import mongoose from "mongoose";

const mockUserRepository = { modify: jest.fn() };
jest.unstable_mockModule("../src/repositories/user.repository.js", () => ({
  default: mockUserRepository,
}));

const { default: userController } = await import("../src/controllers/user/user.api.controller.js");

test("user.modify: un usuario normal no puede cambiarse el rol a admin (403)", async () => {
  const id = new mongoose.Types.ObjectId().toString();
  const req = {
    params: { id },
    body: { userRole: "admin" },
    user: { _id: id, role: "user" }, // edita su propio perfil, pero no es admin
  };

  await expect(userController.modify(req, {})).rejects.toMatchObject({
    status: 403,
    message: "Solo un admin puede cambiar el rol",
  });
  expect(mockUserRepository.modify).not.toHaveBeenCalled();
});
