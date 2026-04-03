const express = require('express');
const {
  createCategory,
  getCategories,
  updateCategory,
  deleteCategory
} = require('../controllers/categoryController');
const { protect } = require('../middleware/auth');
const { isAdmin } = require('../middleware/roleCheck');
const { categoryValidation } = require('../middleware/validation');
const router = express.Router();

router.use(protect);

router.post('/', isAdmin, categoryValidation.create, createCategory);
router.get('/', getCategories);
router.put('/:id', isAdmin, categoryValidation.create, updateCategory);
router.delete('/:id', isAdmin, deleteCategory);

module.exports = router;