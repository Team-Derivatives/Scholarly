import { Router } from "express";
import { checkAuth } from "../../middlewares/checkAuth.js";
import { NotificationController } from "./notification.controller.js";

const router = Router();

router.use(checkAuth());

router.get("/", NotificationController.getMyNotifications);

// Must be before /:id/read
router.patch("/read-all", NotificationController.markAllAsRead);

router.patch("/:id/read", NotificationController.markAsRead);

router.delete("/:id", NotificationController.deleteNotification);

export const notificationRoutes = router;
export default notificationRoutes;