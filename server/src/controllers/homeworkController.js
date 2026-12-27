import mongoose from 'mongoose';
import Homework from '../models/Homework.js';
import User from '../models/User.js';
import { isValidDateString, teacherCanAccessClass } from '../utils/schoolHelpers.js';

const resolveViewerClass = async (user) => {
  if (user.role === 'student') {
    return { className: user.className, error: null };
  }

  if (user.role === 'parent') {
    if (!user.linkedStudentId) {
      return { className: null, error: 'მშობლის ანგარიშზე მოსწავლე არ არის მიბმული.' };
    }
    const student = await User.findById(user.linkedStudentId).select('className');
    if (!student) {
      return { className: null, error: 'მიბმული მოსწავლე ვერ მოიძებნა.' };
    }
    return { className: student.className, error: null };
  }

  return { className: null, error: null };
};

export const getHomeworkList = async (req, res, next) => {
  try {
    const { className, subject } = req.query;
    const filter = {};

    if (req.user.role === 'student' || req.user.role === 'parent') {
      const resolved = await resolveViewerClass(req.user);
      if (resolved.error) {
        return res.status(400).json({ success: false, message: resolved.error });
      }
      filter.className = resolved.className;
    } else if (req.user.role === 'teacher') {
      if (typeof className === 'string' && className.trim()) {
        const trimmedClass = className.trim();
        if (!teacherCanAccessClass(req.user, trimmedClass)) {
          return res.status(403).json({
            success: false,
            message: 'ამ კლასის დავალებებზე წვდომა არ გაქვთ.',
          });
        }
        filter.className = trimmedClass;
      } else if (Array.isArray(req.user.teachingClasses) && req.user.teachingClasses.length > 0) {
        filter.className = { $in: req.user.teachingClasses };
      }
    }

    if (typeof subject === 'string' && subject.trim()) {
      filter.subject = subject.trim();
    }

    const homeworkList = await Homework.find(filter)
      .populate('teacher', 'fullName')
      .sort({ dueDate: 1, createdAt: -1 });

    return res.json({
      success: true,
      count: homeworkList.length,
      data: homeworkList,
    });
  } catch (error) {
    next(error);
  }
};

export const getHomeworkById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'დავალების იდენტიფიკატორი არავალიდურია.',
      });
    }

    const item = await Homework.findById(id).populate('teacher', 'fullName');
    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'საშინაო დავალება ვერ მოიძებნა.',
      });
    }

    if (req.user.role === 'student' || req.user.role === 'parent') {
      const resolved = await resolveViewerClass(req.user);
      if (resolved.error || item.className !== resolved.className) {
        return res.status(403).json({
          success: false,
          message: 'ამ დავალების ნახვის უფლება არ გაქვთ.',
        });
      }
    } else if (!teacherCanAccessClass(req.user, item.className)) {
      return res.status(403).json({
        success: false,
        message: 'ამ კლასის დავალების ნახვის უფლება არ გაქვთ.',
      });
    }

    return res.json({
      success: true,
      data: item,
    });
  } catch (error) {
    next(error);
  }
};

export const createHomework = async (req, res, next) => {
  try {
    const { className, subject, title, description, dueDate } = req.body || {};

    if (typeof className !== 'string' || className.trim().length < 2 || className.trim().length > 20) {
      return res.status(400).json({
        success: false,
        message: 'მიუთითეთ კლასი (მაგ: 9-ა).',
      });
    }

    const trimmedClass = className.trim();
    if (!teacherCanAccessClass(req.user, trimmedClass)) {
      return res.status(403).json({
        success: false,
        message: 'ამ კლასში დავალების დამატების უფლება არ გაქვთ.',
      });
    }

    if (typeof subject !== 'string' || subject.trim().length < 2 || subject.trim().length > 80) {
      return res.status(400).json({
        success: false,
        message: 'მიუთითეთ საგნის დასახელება (2–80 სიმბოლო).',
      });
    }

    if (typeof title !== 'string' || title.trim().length < 2 || title.trim().length > 120) {
      return res.status(400).json({
        success: false,
        message: 'დავალების სათაური უნდა შეიცავდეს 2–120 სიმბოლოს.',
      });
    }

    if (
      typeof description !== 'string' ||
      description.trim().length < 5 ||
      description.trim().length > 2000
    ) {
      return res.status(400).json({
        success: false,
        message: 'დავალების აღწერა უნდა შეიცავდეს 5–2000 სიმბოლოს.',
      });
    }

    if (!isValidDateString(dueDate)) {
      return res.status(400).json({
        success: false,
        message: 'მიუთითეთ ჩაბარების ვალიდური თარიღი (YYYY-MM-DD).',
      });
    }

    const created = await Homework.create({
      teacher: req.user._id,
      className: trimmedClass,
      subject: subject.trim(),
      title: title.trim(),
      description: description.trim(),
      dueDate: dueDate.trim(),
    });

    const populated = await Homework.findById(created._id).populate('teacher', 'fullName');

    return res.status(201).json({
      success: true,
      message: 'საშინაო დავალება წარმატებით დაემატა.',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

export const updateHomework = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'დავალების იდენტიფიკატორი არავალიდურია.',
      });
    }

    const item = await Homework.findById(id);
    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'საშინაო დავალება ვერ მოიძებნა.',
      });
    }

    if (item.teacher.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'მხოლოდ საკუთარი დავალების რედაქტირება შეგიძლიათ.',
      });
    }

    const { className, subject, title, description, dueDate } = req.body || {};

    if (className !== undefined) {
      if (typeof className !== 'string' || className.trim().length < 2 || className.trim().length > 20) {
        return res.status(400).json({
          success: false,
          message: 'მიუთითეთ კლასი (მაგ: 9-ა).',
        });
      }
      if (!teacherCanAccessClass(req.user, className.trim())) {
        return res.status(403).json({
          success: false,
          message: 'ამ კლასზე წვდომის უფლება არ გაქვთ.',
        });
      }
      item.className = className.trim();
    }

    if (subject !== undefined) {
      if (typeof subject !== 'string' || subject.trim().length < 2 || subject.trim().length > 80) {
        return res.status(400).json({
          success: false,
          message: 'მიუთითეთ საგნის დასახელება (2–80 სიმბოლო).',
        });
      }
      item.subject = subject.trim();
    }

    if (title !== undefined) {
      if (typeof title !== 'string' || title.trim().length < 2 || title.trim().length > 120) {
        return res.status(400).json({
          success: false,
          message: 'დავალების სათაური უნდა შეიცავდეს 2–120 სიმბოლოს.',
        });
      }
      item.title = title.trim();
    }

    if (description !== undefined) {
      if (
        typeof description !== 'string' ||
        description.trim().length < 5 ||
        description.trim().length > 2000
      ) {
        return res.status(400).json({
          success: false,
          message: 'დავალების აღწერა უნდა შეიცავდეს 5–2000 სიმბოლოს.',
        });
      }
      item.description = description.trim();
    }

    if (dueDate !== undefined) {
      if (!isValidDateString(dueDate)) {
        return res.status(400).json({
          success: false,
          message: 'მიუთითეთ ჩაბარების ვალიდური თარიღი (YYYY-MM-DD).',
        });
      }
      item.dueDate = dueDate.trim();
    }

    await item.save();

    const populated = await Homework.findById(item._id).populate('teacher', 'fullName');

    return res.json({
      success: true,
      message: 'საშინაო დავალება წარმატებით განახლდა.',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteHomework = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'დავალების იდენტიფიკატორი არავალიდურია.',
      });
    }

    const item = await Homework.findById(id);
    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'საშინაო დავალება ვერ მოიძებნა.',
      });
    }

    if (item.teacher.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'მხოლოდ საკუთარი დავალების წაშლა შეგიძლიათ.',
      });
    }

    await item.deleteOne();

    return res.json({
      success: true,
      message: 'საშინაო დავალება წარმატებით წაიშალა.',
      data: { id },
    });
  } catch (error) {
    next(error);
  }
};