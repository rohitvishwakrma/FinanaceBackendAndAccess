const express = require('express');
const { getDashboardSummary, getSpendingInsights } = require('../controllers/dashboardController');
const { protect } = require('../middleware/auth');
const { isViewerOrHigher, isAnalystOrAdmin } = require('../middleware/roleCheck');
const router = express.Router();

router.use(protect);

router.get('/summary', isViewerOrHigher, getDashboardSummary);
router.get('/insights', isAnalystOrAdmin, getSpendingInsights);

module.exports = router;