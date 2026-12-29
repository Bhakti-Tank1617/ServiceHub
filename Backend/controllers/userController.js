const User = require("../models/User");

const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select(
      "_id name email role createdAt"
    );
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }
    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch profile",
    });
  }
};

const getTechnicians = async (req, res) => {
  try {
    const technicians = await User.find({ role: "technician" })
      .select("_id name email")
      .sort({ name: 1 });

    res.status(200).json({
      success: true,
      count: technicians.length,
      data: technicians,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch technicians",
    });
  }
};

module.exports = {
  getMe,
  getTechnicians,
};
