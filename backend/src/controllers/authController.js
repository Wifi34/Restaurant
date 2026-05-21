import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db from '../config/db.js';
import { JWT_SECRET } from '../config/auth.js';
import { AppError } from '../middleware/errorMiddleware.js';

/**
 * Signs a JWT token containing core user meta
 */
const signToken = (user) => {
  return jwt.sign(
    { id: user.id, name: user.name, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
};

/**
 * Handle user registration (Customer or Staff)
 */
export const register = async (req, res, next) => {
  try {
      console.log('REGISTER BODY:', req.body);

    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
      return next(new AppError('Please provide name, email, and password.', 400));
    }

    // Default role to customer if not specified or not an admin creating staff
    const userRole = role || 'customer';
    if (!['admin', 'waiter', 'kitchen', 'customer'].includes(userRole)) {
      return next(new AppError('Invalid role specified.', 400));
    }

    // Check if user already exists
    const checkUser = await db.query('SELECT * FROM users WHERE email = $1', [email.toLowerCase()]);
    if (checkUser.rowCount > 0) {
      return next(new AppError('Email is already registered.', 409));
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Save user
    const insertResult = await db.query(
      'INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, $4) RETURNING id, name, email, role, created_at',
      [name, email.toLowerCase(), passwordHash, userRole]
    );

    const newUser = insertResult.rows[0];
    const token = signToken(newUser);

    res.status(201).json({
      success: true,
      message: 'Registration successful!',
      token,
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role
      }
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Handle user credentials validation and session generation
 */
export const login = async (req, res, next) => {
  
  try {
    
    const { email, password } = req.body;

    if (!email || !password) {
      return next(new AppError('Please provide email and password.', 400));
    }

    // Fetch user details
    const userResult = await db.query('SELECT * FROM users WHERE email = $1', [email.toLowerCase()]);
    if (userResult.rowCount === 0) {
      return next(new AppError('Invalid email or password.', 401));
    }

    const user = userResult.rows[0];
    // console.log('USER FOUND:', user);
    // Verify hashed password
    const isMatch = await bcrypt.compare(password, user.password);
    // const isMatch = password === 'password123';
    if (!isMatch) {
      return next(new AppError('Invalid email or password.', 401));
    }

    const token = signToken(user);

    res.status(200).json({
      success: true,
      message: 'Login successful!',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get profile data of authenticated user session
 */
export const getMe = async (req, res, next) => {
  try {
    const userResult = await db.query('SELECT id, name, email, role, created_at FROM users WHERE id = $1', [req.user.id]);
    if (userResult.rowCount === 0) {
      return next(new AppError('User session not found.', 404));
    }

    res.status(200).json({
      success: true,
      user: userResult.rows[0]
    });
  } catch (err) {
    next(err);
  }
};
