const FinancialRecord = require('../models/FinancialRecord');
const Category = require('../models/Category');
const AuditLog = require('../models/AuditLog');

// Get dashboard summary
const getDashboardSummary = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const userId = req.user.id;
    
    let dateFilter = {};
    if (startDate || endDate) {
      dateFilter.date = {};
      if (startDate) dateFilter.date.$gte = new Date(startDate);
      if (endDate) dateFilter.date.$lte = new Date(endDate);
    }
    
    const matchQuery = {
      userId: userId,
      isDeleted: false,
      ...dateFilter
    };
    
    // Get totals
    const totals = await FinancialRecord.aggregate([
      { $match: matchQuery },
      { 
        $group: {
          _id: '$type',
          total: { $sum: '$amount' }
        }
      }
    ]);
    
    let totalIncome = 0;
    let totalExpense = 0;
    
    totals.forEach(item => {
      if (item._id === 'income') totalIncome = item.total;
      if (item._id === 'expense') totalExpense = item.total;
    });
    
    const netBalance = totalIncome - totalExpense;
    
    // Category wise totals
    const categoryTotals = await FinancialRecord.aggregate([
      { $match: matchQuery },
      {
        $lookup: {
          from: 'categories',
          localField: 'categoryId',
          foreignField: '_id',
          as: 'category'
        }
      },
      { $unwind: '$category' },
      {
        $group: {
          _id: {
            categoryId: '$categoryId',
            name: '$category.name',
            type: '$type'
          },
          total: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      },
      { $sort: { total: -1 } }
    ]);
    
    // Monthly trends (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    
    const monthlyTrends = await FinancialRecord.aggregate([
      {
        $match: {
          userId: userId,
          isDeleted: false,
          date: { $gte: sixMonthsAgo }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$date' },
            month: { $month: '$date' },
            type: '$type'
          },
          total: { $sum: '$amount' }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);
    
    // Recent transactions (last 10)
    const recentTransactions = await FinancialRecord.find(matchQuery)
      .populate('categoryId', 'name type')
      .sort({ date: -1, createdAt: -1 })
      .limit(10);
    
    await AuditLog.create({
      userId: req.user.id,
      action: 'READ',
      resource: 'DASHBOARD',
      details: { startDate, endDate }
    });
    
    res.status(200).json({
      success: true,
      summary: {
        totalIncome,
        totalExpense,
        netBalance,
        transactionCount: recentTransactions.length
      },
      categoryBreakdown: categoryTotals,
      monthlyTrends,
      recentTransactions
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Get spending insights (Analyst & Admin)
const getSpendingInsights = async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Top spending categories
    const topSpending = await FinancialRecord.aggregate([
      {
        $match: {
          userId: userId,
          isDeleted: false,
          type: 'expense',
          date: { $gte: new Date(new Date().setMonth(new Date().getMonth() - 3)) }
        }
      },
      {
        $lookup: {
          from: 'categories',
          localField: 'categoryId',
          foreignField: '_id',
          as: 'category'
        }
      },
      { $unwind: '$category' },
      {
        $group: {
          _id: '$category.name',
          total: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      },
      { $sort: { total: -1 } },
      { $limit: 5 }
    ]);
    
    // Average daily spending
    const dailyAverage = await FinancialRecord.aggregate([
      {
        $match: {
          userId: userId,
          isDeleted: false,
          type: 'expense',
          date: { $gte: new Date(new Date().setMonth(new Date().getMonth() - 1)) }
        }
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
          dailyTotal: { $sum: '$amount' }
        }
      },
      {
        $group: {
          _id: null,
          averageDailySpending: { $avg: '$dailyTotal' },
          maxDailySpending: { $max: '$dailyTotal' }
        }
      }
    ]);
    
    res.status(200).json({
      success: true,
      insights: {
        topSpendingCategories: topSpending,
        averageDailySpending: dailyAverage[0]?.averageDailySpending || 0,
        maxDailySpending: dailyAverage[0]?.maxDailySpending || 0
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

module.exports = { getDashboardSummary, getSpendingInsights };