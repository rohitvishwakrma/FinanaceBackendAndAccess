# Finance Data Processing and Access Control Backend

A comprehensive backend system for managing financial data with role-based access control, built with the MERN stack (MongoDB, Express.js, Node.js).

## Features

### ✅ Core Requirements Implemented

1. **User & Role Management**
   - Create and manage users with roles (viewer, analyst, admin)
   - Role-based access control
   - User status management (active/inactive)
   - JWT authentication

2. **Financial Records Management**
   - Full CRUD operations for financial transactions
   - Filter by date range, category, type
   - Support for income and expense types
   - Soft delete functionality

3. **Dashboard Analytics**
   - Total income, expenses, net balance
   - Category-wise breakdown
   - Monthly trends (6 months)
   - Recent transactions
   - Spending insights (top categories, daily averages)

4. **Access Control Logic**
   - **Viewer**: Can only view dashboard data and records
   - **Analyst**: Can view, create, update, delete records + access insights
   - **Admin**: Full system access including user management

5. **Validation & Error Handling**
   - Input validation using express-validator
   - Comprehensive error handling
   - Appropriate HTTP status codes
   - Protection against invalid operations

6. **Data Persistence**
   - MongoDB with Mongoose ODM
   - Proper schema design with relationships
   - Indexes for query optimization

### 🚀 Optional Enhancements

- JWT-based authentication
- Pagination for record listing
- Search and filtering support
- Soft delete functionality
- Audit logging for all actions
- API request logging (morgan)
- CORS enabled
- Environment configuration

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT + bcrypt
- **Validation**: express-validator
- **Logging**: morgan
- **Security**: bcryptjs, JWT

## Installation

### Prerequisites

- Node.js (v14 or higher)
- MongoDB (local or Atlas)

### Setup Steps

1. **Clone the repository**
```bash
git clone <repository-url>
cd finance-backend


## 2. **Install dependencies**
    npm install

3. ** Configure environment variables**
   cp .env.example .env
  # Edit .env with your configuration


4. ** Start MongoDB
  bash
  # Local MongoDB
  mongod
  # Or use MongoDB Atlas (update MONGODB_URI in .env)

5. ** Start the server**
  # Development mode with auto-reload
  npm run dev
  # Production mode
  npm start
  # Seed database with sample data
  npm run seed

## API Documentation
- **Authentication**
  Method  	Endpoint      	  | Description               |         	Access     |
  ____________________________|___________________________|______________________|
  POST	  /api/auth/register  |	Register new user	        |       Public         |
  POST	  /api/auth/login	    |  Login user	              |       Public         |
  GET	  /api/auth/me	        |Get current user	          |    Authenticated     |
______________________________|___________________________|______________________|

## User Management (Admin only for list/delete)
Method	   Endpoint	                 Description	              Access
_____________________________|___________________________|______________________|
GET	       /api/users	       |       Get all users	     |        Admin         |
GET	       /api/users/:id	   |       Get user by ID	     |        Admin/Owner   |
PUT	       /api/users/:id	   |       Update user	       |        Admin/Owner   |
POST	   /api/users	         |       Create user	       |        Admin         |
DELETE	    /api/users/:id	 |       Delete user	       |        Admin         |
_____________________________|___________________________|______________________|

## Financial Records
Method	   Endpoint	               Description	              Access
_____________________________|___________________________|______________________|
POST	     /api/records	     |       Create record       |        Analyst/Admin |
GET	       /api/records	     |       Get (paginated)     |    All authenticated |
PUT	       /api/records/:id	 |       Update record       |        Analyst/Admin |
GET	       /api/records/:id	 |       Get record by ID    |    All authenticated |
DELETE	    /api/records/:id |       Delete record       |        Analyst/Admin |
_____________________________|___________________________|______________________| 

## Query Parameters for GET /api/records:
 * startDate (YYYY-MM-DD) - Filter by start date
 * endDate (YYYY-MM-DD) - Filter by end date
 * type (income/expense) - Filter by type* 
 * categoryId - Filter by category
 * page (default: 1) - Page number*
 * imit (default: 50) - Items per page*

 ## Dashboard Categories
  Method	   Endpoint	               Description	              Access
_____________________________|___________________________|______________________|
POST	     /api/categories   |       Create category     |    Admin             |
GET         /api/categories  |      Get all categories   |    All authenticated |
PUT      /api/categories/:id |       	Update category    |    Admin             |
DELETE   /api/categories/:id |       Delete  category    |    Admin             |
_____________________________|___________________________|______________________|
## Query Parameters for GET /api/categories:
 * type (income/expense) - Filter by type

## Category Analytics
Method	   Endpoint	               Description	              Access
_____________________________|___________________________|______________________|
GET	   /api/dashboard/summary|     Get dashboard summary |     All authenticated|
GET	  /api/dashboard/insights|      Get spending insights|        Analyst/Admin |     
_____________________________|___________________________|______________________|

## Query Parameters for Dashboard:
* startDate (YYYY-MM-DD) - Filter by start date
* endDate (YYYY-MM-DD) - Filter by end date

## Role-Based Access Control (RBAC)


| Action            | Viewer     |     Analyst  | Admin  |
|-------------------|------------ --------------|--------|
| View dashboard    | ✅         | ✅          | ✅     |
| View records      | ✅         | ✅          | ✅     |
| Create records    | ❌         | ✅          | ✅     |
| Update records    | ❌         | ✅          | ✅     |
| Delete records    | ❌         | ✅          | ✅     |
| View insights     | ❌         | ✅          | ✅     |
| Manage categories | ❌         | ❌          | ✅     |
| Manage users      | ❌         | ❌          | ✅     |


## Testing with cURL Examples
   1. Register User
  ``` curl -X POST http://localhost:5000/api/auth/register \
    -H "Content-Type: application/json" \
    -d '{"name":"John Doe","email":"john@example.com","password":"password123","role":"viewer"}' ```
  2. Login User
    ```curl -X POST http://localhost:5000/api/auth/login \
    -H "Content-Type: application/json" \
    -d '{"email":"john@example.com","password":"password123"}'```

   3. Create Financial Record (Analyst/Admin)
      ```curl -X POST http://localhost:5000/api/records \
      -H "Authorization: Bearer YOUR_TOKEN" \
      -H "Content-Type: application/json" \
      -d '{"amount":500,"type":"expense","categoryId":"CATEGORY_ID","date":"2024-01-15","note":"Groceries"}'

    4. Get Dashboard Summary
        ```curl -X GET "http://localhost:5000/api/dashboard/summary?startDate=2024-01-01&endDate=2024-12-31" \
        -H "Authorization: Bearer YOUR_TOKEN" ```
  
    5. Get Records with Filters
        ``` curl -X GET "http://localhost:5000/api/records?type=expense&startDate=2024-01-01&page=1&limit=20" \
       -H "Authorization: Bearer YOUR_TOKEN" ```

    ## Database Schema
    1. User Collection
      1. _id (ObjectId, PK)
      2. name (String, required)
      3. email (String, unique, required)
      4. password (String, required, hidden)
      5. role (Enum: viewer/analyst/admin)
      6. status (Enum: active/inactive)
      7. createdAt (Date)
      8. lastLogin (Date)

    2. FinancialRecord Collection
      1. _id (ObjectId, PK)
      2. userId (ObjectId, ref: User)
      3. amount (Number, required)
      4. type (Enum: income/expense, required)
      5. categoryId (ObjectId, ref: Category)
      6. date (Date, required)
      7. note (String)
      8. isDeleted (Boolean, default: false)
      9. createdAt (Date)
      10. updatedAt (Date)

    3. Category Collection
      1. _id (ObjectId, PK)
      2. name (String, required)
      3. type (Enum: income/expense, required)
      4. isSystem (Boolean)
      5. description (String)

    4. AuditLog Collection
      1. _id (ObjectId, PK)
      2. userId (ObjectId, ref: User)
      3. action (String, required)
      4. timestamp (Date, default: Date.now)
      5. details (Mixed)    
      6. resource (Enum: USER/RECORD/CATEGORY/DASHBOARD
      7. resourceId (ObjectId)
      8. ipAddress, userAgent

  ## Project Structure
    finance-backend
      ├── src/
      │   ├── config/
      │   │   └── database.js
      │   ├── models/
      │   │   ├── User.js
      │   │   ├── FinancialRecord.js
      │   │   ├── Category.js
      │   │   └── AuditLog.js
      │   ├── middleware/
      │   │   ├── auth.js
      │   │   ├── roleCheck.js
      │   │   ├── validation.js
      │   │   └── errorHandler.js
      │   ├── controllers/
      │   │   ├── authController.js
      │   │   ├── userController.js
      │   │   ├── recordController.js
      │   │   ├── categoryController.js
      │   │   └── dashboardController.js
      │   ├── routes/
      │   │   ├── authRoutes.js
      │   │   ├── userRoutes.js
      │   │   ├── recordRoutes.js
      │   │   ├── categoryRoutes.js
      │   │   └── dashboardRoutes.js
      │   ├── services/
      │   │   ├── auditService.js
      │   │   └── analyticsService.js
      │   ├── utils/
      │   │   └── helpers.js
      │   └── app.js
      ├── .env
      ├── .gitignore
      ├── package.json
      └── README.md


## Assumptions & Trade-offs
  1. Authentication: Implemented JWT-based authentication for simplicity. In production, consider adding refresh tokens.
  2. Authorization: Role-based access control implemented at middleware level for clean separation of concerns.
  3. Soft Delete: Financial records use soft delete to maintain data integrity for reporting.
  4. Audit Logging: All CRUD operations are logged for compliance and debugging.
  5. agination: Default limit of 50 records per page to prevent overwhelming responses.
  6. Categories: System categories cannot be deleted to maintain data integrity.
  7. Data Validation: Server-side validation only; client-side validation would be added in production.
  8.Error Responses: Consistent error format with appropriate HTTP status codes.

 ## Security Features
  1.Password hashing with bcrypt 
  2. JWT tokens are used for stateless authentication.
  3. Protection against NoSQL injection (Mongoose)
  4. Input validation to prevent injection attacks.
  5. CORS enabled for secure cross-origin requests.
  6. API request logging for monitoring and debugging.


  ## Performance Optimizations
  1. Indexes on frequently queried fields (userId, date, type)    
  2.Pagination for large datasets
  3. Efficient aggregation pipelines for dashboard analytics.
  4. Aggregation pipelines for analytics
  5. Soft delete instead of hard delete to maintain data integrity
  