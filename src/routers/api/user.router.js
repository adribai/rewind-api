import {Router} from "express";
import userController from "../../controllers/user/user.api.controller.js";
import { isAuthenticated, isAdmin, isSelfOrAdmin } from "../../middlewares/auth.middleware.js";

const router = Router();

// Los usuarios se crean con POST /api/auth/register, no aquí
router.use(isAuthenticated);

router.get("/", isAdmin, userController.getAll);
router.get("/:id", isSelfOrAdmin, userController.getById);
router.patch("/:id", isSelfOrAdmin, userController.modify);
router.delete("/:id", isSelfOrAdmin, userController.remove);

export default router;