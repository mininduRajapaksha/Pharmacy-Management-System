import { badRequest } from '../errors.js';

const rolesFromRequest = (request) => String(request.user?.role || request.get('x-user-role') || '').toUpperCase();

export function requireRoles(...allowedRoles) {
  return (request, _response, next) => {
    const role = rolesFromRequest(request);
    if (!role) {
      const error = new Error('Authentication required. Provide a user role in the authenticated request.');
      error.status = 401;
      return next(error);
    }
    if (!allowedRoles.includes(role)) {
      const error = badRequest(`Role ${role} is not allowed to perform this action`);
      error.status = 403;
      return next(error);
    }
    request.authenticatedRole = role;
    return next();
  };
}

export function optionalRole(request) {
  return rolesFromRequest(request) || null;
}
