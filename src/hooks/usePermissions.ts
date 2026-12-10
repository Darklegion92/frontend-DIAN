import { useMemo } from 'react';
import { useAuth } from './useAuth';
import { UserRole } from '../services/authService';

interface PermissionConfig {
  companies: UserRole[];
  users: UserRole[];
  documents: UserRole[];
  profile: UserRole[];
}

const PERMISSIONS: PermissionConfig = {
  companies: [UserRole.ADMIN, UserRole.DEALER],
  users: [UserRole.ADMIN],
  documents: [UserRole.ADMIN, UserRole.DEALER, UserRole.USER],
  profile: [UserRole.ADMIN, UserRole.DEALER, UserRole.USER],
};

export const usePermissions = () => {
  const { user, isAuthenticated } = useAuth();

  return useMemo(() => {
    const userRole = user?.role;
    const isAdmin = isAuthenticated && userRole === UserRole.ADMIN;
    const isDealer = isAuthenticated && userRole === UserRole.DEALER;
    const isUser = isAuthenticated && userRole === UserRole.USER;

    return {
      canAccessCompanies: isAdmin || isDealer,
      canCreateCompany: isAdmin || isDealer,
      canEditCompany: isAdmin || isDealer,
      canAssignDealer: isAdmin,
      canSendExpirationReminder: isAdmin || isDealer,
      canRunBatchExpirationCheck: isAdmin,
      canAccessUsers: isAdmin,
      canAccessDocuments: true,
      canAccessProfile: true,
      isAdmin,
      isDealer,
      isUser,
      hasRole: (requiredRoles: UserRole[]) =>
        !!userRole && requiredRoles.includes(userRole),
      hasAccessTo: (module: keyof PermissionConfig) =>
        !!userRole && PERMISSIONS[module].includes(userRole),
    };
  }, [user, isAuthenticated]);
};

export default usePermissions;
