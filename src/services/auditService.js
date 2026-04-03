const AuditLog = require('../models/AuditLog');

class AuditService {
  static async logAction({ userId, action, resource, resourceId, details, ipAddress, userAgent }) {
    try {
      const auditLog = await AuditLog.create({
        userId,
        action,
        resource,
        resourceId,
        details,
        ipAddress,
        userAgent,
        timestamp: new Date()
      });
      return auditLog;
    } catch (error) {
      console.error('Failed to create audit log:', error);
      return null;
    }
  }
  
  static async getUserLogs(userId, filters = {}) {
    const { action, resource, startDate, endDate, page = 1, limit = 50 } = filters;
    
    const query = { userId };
    
    if (action) query.action = action;
    if (resource) query.resource = resource;
    if (startDate || endDate) {
      query.timestamp = {};
      if (startDate) query.timestamp.$gte = new Date(startDate);
      if (endDate) query.timestamp.$lte = new Date(endDate);
    }
    
    const skip = (page - 1) * limit;
    
    const [logs, total] = await Promise.all([
      AuditLog.find(query)
        .sort({ timestamp: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      AuditLog.countDocuments(query)
    ]);
    
    return {
      logs,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / limit)
      }
    };
  }
  
  static async getSystemLogs(filters = {}) {
    const { userId, action, resource, startDate, endDate, page = 1, limit = 50 } = filters;
    
    const query = {};
    
    if (userId) query.userId = userId;
    if (action) query.action = action;
    if (resource) query.resource = resource;
    if (startDate || endDate) {
      query.timestamp = {};
      if (startDate) query.timestamp.$gte = new Date(startDate);
      if (endDate) query.timestamp.$lte = new Date(endDate);
    }
    
    const skip = (page - 1) * limit;
    
    const [logs, total] = await Promise.all([
      AuditLog.find(query)
        .populate('userId', 'name email')
        .sort({ timestamp: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      AuditLog.countDocuments(query)
    ]);
    
    return {
      logs,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / limit)
      }
    };
  }
  
  static async getUserActivitySummary(userId, days = 30) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    
    const summary = await AuditLog.aggregate([
      {
        $match: {
          userId: userId,
          timestamp: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: {
            action: '$action',
            resource: '$resource'
          },
          count: { $sum: 1 }
        }
      },
      {
        $group: {
          _id: '$_id.resource',
          actions: {
            $push: {
              action: '$_id.action',
              count: '$count'
            }
          },
          totalActions: { $sum: '$count' }
        }
      }
    ]);
    
    const totalLogins = await AuditLog.countDocuments({
      userId,
      action: 'LOGIN',
      timestamp: { $gte: startDate }
    });
    
    return {
      summary,
      totalLogins,
      periodDays: days,
      lastUpdated: new Date()
    };
  }
  
  static async cleanOldLogs(retentionDays = 90) {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - retentionDays);
    
    const result = await AuditLog.deleteMany({
      timestamp: { $lt: cutoffDate }
    });
    
    return result.deletedCount;
  }
  
  static async logBulkActions(actions) {
    try {
      const logs = await AuditLog.insertMany(actions);
      return logs;
    } catch (error) {
      console.error('Failed to create bulk audit logs:', error);
      return [];
    }
  }
  
  static async getFrequentActions(userId, limit = 5) {
    const frequentActions = await AuditLog.aggregate([
      {
        $match: { userId: userId }
      },
      {
        $group: {
          _id: {
            action: '$action',
            resource: '$resource'
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } },
      { $limit: limit }
    ]);
    
    return frequentActions;
  }
}

module.exports = AuditService;