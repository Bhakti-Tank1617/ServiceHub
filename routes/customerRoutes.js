const express = require("express");
const {createCustomer ,
     getCustomers,
     getCustomerById,
      updateCustomer,
      deleteCustomer
} = require("../controllers/customerController")

const authMiddleware = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const router = express.Router();

router.post("/", authMiddleware , createCustomer);
router.get("/", authMiddleware,getCustomers);
router.get("/:id", authMiddleware , getCustomerById);
router.patch("/:id", authMiddleware ,  updateCustomer);
router.delete("/:id", authMiddleware, authorizeRoles("admin"), deleteCustomer);
module.exports = router;