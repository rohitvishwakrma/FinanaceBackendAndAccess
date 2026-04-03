const { body, validationResult } = require('express-validator');

const validateRequest = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array().map(err => ({
        field: err.param,
        message: err.msg
      }))
    });
  }
  next();
};

// User validation rules
const userValidation = {
  create: [
    body('name').trim().notEmpty().withMessage('Name is required').isLength({ min: 2, max: 50 }),
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('role').optional().isIn(['viewer', 'analyst', 'admin']),
    validateRequest
  ],
  update: [
    body('name').optional().trim().isLength({ min: 2, max: 50 }),
    body('email').optional().isEmail().normalizeEmail(),
    body('role').optional().isIn(['viewer', 'analyst', 'admin']),
    body('status').optional().isIn(['active', 'inactive']),
    validateRequest
  ]
};

// Financial record validation
const recordValidation = {
  create: [
    body('amount').isFloat({ min: 0.01, max: 999999999.99 }).withMessage('Valid amount is required'),
    body('type').isIn(['income', 'expense']).withMessage('Type must be income or expense'),
    body('categoryId').notEmpty().withMessage('Category ID is required'),
    body('date').optional().isISO8601().toDate(),
    body('note').optional().isLength({ max: 500 }),
    validateRequest
  ],
  update: [
    body('amount').optional().isFloat({ min: 0.01 }),
    body('type').optional().isIn(['income', 'expense']),
    body('categoryId').optional().notEmpty(),
    body('date').optional().isISO8601().toDate(),
    body('note').optional().isLength({ max: 500 }),
    validateRequest
  ]
};

// Category validation
const categoryValidation = {
  create: [
    body('name').trim().notEmpty().withMessage('Category name is required').isLength({ min: 2 }),
    body('type').isIn(['income', 'expense']).withMessage('Type must be income or expense'),
    validateRequest
  ]
};

module.exports = { userValidation, recordValidation, categoryValidation };