const express = require("express");
const {createCustomer ,
     getCustomers,
     getCustomerById,
      updateCustomer,
      deleteCustomer
} = require("../controllers/customerController")

const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/",createCustomer);
router.get("/", authMiddleware,getCustomers);
router.get("/:id", getCustomerById);
router.patch("/:id", updateCustomer);
router.delete("/:id", deleteCustomer);

module.exports = router;