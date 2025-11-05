const express = require("express");
const auth = require("../middleware/auth");
const { topActiveGroups, postsPerMonth } = require("../controllers/analyticsController");

const router = express.Router();

router.get("/top-groups", auth, topActiveGroups);
router.get("/posts-per-month", auth, postsPerMonth);

module.exports = router;