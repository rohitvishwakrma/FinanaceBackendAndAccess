const FinancialRecord = require('../models/FinancialRecord');
const Category = require('../models/Category');
const AuditLog = require('../models/AuditLog');

// Create record (Admin & Analyst)
const createRecord = async (req, res) => {
  try {
    // Verify category exists and matches type
    const category = await Category.findById(req.body.categoryId);
    if (!category) {
      return res.status(400).json({
        success: false,
        message: 'Invalid category'
      });
    }
    
    if (category.type !== req.body.type) {
      return res.status(400).json({
        success: false,
        message: `Category '${category.name}' is for ${category.type} transactions only`
      });
    }
    
    const record = await FinancialRecord.create({
      ...req.body,
      userId: req.user.id
    });
    
    await AuditLog.create({
      userId: req.user.id,
      action: 'CREATE',
      resource: 'RECORD',
      resourceId: record._id,
      details: { amount: record.amount, type: record.type }
    });
    
    res.status(201).json({
      success: true,
      record
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Get records (Viewer, Analyst, Admin)
const getRecords = async (req, res) => {
  try {
    const { startDate, endDate, type, categoryId, page = 1, limit = 50 } = req.query;
    
    let query = { userId: req.user.id, isDeleted: false };
    
    // Apply filters
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }
    
    if (type) query.type = type;
    if (categoryId) query.categoryId = categoryId;
    
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const records = await FinancialRecord.find(query)
      .populate('categoryId', 'name type')
      .sort({ date: -1, createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));
    
    const total = await FinancialRecord.countDocuments(query);
    
    await AuditLog.create({
      userId: req.user.id,
      action: 'READ',
      resource: 'RECORD',
      details: { filters: req.query, count: records.length }
    });
    
    res.status(200).json({
      success: true,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      records
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Get single record
const getRecord = async (req, res) => {
  try {
    const record = await FinancialRecord.findById(req.params.id)
      .populate('categoryId', 'name type');
    
    if (!record || record.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Record not found'
      });
    }
    
    // Check ownership
    if (record.userId.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this record'
      });
    }
    
    res.status(200).json({
      success: true,
      record
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Update record (Admin & Analyst)
const updateRecord = async (req, res) => {
  try {
    let record = await FinancialRecord.findById(req.params.id);
    
    if (!record || record.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Record not found'
      });
    }
    
    // Check ownership
    if (record.userId.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this record'
      });
    }
    
    // If category is being updated, verify it
    if (req.body.categoryId) {
      const category = await Category.findById(req.body.categoryId);
      if (!category) {
        return res.status(400).json({
          success: false,
          message: 'Invalid category'
        });
      }
      
      const type = req.body.type || record.type;
      if (category.type !== type) {
        return res.status(400).json({
          success: false,
          message: `Category '${category.name}' is for ${category.type} transactions only`
        });
      }
    }
    
    record = await FinancialRecord.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });
    
    await AuditLog.create({
      userId: req.user.id,
      action: 'UPDATE',
      resource: 'RECORD',
      resourceId: record._id,
      details: { updates: req.body }
    });
    
    res.status(200).json({
      success: true,
      record
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Delete record (Soft delete - Admin & Analyst)
const deleteRecord = async (req, res) => {
  try {
    const record = await FinancialRecord.findById(req.params.id);
    
    if (!record || record.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Record not found'
      });
    }
    
    // Check ownership
    if (record.userId.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this record'
      });
    }
    
    // Soft delete
    record.isDeleted = true;
    await record.save();
    
    await AuditLog.create({
      userId: req.user.id,
      action: 'DELETE',
      resource: 'RECORD',
      resourceId: record._id,
      details: { amount: record.amount, type: record.type }
    });
    
    res.status(200).json({
      success: true,
      message: 'Record deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

module.exports = { createRecord, getRecords, getRecord, updateRecord, deleteRecord };