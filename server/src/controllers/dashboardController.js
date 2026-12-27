import JournalEntry from '../models/JournalEntry.js';
import Homework from '../models/Homework.js';
import ScheduleItem from '../models/ScheduleItem.js';
import User from '../models/User.js';
import {
  calculateStudentMetrics,
  getTbilisiDateInfo,
} from '../utils/schoolHelpers.js';

export const getDashboard = async (req, res, next) => {
  try {
    const dateInfo = getTbilisiDateInfo();

    if (req.user.role === 'student' || req.user.role === 'parent') {
      let targetStudent = req.user;

      if (req.user.role === 'parent') {
        if (!req.user.linkedStudentId) {
          return res.status(400).json({
            success: false,
            message: 'მშობლის ანგარიშზე მოსწავლე არ არის მიბმული.',
          });
        }
        targetStudent = await User.findById(req.user.linkedStudentId).select(
          'fullName className studentCode email'
        );
        if (!targetStudent) {
          return res.status(404).json({
            success: false,
            message: 'მიბმული მოსწავლე ვერ მოიძებნა.',
          });
        }
      }

      const [entries, upcomingHomework, todayLessons] = await Promise.all([
        JournalEntry.find({ student: targetStudent._id })
          .populate('teacher', 'fullName')
          .sort({ date: -1, createdAt: -1 }),
        Homework.find({
          className: targetStudent.className,
          dueDate: { $gte: dateInfo.today },
        })
          .populate('teacher', 'fullName')
          .sort({ dueDate: 1 })
          .limit(6),
        ScheduleItem.find({
          className: targetStudent.className,
          dayOfWeek: dateInfo.scheduleDayOfWeek,
        })
          .populate('teacher', 'fullName')
          .sort({ lessonNumber: 1 }),
      ]);

      const metrics = calculateStudentMetrics(entries);

      return res.json({
        success: true,
        data: {
          role: req.user.role,
          dateInfo,
          student: {
            _id: targetStudent._id,
            fullName: targetStudent.fullName,
            className: targetStudent.className,
            studentCode: targetStudent.studentCode,
          },
          metrics,
          recentEntries: entries.slice(0, 8),
          upcomingHomework,
          todayLessons,
        },
      });
    }

    // Teacher dashboard
    const hasAssignedClasses =
      Array.isArray(req.user.teachingClasses) && req.user.teachingClasses.length > 0;
    const studentFilter = hasAssignedClasses
      ? { role: 'student', className: { $in: req.user.teachingClasses } }
      : { role: 'student' };

    const [students, teacherEntries, teacherHomework, todayLessons] = await Promise.all([
      User.find(studentFilter).select('fullName className studentCode'),
      JournalEntry.find({ teacher: req.user._id })
        .populate('student', 'fullName className studentCode')
        .sort({ date: -1, createdAt: -1 }),
      Homework.find({ teacher: req.user._id })
        .populate('teacher', 'fullName')
        .sort({ dueDate: 1 })
        .limit(6),
      ScheduleItem.find({
        teacher: req.user._id,
        dayOfWeek: dateInfo.scheduleDayOfWeek,
      })
        .populate('teacher', 'fullName')
        .sort({ lessonNumber: 1 }),
    ]);

    const gradedEntries = teacherEntries.filter((entry) => typeof entry.grade === 'number');
    const averageClassGrade =
      gradedEntries.length > 0
        ? Number(
            (
              gradedEntries.reduce((sum, entry) => sum + entry.grade, 0) /
              gradedEntries.length
            ).toFixed(2)
          )
        : null;

    const classes = hasAssignedClasses
      ? req.user.teachingClasses
      : [...new Set(students.map((student) => student.className).filter(Boolean))];

    const subjects =
      Array.isArray(req.user.subjects) && req.user.subjects.length > 0
        ? req.user.subjects
        : [...new Set(teacherEntries.map((entry) => entry.subject).filter(Boolean))];

    return res.json({
      success: true,
      data: {
        role: 'teacher',
        dateInfo,
        classes,
        subjects,
        metrics: {
          classCount: classes.length,
          studentCount: students.length,
          entriesCount: teacherEntries.length,
          homeworkCount: teacherHomework.length,
          averageClassGrade,
        },
        recentEntries: teacherEntries.slice(0, 8),
        upcomingHomework: teacherHomework,
        todayLessons,
      },
    });
  } catch (error) {
    next(error);
  }
};