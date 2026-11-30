import { jest } from "@jest/globals";
import mongoose from "mongoose";

const mockListitemRepository = { getByUserAndSerie: jest.fn(), create: jest.fn() };
const mockSerieRepository = { getById: jest.fn() };
jest.unstable_mockModule("../src/repositories/listitem.repositoy.js", () => ({
  default: mockListitemRepository,
}));
jest.unstable_mockModule("../src/repositories/serie.repository.js", () => ({
  default: mockSerieRepository,
}));

const { default: listitemController } = await import("../src/controllers/listitem/listitem.api.controller.js");

test("listitem.create: si la serie ya está en la lista del usuario lanza un 409 y no crea nada", async () => {
  const serieId = new mongoose.Types.ObjectId().toString();
  mockSerieRepository.getById.mockResolvedValue({ _id: serieId, available: true });
  mockListitemRepository.getByUserAndSerie.mockResolvedValue({ _id: "ya-existe" });
  const req = { body: { serie: serieId, listStatus: "pending" }, user: { _id: "user-1" } };

  await expect(listitemController.create(req, {})).rejects.toMatchObject({
    status: 409,
    message: "La serie ya está en tu lista",
  });
  expect(mockListitemRepository.create).not.toHaveBeenCalled();
});
