const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const { getMe, getTechnicians } = require("../controllers/userController");

const router = express.Router();

router.get("/me", authMiddleware, getMe);
router.get("/technicians", authMiddleware, authorizeRoles("admin"), getTechnicians);

module.exports = router;
