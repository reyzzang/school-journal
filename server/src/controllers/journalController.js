import mongoose from 'mongoose';
import JournalEntry from '../models/JournalEntry.js';
import User from '../models/User.js';
import {
  isValidDateString,
  normalizeGrade,
  teacherCanAccessClass,
} from '../utils/schoolHelpers.js';

const VALID_STATUSES = ['present', 'absent', 'late'];

const populateEntry = (query) =>
  query
    .populate('student', 'fullName className studentCode')
    .populate('teacher', 'fullName');

export const getStudents = async (req, res, next) => {
  try {
    const className = typeof req.query.className === 'string' ? req.query.className.trim() : '';
    const filter = { role: 'student' };

    if (className) {
      if (!teacherCanAccessClass(req.user, className)) {
        return res.status(403).json({
          success: false,
          message: 'ამ კლასზე წვდომის უფლება არ გაქვთ.',
        });
      }
      filter.className = className;
    } else if (Array.isArray(req.user.teachingClasses) && req.user.teachingClasses.length > 0) {
      filter.className = { $in: req.user.teachingClasses };
    }

    const students = await User.find(filter)
      .select('fullName className studentCode email')
      .sort({ className: 1, fullName: 1 });

    return res.json({
      success: true,
      count: students.length,
      data: students,
    });
  } catch (error) {
    next(error);
  }
};

export const getEntries = async (req, res, next) => {
  try {
    const {
      className,
      subject,
      studentId,
      date,
      fromDate,
      toDate,
      status,
    } = req.query;

    const filter = {};

    if (req.user.role === 'student') {
      filter.student = req.user._id;
    } else if (req.user.role === 'parent') {
      if (!req.user.linkedStudentId) {
        return res.status(400).json({
          success: false,
          message: 'მშობლის ანგარიშზე მოსწავლე არ არის მიბმული.',
        });
      }
      filter.student = req.user.linkedStudentId;
    } else if (req.user.role === 'teacher') {
      if (typeof className === 'string' && className.trim()) {
        const trimmedClass = className.trim();
        if (!teacherCanAccessClass(req.user, trimmedClass)) {
          return res.status(403).json({
            success: false,
            message: 'ამ კლასის ჩანაწერებზე წვდომა არ გაქვთ.',
          });
        }
        filter.className = trimmedClass;
      } else if (Array.isArray(req.user.teachingClasses) && req.user.teachingClasses.length > 0) {
        filter.className = { $in: req.user.teachingClasses };
      }

      if (typeof studentId === 'string' && studentId.trim()) {
        if (!mongoose.isValidObjectId(studentId.trim())) {
          return res.status(400).json({
            success: false,
            message: 'მოსწავლის იდენტიფიკატორი არავალიდურია.',
          });
        }
        filter.student = studentId.trim();
      }
    }

    if (typeof subject === 'string' && subject.trim()) {
      filter.subject = subject.trim();
    }

    if (typeof status === 'string' && status.trim()) {
      if (!VALID_STATUSES.includes(status.trim())) {
        return res.status(400).json({
          success: false,
          message: 'არასწორი დასწრების სტატუსი.',
        });
      }
      filter.status = status.trim();
    }

    if (typeof date === 'string' && date.trim()) {
      if (!isValidDateString(date)) {
        return res.status(400).json({
          success: false,
          message: 'თარიღი უნდა იყოს ვალიდური YYYY-MM-DD ფორმატით.',
        });
      }
      filter.date = date.trim();
    } else if (fromDate || toDate) {
      filter.date = {};
      if (typeof fromDate === 'string' && fromDate.trim()) {
        if (!isValidDateString(fromDate)) {
          return res.status(400).json({
            success: false,
            message: 'საწყისი თარიღი არავალიდურია (YYYY-MM-DD).',
          });
        }
        filter.date.$gte = fromDate.trim();
      }
      if (typeof toDate === 'string' && toDate.trim()) {
        if (!isValidDateString(toDate)) {
          return res.status(400).json({
            success: false,
            message: 'საბოლოო თარიღი არავალიდურია (YYYY-MM-DD).',
          });
        }
        filter.date.$lte = toDate.trim();
      }
    }

    const entries = await populateEntry(
      JournalEntry.find(filter).sort({ date: -1, createdAt: -1 })
    );

    return res.json({
      success: true,
      count: entries.length,
      data: entries,
    });
  } catch (error) {
    next(error);
  }
};

export const getEntryById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'ჩანაწერის იდენტიფიკატორი არავალიდურია.',
      });
    }

    const entry = await populateEntry(JournalEntry.findById(id));
    if (!entry) {
      return res.status(404).json({
        success: false,
        message: 'ჟურნალის ჩანაწერი ვერ მოიძებნა.',
      });
    }

    const entryStudentId = entry.student?._id?.toString();
    if (req.user.role === 'student' && entryStudentId !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'ამ ჩანაწერის ნახვის უფლება არ გაქვთ.',
      });
    }

    if (
      req.user.role === 'parent' &&
      (!req.user.linkedStudentId || entryStudentId !== req.user.linkedStudentId.toString())
    ) {
      return res.status(403).json({
        success: false,
        message: 'ამ ჩანაწერის ნახვის უფლება არ გაქვთ.',
      });
    }

    if (req.user.role === 'teacher' && !teacherCanAccessClass(req.user, entry.className)) {
      return res.status(403).json({
        success: false,
        message: 'ამ კლასის ჩანაწერის ნახვის უფლება არ გაქვთ.',
      });
    }

    return res.json({
      success: true,
      data: entry,
    });
  } catch (error) {
    next(error);
  }
};

export const createEntry = async (req, res, next) => {
  try {
    const { studentId, subject, date, status = 'present', grade = null, note = '' } = req.body || {};

    if (typeof studentId !== 'string' || !mongoose.isValidObjectId(studentId.trim())) {
      return res.status(400).json({
        success: false,
        message: 'აირჩიეთ ვალიდური მოსწავლე.',
      });
    }

    const student = await User.findOne({ _id: studentId.trim(), role: 'student' }).select(
      'fullName className studentCode'
    );

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'მოსწავლე ვერ მოიძებნა.',
      });
    }

    if (!teacherCanAccessClass(req.user, student.className)) {
      return res.status(403).json({
        success: false,
        message: 'ამ კლასში ჩანაწერის დამატების უფლება არ გაქვთ.',
      });
    }

    if (typeof subject !== 'string' || subject.trim().length < 2 || subject.trim().length > 80) {
      return res.status(400).json({
        success: false,
        message: 'მიუთითეთ საგნის დასახელება (2–80 სიმბოლო).',
      });
    }

    if (!isValidDateString(date)) {
      return res.status(400).json({
        success: false,
        message: 'მიუთითეთ ვალიდური თარიღი (YYYY-MM-DD).',
      });
    }

    if (typeof status !== 'string' || !VALID_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'აირჩიეთ სწორი დასწრების სტატუსი (present, absent, late).',
      });
    }

    const gradeResult = normalizeGrade(grade);
    if (gradeResult.error) {
      return res.status(400).json({
        success: false,
        message: gradeResult.error,
      });
    }

    if (status === 'absent' && gradeResult.value !== null) {
      return res.status(400).json({
        success: false,
        message: 'გაცდენილ გაკვეთილზე ნიშნის დაწერა შეუძლებელია.',
      });
    }

    if (typeof note !== 'string' || note.trim().length > 300) {
      return res.status(400).json({
        success: false,
        message: 'შენიშვნა არ უნდა აღემატებოდეს 300 სიმბოლოს.',
      });
    }

    const created = await JournalEntry.create({
      student: student._id,
      teacher: req.user._id,
      className: student.className,
      subject: subject.trim(),
      date: date.trim(),
      status,
      grade: gradeResult.value,
      note: note.trim(),
    });

    const populated = await populateEntry(JournalEntry.findById(created._id));

    return res.status(201).json({
      success: true,
      message: 'ჩანაწერი წარმატებით დაემატა.',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

export const updateEntry = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'ჩანაწერის იდენტიფიკატორი არავალიდურია.',
      });
    }

    const entry = await JournalEntry.findById(id);
    if (!entry) {
      return res.status(404).json({
        success: false,
        message: 'ჟურნალის ჩანაწერი ვერ მოიძებნა.',
      });
    }

    if (entry.teacher.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'მხოლოდ საკუთარი ჩანაწერის რედაქტირება შეგიძლიათ.',
      });
    }

    const { subject, date, status, grade, note } = req.body || {};

    if (subject !== undefined) {
      if (typeof subject !== 'string' || subject.trim().length < 2 || subject.trim().length > 80) {
        return res.status(400).json({
          success: false,
          message: 'მიუთითეთ საგნის დასახელება (2–80 სიმბოლო).',
        });
      }
      entry.subject = subject.trim();
    }

    if (date !== undefined) {
      if (!isValidDateString(date)) {
        return res.status(400).json({
          success: false,
          message: 'მიუთითეთ ვალიდური თარიღი (YYYY-MM-DD).',
        });
      }
      entry.date = date.trim();
    }

    if (status !== undefined) {
      if (typeof status !== 'string' || !VALID_STATUSES.includes(status)) {
        return res.status(400).json({
          success: false,
          message: 'აირჩიეთ სწორი დასწრების სტატუსი (present, absent, late).',
        });
      }
      entry.status = status;
    }

    if (grade !== undefined) {
      const gradeResult = normalizeGrade(grade);
      if (gradeResult.error) {
        return res.status(400).json({
          success: false,
          message: gradeResult.error,
        });
      }
      entry.grade = gradeResult.value;
    }

    if (entry.status === 'absent' && entry.grade !== null) {
      if (grade === undefined) {
        entry.grade = null;
      } else {
        return res.status(400).json({
          success: false,
          message: 'გაცდენილ გაკვეთილზე ნიშნის დაწერა შეუძლებელია.',
        });
      }
    }

    if (note !== undefined) {
      if (typeof note !== 'string' || note.trim().length > 300) {
        return res.status(400).json({
          success: false,
          message: 'შენიშვნა არ უნდა აღემატებოდეს 300 სიმბოლოს.',
        });
      }
      entry.note = note.trim();
    }

    await entry.save();

    const populated = await populateEntry(JournalEntry.findById(entry._id));

    return res.json({
      success: true,
      message: 'ჩანაწერი წარმატებით განახლდა.',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteEntry = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'ჩანაწერის იდენტიფიკატორი არავალიდურია.',
      });
    }

    const entry = await JournalEntry.findById(id);
    if (!entry) {
      return res.status(404).json({
        success: false,
        message: 'ჟურნალის ჩანაწერი ვერ მოიძებნა.',
      });
    }

    if (entry.teacher.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'მხოლოდ საკუთარი ჩანაწერის წაშლა შეგიძლიათ.',
      });
    }

    await entry.deleteOne();

    return res.json({
      success: true,
      message: 'ჩანაწერი წარმატებით წაიშალა.',
      data: { id },
    });
  } catch (error) {
    next(error);
  }
};