const roleCheck = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }
    
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Role '${req.user.role}' is not authorized to access this resource`
      });
    }
    
    next();
  };
};

// Specific role helpers
const isAdmin = roleCheck('admin');
const isAnalystOrAdmin = roleCheck('analyst', 'admin');
const isViewerOrHigher = roleCheck('viewer', 'analyst', 'admin');

module.exports = { roleCheck, isAdmin, isAnalystOrAdmin, isViewerOrHigher };