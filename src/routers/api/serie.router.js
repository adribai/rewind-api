import {Router} from "express";
import serieController from "../../controllers/serie/serie.api.controller.js";
import { isAuthenticated, isAdmin } from "../../middlewares/auth.middleware.js";

const router = Router();

// Cualquiera puede ver el catálogo
router.get("/", serieController.getAll);
router.get("/:id", serieController.getById);

// Solo el admin gestiona el catálogo
router.post("/", isAuthenticated, isAdmin, serieController.create);
router.put("/:id", isAuthenticated, isAdmin, serieController.update);
router.patch("/:id", isAuthenticated, isAdmin, serieController.modify);
router.delete("/:id", isAuthenticated, isAdmin, serieController.remove);

export default router;