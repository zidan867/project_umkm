import { Router } from "express";
import { deleteUser } from "../controllers/user.controller.ts";
import { authorizeRole } from "../middlewares/midlewareauthorizer.ts";
import { verifyToken } from "../middlewares/midlewarejwt.ts";

const router = Router();

router.delete("/users/:id", verifyToken, authorizeRole("admin"), deleteUser);

export default router;
