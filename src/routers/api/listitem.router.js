import {Router} from "express";
import listitemController from "../../controllers/listitem/listitem.api.controller.js";
import { isAuthenticated } from "../../middlewares/auth.middleware.js";

const router = Router();

// Toda la lista personal exige estar autenticado
router.use(isAuthenticated);

router.post("/", listitemController.create);
router.get("/", listitemController.getAll);
router.get("/:id", listitemController.getById);
router.patch("/:id", listitemController.modify); // cambiar el estado
router.delete("/:id", listitemController.remove);

export default router;