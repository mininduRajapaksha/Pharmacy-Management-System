import { loginUser } from "../services/authService.js";

import {
  refreshCookieName,
  refreshCookieOptions,
} from "../config/authConfig.js";

// Login controller
export const loginController = async (req, res, next) => {
  try {
    const { identifier, password } = req.body;

    // Authenticate user
    const result = await loginUser({
      identifier,
      password,
    });

    // Set refresh token as HttpOnly cookie
    res.cookie(
      refreshCookieName,
      result.refreshToken,
      refreshCookieOptions
    );

    // Return access token and user details
    return res.status(200).json({
      success: true,
      message: "Login successful",
      data: {
        accessToken: result.accessToken,
        user: result.user,
      },
    });
  } catch (error) {
    next(error);
  }
};