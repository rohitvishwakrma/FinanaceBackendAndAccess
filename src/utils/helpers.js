const formatCurrency = (amount, currency = 'USD') => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount);
};

const formatDate = (date, format = 'short') => {
  const options = {
    short: { year: 'numeric', month: 'numeric', day: 'numeric' },
    long: { year: 'numeric', month: 'long', day: 'numeric' },
    full: { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' }
  };
  
  return new Date(date).toLocaleDateString('en-US', options[format] || options.short);
};

const getDateRange = (range, startDate = null, endDate = null) => {
  const now = new Date();
  const start = new Date();
  const end = new Date();
  
  switch(range) {
    case 'week':
      start.setDate(now.getDate() - 7);
      break;
    case 'month':
      start.setMonth(now.getMonth() - 1);
      break;
    case 'year':
      start.setFullYear(now.getFullYear() - 1);
      break;
    case 'custom':
      return {
        startDate: startDate ? new Date(startDate) : null,
        endDate: endDate ? new Date(endDate) : null
      };
    default:
      start.setMonth(now.getMonth() - 1);
  }
  
  return { startDate: start, endDate: now };
};

const paginate = (page = 1, limit = 50) => {
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const skip = (pageNum - 1) * limitNum;
  
  return {
    skip,
    limit: limitNum,
    page: pageNum
  };
};

const paginationMetadata = (total, page, limit) => {
  const totalPages = Math.ceil(total / limit);
  return {
    total,
    page: parseInt(page),
    limit: parseInt(limit),
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
    nextPage: page < totalPages ? page + 1 : null,
    prevPage: page > 1 ? page - 1 : null
  };
};

const isValidEmail = (email) => {
  const emailRegex = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/;
  return emailRegex.test(email);
};

const sanitizeObject = (obj) => {
  const sanitized = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined && value !== null && value !== '') {
      sanitized[key] = value;
    }
  }
  return sanitized;
};

const generateRandomId = (length = 8) => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

const calculatePercentage = (part, total) => {
  if (total === 0) return 0;
  return (part / total) * 100;
};

const groupBy = (array, key) => {
  return array.reduce((result, item) => {
    const groupKey = item[key];
    if (!result[groupKey]) {
      result[groupKey] = [];
    }
    result[groupKey].push(item);
    return result;
  }, {});
};

const deepClone = (obj) => {
  return JSON.parse(JSON.stringify(obj));
};

const sleep = (ms) => {
  return new Promise(resolve => setTimeout(resolve, ms));
};

const getErrorMessage = (error) => {
  if (typeof error === 'string') return error;
  if (error.message) return error.message;
  if (error.toString) return error.toString();
  return 'An unknown error occurred';
};

const maskSensitiveData = (data, type = 'email') => {
  if (!data) return '';
  
  switch(type) {
    case 'email':
      const [username, domain] = data.split('@');
      if (username.length <= 2) return data;
      return `${username[0]}${'*'.repeat(username.length - 2)}${username[username.length - 1]}@${domain}`;
    case 'phone':
      if (data.length <= 4) return data;
      return `${'*'.repeat(data.length - 4)}${data.slice(-4)}`;
    default:
      if (data.length <= 4) return data;
      return `${'*'.repeat(Math.min(data.length - 4, 8))}${data.slice(-4)}`;
  }
};

const isEmpty = (value) => {
  if (value === null || value === undefined) return true;
  if (typeof value === 'string') return value.trim().length === 0;
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === 'object') return Object.keys(value).length === 0;
  return false;
};

const truncateString = (str, length = 50, suffix = '...') => {
  if (!str) return '';
  if (str.length <= length) return str;
  return str.substring(0, length - suffix.length) + suffix;
};

const toQueryString = (params) => {
  const filtered = sanitizeObject(params);
  const queryParams = new URLSearchParams();
  for (const [key, value] of Object.entries(filtered)) {
    if (Array.isArray(value)) {
      value.forEach(v => queryParams.append(`${key}[]`, v));
    } else {
      queryParams.append(key, value);
    }
  }
  const queryString = queryParams.toString();
  return queryString ? `?${queryString}` : '';
};

const parseQueryString = (queryString) => {
  const params = {};
  const searchParams = new URLSearchParams(queryString);
  for (const [key, value] of searchParams.entries()) {
    if (key.endsWith('[]')) {
      const arrayKey = key.slice(0, -2);
      if (!params[arrayKey]) params[arrayKey] = [];
      params[arrayKey].push(value);
    } else {
      params[key] = value;
    }
  }
  return params;
};

const retryOperation = async (fn, maxRetries = 3, baseDelay = 1000) => {
  let lastError;
  
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (i < maxRetries - 1) {
        const delay = baseDelay * Math.pow(2, i);
        await sleep(delay);
      }
    }
  }
  
  throw lastError;
};

module.exports = {
  formatCurrency,
  formatDate,
  getDateRange,
  paginate,
  paginationMetadata,
  isValidEmail,
  sanitizeObject,
  generateRandomId,
  calculatePercentage,
  groupBy,
  deepClone,
  sleep,
  getErrorMessage,
  maskSensitiveData,
  isEmpty,
  truncateString,
  toQueryString,
  parseQueryString,
  retryOperation
};