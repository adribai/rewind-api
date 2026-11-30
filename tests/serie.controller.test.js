import { jest } from "@jest/globals";

const mockSerieRepository = { create: jest.fn() };
jest.unstable_mockModule("../src/repositories/serie.repository.js", () => ({
  default: mockSerieRepository,
}));

const { default: serieController } = await import("../src/controllers/serie/serie.api.controller.js");

const mockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

test("serie.create: solo pasa al repositorio los campos permitidos (ignora available y _id)", async () => {
  mockSerieRepository.create.mockResolvedValue({ serieTitle: "Dark" });
  const req = {
    body: {
      serieTitle: "Dark",
      serieYear: 2017,
      available: false, // intento de colar un campo protegido
      _id: "123",       // idem
    },
  };
  const res = mockRes();

  await serieController.create(req, res);

  const sentToRepo = mockSerieRepository.create.mock.calls[0][0];
  expect(sentToRepo).not.toHaveProperty("available");
  expect(sentToRepo).not.toHaveProperty("_id");
  expect(sentToRepo.serieTitle).toBe("Dark");
  expect(res.status).toHaveBeenCalledWith(201);
});
