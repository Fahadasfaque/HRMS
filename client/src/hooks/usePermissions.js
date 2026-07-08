import { useAuth } from '../context/AuthContext';

// Client-side mirror of the server permissions matrix
const permissions = {
  Admin: {
    employees: ['create', 'read', 'update', 'delete'],
    departments: ['create', 'read', 'update', 'delete'],
    positions: ['create', 'read', 'update', 'delete', 'assign'],
    attendance: ['create', 'read', 'update', 'delete', 'report'],
    leaves: ['create', 'read', 'update', 'delete', 'approve', 'create_own', 'read_own'],
    payroll: ['create', 'read', 'update', 'delete', 'generate', 'read_own'],
    ai: ['chat', 'summary'],
  },
  Manager: {
    employees: ['read', 'update_team_profile'],
    departments: ['read'],
    positions: ['read'],
    attendance: ['read', 'report'],
    leaves: ['read', 'approve', 'create_own', 'read_own'],
    payroll: ['read'],
    ai: ['chat', 'summary'],
  },
  Employee: {
    employees: ['read_own', 'update_own_profile'],
    departments: ['read_own'],
    positions: [],
    attendance: ['read_own', 'check_in_out'],
    leaves: ['create_own', 'read_own'],
    payroll: ['read_own'],
    ai: ['chat'],
  },
};

/**
 * Custom hook to verify role actions on the frontend.
 */
export const usePermissions = () => {
  const { user } = useAuth();

  const hasPermission = (resource, action) => {
    if (!user || !user.role) return false;
    const role = user.role;
    
    const allowedActions = permissions[role]?.[resource] || [];

    // Direct permission match
    if (allowedActions.includes(action)) return true;

    // Check scoped permissions (own level)
    if (allowedActions.includes(`${action}_own`)) return true;
    if (allowedActions.includes(`${action}_own_profile`)) return true;

    // Check team scoped updates
    if (action === 'update' && allowedActions.includes('update_team_profile')) return true;

    return false;
  };

  const isRole = (roleToCheck) => {
    return user?.role === roleToCheck;
  };

  return { hasPermission, isRole, role: user?.role };
};

export default usePermissions;
