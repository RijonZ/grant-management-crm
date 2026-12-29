import { Router } from "express";
import { authController } from "../controllers/auth.controller.ts";
import { businessController } from "../controllers/business.controller.ts";
import { dashboardController, grantController, notificationController, requestController, taskController } from "../controllers/crm.controller.ts";
import { clientController, partnerController } from "../controllers/portal.controller.ts";
import { ADMINS, STAFF } from "../domain/roles.ts";
import { requireAuth, requireRole } from "../middleware/auth.ts";

// Publike, përveç /me.
const auth = Router()
  .get("/options", authController.options)
  .post("/login", authController.login)
  .post("/register", authController.register)
  .post("/refresh", authController.refresh)
  .post("/logout", authController.logout)
  .get("/me", requireAuth, authController.me);

const crm = Router()
  .get("/dashboard", dashboardController.overview)
  .get("/today", dashboardController.today)
  .get("/staff", taskController.staff)
  .get("/pipeline", businessController.pipeline)
  .get("/businesses", businessController.search)
  .post("/businesses", businessController.create)
  .post("/businesses/import", requireRole(ADMINS), businessController.import)
  .get("/businesses/export", requireRole(ADMINS), businessController.export)
  .get("/businesses/:id", businessController.detail)
  .patch("/businesses/:id", businessController.update)
  .post("/businesses/:id/contacts", businessController.addContact)
  .post("/businesses/:id/activities", businessController.addActivity)
  .get("/businesses/:id/messages", businessController.messages)
  .post("/businesses/:id/messages", businessController.sendMessage)
  .get("/tasks", taskController.list)
  .post("/tasks", taskController.create)
  .patch("/tasks/:id", taskController.update)
  .get("/grants", grantController.list)
  .post("/grants", grantController.create)
  .post("/grants/preview", grantController.preview)
  .get("/grants/:id", grantController.detail)
  .put("/grants/:id", grantController.update)
  .put("/grants/:id/applications/:businessId", grantController.setApplication)
  .patch("/requests/:id", requestController.setStatus)
  .get("/partners", partnerController.list)
  .post("/partners", requireRole(ADMINS), partnerController.create);

// Çdo rol sheh vetëm njoftimet e veta.
const notifications = Router()
  .get("/", notificationController.list)
  .post("/read", notificationController.markRead);

const client = Router()
  .get("/overview", clientController.overview)
  .patch("/profile", clientController.updateProfile)
  .post("/contacts", clientController.addContact)
  .put("/contacts/:id", clientController.updateContact)
  .delete("/contacts/:id", clientController.removeContact)
  .get("/messages", clientController.messages)
  .post("/messages", clientController.sendMessage)
  .post("/grants/:id/interest", clientController.expressInterest)
  .post("/requests", clientController.requestService);

const partner = Router()
  .get("/overview", partnerController.overview)
  .post("/referrals", partnerController.refer);

export const api = Router()
  .use("/auth", auth)
  .get("/check", grantController.check)
  .use("/notifications", requireAuth, notifications)
  .use("/crm", requireAuth, requireRole(STAFF), crm)
  .use("/client", requireAuth, requireRole(["CLIENT"]), client)
  .use("/partner", requireAuth, requireRole(["PARTNER"]), partner);
