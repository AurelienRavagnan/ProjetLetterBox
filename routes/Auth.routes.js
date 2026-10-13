const express = require("express");
const router = express.Router();
const authController = require("../controllers/Auth.controller");

router.post("/login", authController.login.bind(authController));
router.post("/register", authController.register.bind(authController));
router.post("/check-email", authController.checkEmail.bind(authController));
router.post("/reset-password", authController.resetPassword.bind(authController));
router.post("/logout", authController.logout.bind(authController));

module.exports = router;