import { Router } from "express";
import UserController from "../controllers/UserController";

const userController = new UserController();
const router = Router()

router
    .get("/", userController.getAll.bind(userController))
    .get("/:id", userController.getById.bind(userController))
    .post("/", userController.create.bind(userController))
    .patch("/:id", userController.update.bind(userController))
    .delete(
        "/:id", userController.delete.bind(userController)
    );

export { router as UserRoutes };