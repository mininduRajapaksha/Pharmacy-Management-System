const validateMiddleware = (schema, target = "body") => {
  return (req, res, next) => {
    const result = schema.safeParse(req[target]);

    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));

      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors,
      });
    }

    // Store validated data
    req[`validated${target.charAt(0).toUpperCase()}${target.slice(1)}`] =
      result.data;

    // Keep existing body-validation behaviour
    if (target === "body") {
      req.body = result.data;
    }

    next();
  };
};

export default validateMiddleware;
