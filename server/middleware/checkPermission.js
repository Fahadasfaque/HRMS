const permissions = require('../config/permissions');

/**
 * Express middleware to verify user permissions.
 * @param {string} resource - The resource name (e.g. 'employees', 'leaves')
 * @param {string} action - The action type (e.g. 'read', 'create', 'approve')
 */
const checkPermission = (resource, action) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Not authenticated' });
    }

    const role = req.user.role;
    const allowedActions = permissions[role]?.[resource] || [];

    // 1. Direct match check (e.g., 'read', 'create')
    if (allowedActions.includes(action)) {
      req.permissionScope = 'global';
      return next();
    }

    // 2. Profile update scoped check for Managers on their team
    if (action === 'update' && allowedActions.includes('update_team_profile')) {
      req.permissionScope = 'team';
      return next();
    }

    // 3. Team check permission for Manager (e.g., reading team list)
    if (action === 'read' && allowedActions.includes('read_team')) {
      req.permissionScope = 'team';
      return next();
    }

    // 4. "Own" actions checking (e.g., Employee reading own payslip or applying for leave)
    const ownAction = `${action}_own`;
    const ownProfile = `${action}_own_profile`;
    
    if (allowedActions.includes(ownAction)) {
      req.permissionScope = 'own';
      return next();
    }

    if (allowedActions.includes(ownProfile)) {
      req.permissionScope = 'own';
      return next();
    }

    // 5. Forbidden
    return res.status(403).json({
      message: `Forbidden: Role '${role}' does not have permission to '${action}' on '${resource}'`,
    });
  };
};

module.exports = checkPermission;
