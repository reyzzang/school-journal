import ScheduleItem from '../models/ScheduleItem.js';
import User from '../models/User.js';
import { teacherCanAccessClass } from '../utils/schoolHelpers.js';

export const getSchedule = async (req, res, next) => {
  try {
    const { className, dayOfWeek } = req.query;
    const filter = {};

    if (req.user.role === 'student') {
      filter.className = req.user.className;
    } else if (req.user.role === 'parent') {
      if (!req.user.linkedStudentId) {
        return res.status(400).json({
          success: false,
          message: 'მშობლის ანგარიშზე მოსწავლე არ არის მიბმული.',
        });
      }
      const student = await User.findById(req.user.linkedStudentId).select('className');
      if (!student) {
        return res.status(404).json({
          success: false,
          message: 'მიბმული მოსწავლე ვერ მოიძებნა.',
        });
      }
      filter.className = student.className;
    } else if (req.user.role === 'teacher') {
      if (typeof className === 'string' && className.trim()) {
        const trimmedClass = className.trim();
        if (!teacherCanAccessClass(req.user, trimmedClass)) {
          return res.status(403).json({
            success: false,
            message: 'ამ კლასის ცხრილზე წვდომა არ გაქვთ.',
          });
        }
        filter.className = trimmedClass;
      } else {
        filter.teacher = req.user._id;
      }
    }

    if (dayOfWeek !== undefined && dayOfWeek !== '') {
      const dayNum = Number(dayOfWeek);
      if (!Number.isInteger(dayNum) || dayNum < 1 || dayNum > 5) {
        return res.status(400).json({
          success: false,
          message: 'კვირის დღე უნდა იყოს 1-დან 5-მდე (ორშაბათი–პარასკევი).',
        });
      }
      filter.dayOfWeek = dayNum;
    }

    const items = await ScheduleItem.find(filter)
      .populate('teacher', 'fullName')
      .sort({ dayOfWeek: 1, lessonNumber: 1 });

    return res.json({
      success: true,
      count: items.length,
      data: items,
    });
  } catch (error) {
    next(error);
  }
};