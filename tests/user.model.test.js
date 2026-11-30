import User from "../src/models/user.model.js";

test("User.toJSON: nunca devuelve la contraseña ni __v", () => {
  const user = new User({
    userName: "adri",
    userEmail: "ADRI@Test.com",
    userPassword: "hash-secreto",
  });

  const json = user.toJSON();

  expect(json).not.toHaveProperty("userPassword");
  expect(json).not.toHaveProperty("__v");
  expect(json.userEmail).toBe("adri@test.com"); // además se guarda en minúsculas
});
