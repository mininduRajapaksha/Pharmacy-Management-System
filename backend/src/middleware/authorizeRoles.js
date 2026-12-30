const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    // Ensure the user has already been authenticated
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
        errors: [],
      });
    }

    // Get the authenticated user's role codes
    const userRoles = req.user.roles.map((role) => role.code);

    // Check whether the user has at least one permitted role
    const hasPermission = allowedRoles.some((role) =>
      userRoles.includes(role)
    );

    if (!hasPermission) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to access this resource.",
        errors: [],
      });
    }

    next();
  };
};

export default authorizeRoles;
