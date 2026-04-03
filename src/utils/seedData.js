
const mongoose = require('mongoose');
const User = require('../models/User');
const Category = require('../models/Category');
const FinancialRecord = require('../models/FinancialRecord');
const connectDB = require('../config/database');
require('dotenv').config();

const seedDatabase = async () => {
  try {
    await connectDB();
    
    // Clear existing data
    await User.deleteMany({});
    await Category.deleteMany({});
    await FinancialRecord.deleteMany({});
    
    // Create categories
    const incomeCategories = [
      { name: 'Salary', type: 'income', isSystem: true },
      { name: 'Freelance', type: 'income', isSystem: false },
      { name: 'Investments', type: 'income', isSystem: false },
      { name: 'Gifts', type: 'income', isSystem: false }
    ];
    
    const expenseCategories = [
      { name: 'Housing', type: 'expense', isSystem: true },
      { name: 'Transportation', type: 'expense', isSystem: true },
      { name: 'Food & Dining', type: 'expense', isSystem: true },
      { name: 'Utilities', type: 'expense', isSystem: true },
      { name: 'Healthcare', type: 'expense', isSystem: false },
      { name: 'Entertainment', type: 'expense', isSystem: false },
      { name: 'Shopping', type: 'expense', isSystem: false }
    ];
    
    const allCategories = [...incomeCategories, ...expenseCategories];
    const createdCategories = await Category.insertMany(allCategories);
    
    // Create users
    const users = await User.insertMany([
      {
        name: 'Admin User',
        email: 'admin@example.com',
        password: 'admin123',
        role: 'admin',
        status: 'active'
      },
      {
        name: 'Analyst User',
        email: 'analyst@example.com',
        password: 'analyst123',
        role: 'analyst',
        status: 'active'
      },
      {
        name: 'Viewer User',
        email: 'viewer@example.com',
        password: 'viewer123',
        role: 'viewer',
        status: 'active'
      }
    ]);
    
    // Create sample financial records
    const records = [];
    const startDate = new Date('2024-01-01');
    const endDate = new Date();
    
    for (let i = 0; i < 50; i++) {
      const user = users[Math.floor(Math.random() * users.length)];
      const category = createdCategories[Math.floor(Math.random() * createdCategories.length)];
      const randomDate = new Date(startDate.getTime() + Math.random() * (endDate.getTime() - startDate.getTime()));
      const amount = Math.random() * 1000 + 10;
      
      records.push({
        userId: user._id,
        categoryId: category._id,
        amount: Math.round(amount * 100) / 100,
        type: category.type,
        date: randomDate,
        note: `Sample ${category.type} transaction`,
        isDeleted: false
      });
    }
    
    await FinancialRecord.insertMany(records);
    
    console.log('Database seeded successfully!');
    console.log(`Created ${users.length} users`);
    console.log(`Created ${createdCategories.length} categories`);
    console.log(`Created ${records.length} financial records`);
    console.log('\nTest Accounts:');
    console.log('Admin: admin@example.com / admin123');
    console.log('Analyst: analyst@example.com / analyst123');
    console.log('Viewer: viewer@example.com / viewer123');
    
    process.exit(0);
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  }
};

seedDatabase();