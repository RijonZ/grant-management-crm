import { Router } from "express";
import { authController } from "../controllers/auth.controller.ts";
import { notificationController } from "../controllers/crm.controller.ts";
import { requireAuth } from "../middleware/auth.ts";

// Publike, përveç /me.
const auth = Router()
  .get("/options", authController.options)
  .post("/login", authController.login)
  .post("/register", authController.register)
  .post("/refresh", authController.refresh)
  .post("/logout", authController.logout)
  .get("/me", requireAuth, authController.me);

// Çdo rol sheh vetëm njoftimet e veta.
const notifications = Router()
  .get("/", notificationController.list)
  .post("/read", notificationController.markRead);

export const api = Router()
  .use("/auth", auth)
  .use("/notifications", requireAuth, notifications);
