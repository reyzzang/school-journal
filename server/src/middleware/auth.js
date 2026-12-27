import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'ავტორიზაცია აუცილებელია. გთხოვთ, შეხვიდეთ სისტემაში.',
      });
    }

    const token = authHeader.split(' ')[1]?.trim();

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'ავტორიზაციის ტოკენი არ არის მოწოდებული.',
      });
    }

    if (!process.env.JWT_SECRET) {
      const err = new Error('JWT_SECRET არ არის მითითებული .env ფაილში.');
      err.statusCode = 500;
      return next(err);
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'მომხმარებელი ვერ მოიძებნა. გთხოვთ, თავიდან შეხვიდეთ.',
      });
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
};

export const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'ამ მოქმედების შესრულების უფლება არ გაქვთ.',
      });
    }
    next();
  };
};