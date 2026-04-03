const express = require('express');
const {
  createRecord,
  getRecords,
  getRecord,
  updateRecord,
  deleteRecord
} = require('../controllers/recordController');
const { protect } = require('../middleware/auth');
const { isAnalystOrAdmin, isViewerOrHigher } = require('../middleware/roleCheck');
const { recordValidation } = require('../middleware/validation');
const router = express.Router();

router.use(protect);

router.post('/', isAnalystOrAdmin, recordValidation.create, createRecord);
router.get('/', isViewerOrHigher, getRecords);
router.get('/:id', isViewerOrHigher, getRecord);
router.put('/:id', isAnalystOrAdmin, recordValidation.update, updateRecord);
router.delete('/:id', isAnalystOrAdmin, deleteRecord);

module.exports = router;