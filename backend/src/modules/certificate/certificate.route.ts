
import { Router } from "express";
import { checkAuth } from "../../middlewares/checkAuth.js";
import { authorize } from "../../middlewares/role.middleware.js";
import { CertificateController } from "./certificate.controller.js";

const router = Router();
router.get("/certificate-route-test", (req, res) => {
	res.json({ success: true, message: "Certificate router is responding" });
});
// Generate certificate (Student only)
router.post(
	"/courses/:courseId/certificates",
	checkAuth(),
	authorize("STUDENT"),
	CertificateController.generateCertificateController,
);

// Get logged-in student's certificates
router.get(
	"/certificates/my",
	checkAuth(),
	authorize("STUDENT"),
	CertificateController.getMyCertificatesController,
);

// Public certificate verification
router.get(
	"/certificates/verify/:verificationCode",
	CertificateController.verifyCertificateController,
);

export const CertificateRoutes = router;
