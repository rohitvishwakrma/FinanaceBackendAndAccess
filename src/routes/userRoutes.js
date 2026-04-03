const express = require('express');
const {
  getUsers,
  getUser,
  updateUser,
  deleteUser
} = require('../controllers/userController');
const { protect } = require('../middleware/auth');
const { isAdmin } = require('../middleware/roleCheck');
const { userValidation } = require('../middleware/validation');
const router = express.Router();

router.use(protect); // All routes require authentication

router.get('/', isAdmin, getUsers);
router.get('/:id', getUser);
router.put('/:id', userValidation.update, updateUser);
router.delete('/:id', isAdmin, deleteUser);

module.exports = router;