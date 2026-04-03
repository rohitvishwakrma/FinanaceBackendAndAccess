const FinancialRecord = require('../models/FinancialRecord');
const Category = require('../models/Category');

class AnalyticsService {
  static async getFinancialAnalytics(userId, dateRange = {}) {
    const matchQuery = {
      userId: userId,
      isDeleted: false
    };
    
    if (dateRange.startDate || dateRange.endDate) {
      matchQuery.date = {};
      if (dateRange.startDate) matchQuery.date.$gte = new Date(dateRange.startDate);
      if (dateRange.endDate) matchQuery.date.$lte = new Date(dateRange.endDate);
    }
    
    const metrics = await FinancialRecord.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: '$type',
          totalAmount: { $sum: '$amount' },
          averageAmount: { $avg: '$amount' },
          count: { $sum: 1 },
          maxAmount: { $max: '$amount' },
          minAmount: { $min: '$amount' }
        }
      }
    ]);
    
    const incomeData = metrics.find(m => m._id === 'income') || { totalAmount: 0, averageAmount: 0, count: 0, maxAmount: 0, minAmount: 0 };
    const expenseData = metrics.find(m => m._id === 'expense') || { totalAmount: 0, averageAmount: 0, count: 0, maxAmount: 0, minAmount: 0 };
    
    const monthlyTrends = await this.getMonthlyTrends(userId, matchQuery.date);
    const categoryAnalysis = await this.getCategoryAnalysis(userId, matchQuery);
    const cashFlow = await this.getCashFlowAnalysis(userId, matchQuery);
    
    const savingsRate = incomeData.totalAmount > 0 
      ? ((incomeData.totalAmount - expenseData.totalAmount) / incomeData.totalAmount) * 100 
      : 0;
    
    return {
      summary: {
        totalIncome: incomeData.totalAmount,
        totalExpense: expenseData.totalAmount,
        netBalance: incomeData.totalAmount - expenseData.totalAmount,
        savingsRate: savingsRate.toFixed(2),
        transactionCount: incomeData.count + expenseData.count,
        averageIncome: incomeData.averageAmount,
        averageExpense: expenseData.averageAmount,
        highestIncome: incomeData.maxAmount,
        highestExpense: expenseData.maxAmount,
        lowestIncome: incomeData.minAmount,
        lowestExpense: expenseData.minAmount
      },
      monthlyTrends,
      categoryAnalysis,
      cashFlow
    };
  }
  
  static async getMonthlyTrends(userId, dateFilter) {
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    
    const trends = await FinancialRecord.aggregate([
      {
        $match: {
          userId: userId,
          isDeleted: false,
          ...(dateFilter || { date: { $gte: sixMonthsAgo } })
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$date' },
            month: { $month: '$date' },
            type: '$type'
          },
          total: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      },
      {
        $group: {
          _id: {
            year: '$_id.year',
            month: '$_id.month'
          },
          income: {
            $sum: {
              $cond: [{ $eq: ['$_id.type', 'income'] }, '$total', 0]
            }
          },
          expense: {
            $sum: {
              $cond: [{ $eq: ['$_id.type', 'expense'] }, '$total', 0]
            }
          },
          incomeCount: {
            $sum: {
              $cond: [{ $eq: ['$_id.type', 'income'] }, '$count', 0]
            }
          },
          expenseCount: {
            $sum: {
              $cond: [{ $eq: ['$_id.type', 'expense'] }, '$count', 0]
            }
          }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);
    
    return trends.map(item => ({
      month: `${item._id.year}-${String(item._id.month).padStart(2, '0')}`,
      income: item.income,
      expense: item.expense,
      net: item.income - item.expense,
      incomeCount: item.incomeCount,
      expenseCount: item.expenseCount
    }));
  }
  
  static async getCategoryAnalysis(userId, matchQuery) {
    const categoryAnalysis = await FinancialRecord.aggregate([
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
            type: '$category.type'
          },
          total: { $sum: '$amount' },
          count: { $sum: 1 },
          average: { $avg: '$amount' }
        }
      },
      {
        $group: {
          _id: '$_id.type',
          categories: {
            $push: {
              name: '$_id.name',
              total: '$total',
              count: '$count',
              average: '$average',
              percentage: 0
            }
          },
          grandTotal: { $sum: '$total' }
        }
      }
    ]);
    
    const result = {};
    for (const item of categoryAnalysis) {
      const type = item._id;
      result[type] = item.categories.map(cat => ({
        ...cat,
        percentage: (cat.total / item.grandTotal) * 100
      })).sort((a, b) => b.total - a.total);
    }
    
    return result;
  }
  
  static async getCashFlowAnalysis(userId, matchQuery) {
    const cashFlow = await FinancialRecord.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$date' }
          },
          income: {
            $sum: {
              $cond: [{ $eq: ['$type', 'income'] }, '$amount', 0]
            }
          },
          expense: {
            $sum: {
              $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0]
            }
          }
        }
      },
      { $sort: { _id: 1 } }
    ]);
    
    let runningBalance = 0;
    const dailyFlow = cashFlow.map(day => {
      runningBalance += day.income - day.expense;
      return {
        date: day._id,
        income: day.income,
        expense: day.expense,
        net: day.income - day.expense,
        balance: runningBalance
      };
    });
    
    const bestDay = dailyFlow.reduce((best, day) => 
      day.net > best.net ? day : best, dailyFlow[0] || { net: -Infinity });
    
    const worstDay = dailyFlow.reduce((worst, day) => 
      day.net < worst.net ? day : worst, dailyFlow[0] || { net: Infinity });
    
    return {
      daily: dailyFlow,
      summary: {
        totalIncome: dailyFlow.reduce((sum, day) => sum + day.income, 0),
        totalExpense: dailyFlow.reduce((sum, day) => sum + day.expense, 0),
        averageDailyIncome: dailyFlow.reduce((sum, day) => sum + day.income, 0) / dailyFlow.length || 0,
        averageDailyExpense: dailyFlow.reduce((sum, day) => sum + day.expense, 0) / dailyFlow.length || 0,
        bestDay: bestDay,
        worstDay: worstDay,
        finalBalance: runningBalance
      }
    };
  }
  
  static async getYearOverYearComparison(userId, year) {
    const currentYear = year || new Date().getFullYear();
    const previousYear = currentYear - 1;
    
    const currentYearData = await FinancialRecord.aggregate([
      {
        $match: {
          userId: userId,
          isDeleted: false,
          date: {
            $gte: new Date(`${currentYear}-01-01`),
            $lte: new Date(`${currentYear}-12-31`)
          }
        }
      },
      {
        $group: {
          _id: '$type',
          total: { $sum: '$amount' }
        }
      }
    ]);
    
    const previousYearData = await FinancialRecord.aggregate([
      {
        $match: {
          userId: userId,
          isDeleted: false,
          date: {
            $gte: new Date(`${previousYear}-01-01`),
            $lte: new Date(`${previousYear}-12-31`)
          }
        }
      },
      {
        $group: {
          _id: '$type',
          total: { $sum: '$amount' }
        }
      }
    ]);
    
    const currentIncome = currentYearData.find(d => d._id === 'income')?.total || 0;
    const currentExpense = currentYearData.find(d => d._id === 'expense')?.total || 0;
    const previousIncome = previousYearData.find(d => d._id === 'income')?.total || 0;
    const previousExpense = previousYearData.find(d => d._id === 'expense')?.total || 0;
    
    return {
      year: currentYear,
      previousYear,
      income: {
        current: currentIncome,
        previous: previousIncome,
        change: currentIncome - previousIncome,
        changePercentage: previousIncome > 0 ? ((currentIncome - previousIncome) / previousIncome) * 100 : 0
      },
      expense: {
        current: currentExpense,
        previous: previousExpense,
        change: currentExpense - previousExpense,
        changePercentage: previousExpense > 0 ? ((currentExpense - previousExpense) / previousExpense) * 100 : 0
      },
      net: {
        current: currentIncome - currentExpense,
        previous: previousIncome - previousExpense,
        change: (currentIncome - currentExpense) - (previousIncome - previousExpense)
      }
    };
  }
  
  static async getSpendingHabits(userId) {
    const weekdaySpending = await FinancialRecord.aggregate([
      {
        $match: {
          userId: userId,
          isDeleted: false,
          type: 'expense'
        }
      },
      {
        $group: {
          _id: { $dayOfWeek: '$date' },
          total: { $sum: '$amount' },
          count: { $sum: 1 },
          average: { $avg: '$amount' }
        }
      },
      { $sort: { _id: 1 } }
    ]);
    
    const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const weekdayAnalysis = weekdaySpending.map(day => ({
      day: weekdays[day._id - 1],
      total: day.total,
      count: day.count,
      average: day.average
    }));
    
    const hourlySpending = await FinancialRecord.aggregate([
      {
        $match: {
          userId: userId,
          isDeleted: false,
          type: 'expense'
        }
      },
      {
        $group: {
          _id: { $hour: '$date' },
          total: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);
    
    const topMerchants = await FinancialRecord.aggregate([
      {
        $match: {
          userId: userId,
          isDeleted: false,
          type: 'expense',
          note: { $ne: null, $ne: '' }
        }
      },
      {
        $group: {
          _id: '$note',
          total: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      },
      { $sort: { total: -1 } },
      { $limit: 10 }
    ]);
    
    return {
      weekdaySpending: weekdayAnalysis,
      hourlySpending: hourlySpending.map(hour => ({
        hour: hour._id,
        total: hour.total,
        count: hour.count,
        average: hour.total / hour.count
      })),
      topMerchants
    };
  }
  
  static async getBudgetVsActual(userId, monthlyBudget) {
    const currentMonth = new Date();
    const startOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
    const endOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0);
    
    const actualSpending = await FinancialRecord.aggregate([
      {
        $match: {
          userId: userId,
          isDeleted: false,
          type: 'expense',
          date: { $gte: startOfMonth, $lte: endOfMonth }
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
          actual: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      }
    ]);
    
    const budgetComparison = [];
    for (const [category, budget] of Object.entries(monthlyBudget)) {
      const actual = actualSpending.find(a => a._id === category)?.actual || 0;
      const variance = actual - budget;
      const percentageUsed = budget > 0 ? (actual / budget) * 100 : 0;
      
      budgetComparison.push({
        category,
        budget,
        actual,
        variance,
        percentageUsed: percentageUsed.toFixed(2),
        status: percentageUsed > 100 ? 'over' : percentageUsed > 90 ? 'warning' : 'good'
      });
    }
    
    const totalBudget = Object.values(monthlyBudget).reduce((sum, b) => sum + b, 0);
    const totalActual = actualSpending.reduce((sum, a) => sum + a.actual, 0);
    
    return {
      month: currentMonth.toLocaleString('default', { month: 'long', year: 'numeric' }),
      summary: {
        totalBudget,
        totalActual,
        totalVariance: totalActual - totalBudget,
        totalPercentageUsed: totalBudget > 0 ? (totalActual / totalBudget) * 100 : 0
      },
      categories: budgetComparison
    };
  }
}

module.exports = AnalyticsService;