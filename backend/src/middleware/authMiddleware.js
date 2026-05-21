import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '../config/auth.js';

/**
 * Express middleware to protect routes with JWT authentication
 */
export const authMiddleware = async (req, res, next) => {
  try {
    let token = null;

    // 1. Inspect Authorization Header (e.g. Bearer <token>)
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }
    // 2. Fallback to cookies if cookies parser is used
    else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access Denied: Authentication token is missing.'
      });
    }

    // Verify token signature
    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Inject user details in request context
    req.user = {
      id: decoded.id,
      name: decoded.name,
      email: decoded.email,
      role: decoded.role
    };

    next();
  } catch (err) {
    console.error('[Auth Middleware] Token validation failed:', err.message);
    return res.status(401).json({
      success: false,
      message: 'Access Denied: Invalid or expired token.'
    });
  }
};

/**
 * Express middleware to restrict routes to specified roles
 * @param {...string} allowedRoles - List of roles permitted (admin, waiter, kitchen, customer)
 */
export const roleMiddleware = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Access Denied: User is not authenticated.'
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden: Access restricted. Required roles: [${allowedRoles.join(', ')}]. Your role: '${req.user.role}'`
      });
    }

    next();
  };
};
