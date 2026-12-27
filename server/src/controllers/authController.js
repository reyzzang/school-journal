import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_ROLES = ['teacher', 'student', 'parent'];

const signToken = (userId) => {
  if (!process.env.JWT_SECRET) {
    const err = new Error('JWT_SECRET არ არის მითითებული .env ფაილში.');
    err.statusCode = 500;
    throw err;
  }

  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

const normalizeStringArray = (value, fieldLabel) => {
  if (value === undefined || value === null || value === '') {
    return { items: [], error: null };
  }

  if (!Array.isArray(value)) {
    return {
      items: null,
      error: `${fieldLabel} უნდა იყოს ტექსტური მნიშვნელობების სია.`,
    };
  }

  const cleaned = [
    ...new Set(
      value
        .filter((item) => typeof item === 'string')
        .map((item) => item.trim())
        .filter(Boolean)
    ),
  ];

  return { items: cleaned, error: null };
};

const generateUniqueStudentCode = async () => {
  for (let attempt = 0; attempt < 15; attempt += 1) {
    const code = `ST-${crypto.randomInt(1000, 10000)}`;
    const exists = await User.exists({ studentCode: code });
    if (!exists) return code;
  }

  const err = new Error('მოსწავლის უნიკალური კოდის გენერაცია ვერ მოხერხდა.');
  err.statusCode = 500;
  throw err;
};

const serializeUser = async (user) => {
  const base = user.toJSON();
  let linkedStudent = null;

  if (user.role === 'parent' && user.linkedStudentId) {
    linkedStudent = await User.findById(user.linkedStudentId).select(
      'fullName className studentCode email'
    );
  }

  return {
    ...base,
    linkedStudent,
  };
};

export const register = async (req, res, next) => {
  try {
    const {
      fullName,
      email,
      password,
      role,
      className,
      teachingClasses,
      subjects,
      studentCode,
    } = req.body || {};

    if (typeof fullName !== 'string' || fullName.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: 'სახელი და გვარი უნდა შეიცავდეს მინიმუმ 2 სიმბოლოს.',
      });
    }

    if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: 'შეიყვანეთ ვალიდური ელფოსტის მისამართი.',
      });
    }

    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'პაროლი უნდა შეიცავდეს მინიმუმ 6 სიმბოლოს.',
      });
    }

    if (password.length > 128) {
      return res.status(400).json({
        success: false,
        message: 'პაროლი ძალიან გრძელია.',
      });
    }

    if (typeof role !== 'string' || !VALID_ROLES.includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'აირჩიეთ სწორი როლი: მასწავლებელი, მოსწავლე ან მშობელი.',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'ამ ელფოსტით მომხმარებელი უკვე რეგისტრირებულია.',
      });
    }

    const userData = {
      fullName: fullName.trim(),
      email: normalizedEmail,
      password,
      role,
    };

    if (role === 'student') {
      if (typeof className !== 'string' || className.trim().length < 2 || className.trim().length > 20) {
        return res.status(400).json({
          success: false,
          message: 'მოსწავლისთვის კლასის მითითება სავალდებულოა (მაგ: 9-ა).',
        });
      }
      userData.className = className.trim();
      userData.studentCode = await generateUniqueStudentCode();
    } else if (role === 'parent') {
      if (typeof studentCode !== 'string' || !studentCode.trim()) {
        return res.status(400).json({
          success: false,
          message: 'მშობლის რეგისტრაციისთვის მოსწავლის კოდი სავალდებულოა.',
        });
      }

      const student = await User.findOne({
        studentCode: studentCode.trim().toUpperCase(),
        role: 'student',
      });

      if (!student) {
        return res.status(404).json({
          success: false,
          message: 'მითითებული მოსწავლის კოდით მოსწავლე ვერ მოიძებნა.',
        });
      }

      userData.linkedStudentId = student._id;
    } else if (role === 'teacher') {
      const classesResult = normalizeStringArray(teachingClasses, 'კლასების სია');
      if (classesResult.error) {
        return res.status(400).json({ success: false, message: classesResult.error });
      }

      const subjectsResult = normalizeStringArray(subjects, 'საგნების სია');
      if (subjectsResult.error) {
        return res.status(400).json({ success: false, message: subjectsResult.error });
      }

      userData.teachingClasses = classesResult.items;
      userData.subjects = subjectsResult.items;
    }

    const user = await User.create(userData);
    const token = signToken(user._id);
    const safeUser = await serializeUser(user);

    return res.status(201).json({
      success: true,
      message: 'რეგისტრაცია წარმატებით დასრულდა.',
      token,
      user: safeUser,
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body || {};

    if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: 'შეიყვანეთ ვალიდური ელფოსტის მისამართი.',
      });
    }

    if (typeof password !== 'string' || !password) {
      return res.status(400).json({
        success: false,
        message: 'პაროლის შეყვანა სავალდებულოა.',
      });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'ელფოსტა ან პაროლი არასწორია.',
      });
    }

    const isPasswordCorrect = await user.comparePassword(password);

    if (!isPasswordCorrect) {
      return res.status(401).json({
        success: false,
        message: 'ელფოსტა ან პაროლი არასწორია.',
      });
    }

    const token = signToken(user._id);
    const safeUser = await serializeUser(user);

    return res.json({
      success: true,
      message: 'ავტორიზაცია წარმატებით შესრულდა.',
      token,
      user: safeUser,
    });
  } catch (error) {
    next(error);
  }
};

export const getMe = async (req, res, next) => {
  try {
    const safeUser = await serializeUser(req.user);

    return res.json({
      success: true,
      user: safeUser,
    });
  } catch (error) {
    next(error);
  }
};