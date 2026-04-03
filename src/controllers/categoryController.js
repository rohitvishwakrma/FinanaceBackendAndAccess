const Category = require('../models/Category');
const AuditLog = require('../models/AuditLog');

// Create category (Admin only)
const createCategory = async (req, res) => {
  try {
    const category = await Category.create(req.body);
    
    await AuditLog.create({
      userId: req.user.id,
      action: 'CREATE',
      resource: 'CATEGORY',
      resourceId: category._id,
      details: { name: category.name, type: category.type }
    });
    
    res.status(201).json({
      success: true,
      category
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Get all categories
const getCategories = async (req, res) => {
  try {
    const { type } = req.query;
    let query = {};
    if (type) query.type = type;
    
    const categories = await Category.find(query).sort('name');
    
    res.status(200).json({
      success: true,
      count: categories.length,
      categories
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Update category (Admin only)
const updateCategory = async (req, res) => {
  try {
    const category = await Category.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    
    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }
    
    await AuditLog.create({
      userId: req.user.id,
      action: 'UPDATE',
      resource: 'CATEGORY',
      resourceId: category._id,
      details: { updates: req.body }
    });
    
    res.status(200).json({
      success: true,
      category
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Delete category (Admin only)
const deleteCategory = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);
    
    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }
    
    if (category.isSystem) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete system categories'
      });
    }
    
    await category.deleteOne();
    
    await AuditLog.create({
      userId: req.user.id,
      action: 'DELETE',
      resource: 'CATEGORY',
      resourceId: category._id,
      details: { name: category.name }
    });
    
    res.status(200).json({
      success: true,
      message: 'Category deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

module.exports = { createCategory, getCategories, updateCategory, deleteCategory };