import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import User from './models/User.js';
import JournalEntry from './models/JournalEntry.js';
import Homework from './models/Homework.js';
import ScheduleItem from './models/ScheduleItem.js';

const formatDate = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getRecentSchoolDays = (count) => {
  const days = [];
  const cursor = new Date();
  while (days.length < count) {
    const dayOfWeek = cursor.getDay();
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      days.push(formatDate(cursor));
    }
    cursor.setDate(cursor.getDate() - 1);
  }
  return days.reverse();
};

const getFutureSchoolDay = (offsetDays) => {
  const date = new Date();
  let added = 0;
  while (added < offsetDays) {
    date.setDate(date.getDate() + 1);
    const dayOfWeek = date.getDay();
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      added += 1;
    }
  }
  return formatDate(date);
};

const seed = async () => {
  try {
    await connectDB();

    await Promise.all([
      JournalEntry.deleteMany({}),
      Homework.deleteMany({}),
      ScheduleItem.deleteMany({}),
      User.deleteMany({}),
    ]);

    const mathTeacher = await User.create({
      fullName: 'ნინო ბერიძე',
      email: 'nino.beridze@school.ge',
      password: 'Teacher123!',
      role: 'teacher',
      teachingClasses: ['9-ა', '9-ბ'],
      subjects: ['მათემატიკა', 'ინფორმატიკა'],
    });

    const georgianTeacher = await User.create({
      fullName: 'გიორგი მაისურაძე',
      email: 'giorgi.maisuradze@school.ge',
      password: 'Teacher123!',
      role: 'teacher',
      teachingClasses: ['9-ა', '9-ბ'],
      subjects: ['ქართული ენა და ლიტერატურა', 'ისტორია'],
    });

    const scienceTeacher = await User.create({
      fullName: 'თამარ გელაშვილი',
      email: 'tamar.gelashvili@school.ge',
      password: 'Teacher123!',
      role: 'teacher',
      teachingClasses: ['9-ა', '9-ბ'],
      subjects: ['ინგლისური ენა', 'ფიზიკა'],
    });

    const luka = await User.create({
      fullName: 'ლუკა კაპანაძე',
      email: 'luka.kapanadze@school.ge',
      password: 'Student123!',
      role: 'student',
      className: '9-ა',
      studentCode: 'ST-101',
    });

    const mariam = await User.create({
      fullName: 'მარიამ ლომიძე',
      email: 'mariam.lomidze@school.ge',
      password: 'Student123!',
      role: 'student',
      className: '9-ა',
      studentCode: 'ST-102',
    });

    const sandro = await User.create({
      fullName: 'სანდრო ჩიხლაძე',
      email: 'sandro.chikhladze@school.ge',
      password: 'Student123!',
      role: 'student',
      className: '9-ა',
      studentCode: 'ST-103',
    });

    const ana = await User.create({
      fullName: 'ანა გოგოლაძე',
      email: 'ana.gogoladze@school.ge',
      password: 'Student123!',
      role: 'student',
      className: '9-ა',
      studentCode: 'ST-104',
    });

    const davit = await User.create({
      fullName: 'დავით წიკლაური',
      email: 'davit.tsiklauri@school.ge',
      password: 'Student123!',
      role: 'student',
      className: '9-ბ',
      studentCode: 'ST-201',
    });

    await User.create({
      fullName: 'ელენე კაპანაძე',
      email: 'elene.kapanadze@school.ge',
      password: 'Parent123!',
      role: 'parent',
      linkedStudentId: luka._id,
    });

    await User.create({
      fullName: 'ირაკლი ლომიძე',
      email: 'irakli.lomidze@school.ge',
      password: 'Parent123!',
      role: 'parent',
      linkedStudentId: mariam._id,
    });

    const slots = [
      ['09:00', '09:45'],
      ['09:55', '10:40'],
      ['10:55', '11:40'],
      ['11:50', '12:35'],
      ['12:45', '13:30'],
    ];

    const scheduleRows = [
      // 9-ა full week
      { className: '9-ა', dayOfWeek: 1, lessonNumber: 1, subject: 'მათემატიკა', teacher: mathTeacher._id, room: '204' },
      { className: '9-ა', dayOfWeek: 1, lessonNumber: 2, subject: 'ქართული ენა და ლიტერატურა', teacher: georgianTeacher._id, room: '112' },
      { className: '9-ა', dayOfWeek: 1, lessonNumber: 3, subject: 'ინგლისური ენა', teacher: scienceTeacher._id, room: '305' },
      { className: '9-ა', dayOfWeek: 1, lessonNumber: 4, subject: 'ისტორია', teacher: georgianTeacher._id, room: '115' },

      { className: '9-ა', dayOfWeek: 2, lessonNumber: 1, subject: 'ფიზიკა', teacher: scienceTeacher._id, room: '301' },
      { className: '9-ა', dayOfWeek: 2, lessonNumber: 2, subject: 'მათემატიკა', teacher: mathTeacher._id, room: '204' },
      { className: '9-ა', dayOfWeek: 2, lessonNumber: 3, subject: 'ინფორმატიკა', teacher: mathTeacher._id, room: '210' },
      { className: '9-ა', dayOfWeek: 2, lessonNumber: 4, subject: 'ქართული ენა და ლიტერატურა', teacher: georgianTeacher._id, room: '112' },

      { className: '9-ა', dayOfWeek: 3, lessonNumber: 1, subject: 'ისტორია', teacher: georgianTeacher._id, room: '115' },
      { className: '9-ა', dayOfWeek: 3, lessonNumber: 2, subject: 'ინგლისური ენა', teacher: scienceTeacher._id, room: '305' },
      { className: '9-ა', dayOfWeek: 3, lessonNumber: 3, subject: 'მათემატიკა', teacher: mathTeacher._id, room: '204' },
      { className: '9-ა', dayOfWeek: 3, lessonNumber: 4, subject: 'ფიზიკა', teacher: scienceTeacher._id, room: '301' },

      { className: '9-ა', dayOfWeek: 4, lessonNumber: 1, subject: 'ქართული ენა და ლიტერატურა', teacher: georgianTeacher._id, room: '112' },
      { className: '9-ა', dayOfWeek: 4, lessonNumber: 2, subject: 'ინფორმატიკა', teacher: mathTeacher._id, room: '210' },
      { className: '9-ა', dayOfWeek: 4, lessonNumber: 3, subject: 'მათემატიკა', teacher: mathTeacher._id, room: '204' },
      { className: '9-ა', dayOfWeek: 4, lessonNumber: 4, subject: 'ინგლისური ენა', teacher: scienceTeacher._id, room: '305' },

      { className: '9-ა', dayOfWeek: 5, lessonNumber: 1, subject: 'მათემატიკა', teacher: mathTeacher._id, room: '204' },
      { className: '9-ა', dayOfWeek: 5, lessonNumber: 2, subject: 'ისტორია', teacher: georgianTeacher._id, room: '115' },
      { className: '9-ა', dayOfWeek: 5, lessonNumber: 3, subject: 'ფიზიკა', teacher: scienceTeacher._id, room: '301' },
      { className: '9-ა', dayOfWeek: 5, lessonNumber: 4, subject: 'ქართული ენა და ლიტერატურა', teacher: georgianTeacher._id, room: '112' },

      // 9-ბ sample week
      { className: '9-ბ', dayOfWeek: 1, lessonNumber: 1, subject: 'ქართული ენა და ლიტერატურა', teacher: georgianTeacher._id, room: '112' },
      { className: '9-ბ', dayOfWeek: 1, lessonNumber: 2, subject: 'მათემატიკა', teacher: mathTeacher._id, room: '204' },
      { className: '9-ბ', dayOfWeek: 2, lessonNumber: 1, subject: 'ინგლისური ენა', teacher: scienceTeacher._id, room: '305' },
      { className: '9-ბ', dayOfWeek: 3, lessonNumber: 2, subject: 'ინფორმატიკა', teacher: mathTeacher._id, room: '210' },
      { className: '9-ბ', dayOfWeek: 4, lessonNumber: 1, subject: 'ფიზიკა', teacher: scienceTeacher._id, room: '301' },
      { className: '9-ბ', dayOfWeek: 5, lessonNumber: 2, subject: 'ისტორია', teacher: georgianTeacher._id, room: '115' },
    ];

    await ScheduleItem.insertMany(
      scheduleRows.map((row) => ({
        ...row,
        startTime: slots[row.lessonNumber - 1][0],
        endTime: slots[row.lessonNumber - 1][1],
      }))
    );

    const d = getRecentSchoolDays(6);

    const entries = [
      // ლუკა კაპანაძე (9-ა)
      { student: luka._id, teacher: mathTeacher._id, className: '9-ა', subject: 'მათემატიკა', date: d[0], status: 'present', grade: 9, note: 'ამოცანები სწორად ამოხსნა.' },
      { student: luka._id, teacher: georgianTeacher._id, className: '9-ა', subject: 'ქართული ენა და ლიტერატურა', date: d[1], status: 'present', grade: 8, note: '' },
      { student: luka._id, teacher: scienceTeacher._id, className: '9-ა', subject: 'ინგლისური ენა', date: d[2], status: 'late', grade: 7, note: 'დააგვიანა 10 წუთით.' },
      { student: luka._id, teacher: scienceTeacher._id, className: '9-ა', subject: 'ფიზიკა', date: d[3], status: 'present', grade: 5, note: 'ფორმულები გადაიმეოროს.' },
      { student: luka._id, teacher: mathTeacher._id, className: '9-ა', subject: 'ინფორმატიკა', date: d[4], status: 'present', grade: 10, note: 'აქტიური მონაწილეობა გაკვეთილზე.' },
      { student: luka._id, teacher: georgianTeacher._id, className: '9-ა', subject: 'ისტორია', date: d[4], status: 'absent', grade: null, note: '' },
      { student: luka._id, teacher: mathTeacher._id, className: '9-ა', subject: 'მათემატიკა', date: d[5], status: 'present', grade: 8, note: '' },

      // მარიამ ლომიძე (9-ა)
      { student: mariam._id, teacher: mathTeacher._id, className: '9-ა', subject: 'მათემატიკა', date: d[0], status: 'present', grade: 10, note: '' },
      { student: mariam._id, teacher: georgianTeacher._id, className: '9-ა', subject: 'ქართული ენა და ლიტერატურა', date: d[1], status: 'present', grade: 9, note: 'კარგი ანალიზი.' },
      { student: mariam._id, teacher: scienceTeacher._id, className: '9-ა', subject: 'ინგლისური ენა', date: d[2], status: 'present', grade: 10, note: '' },
      { student: mariam._id, teacher: scienceTeacher._id, className: '9-ა', subject: 'ფიზიკა', date: d[3], status: 'present', grade: 8, note: '' },
      { student: mariam._id, teacher: mathTeacher._id, className: '9-ა', subject: 'მათემატიკა', date: d[5], status: 'present', grade: 9, note: '' },

      // სანდრო ჩიხლაძე (9-ა)
      { student: sandro._id, teacher: mathTeacher._id, className: '9-ა', subject: 'მათემატიკა', date: d[0], status: 'late', grade: 6, note: '' },
      { student: sandro._id, teacher: georgianTeacher._id, className: '9-ა', subject: 'ქართული ენა და ლიტერატურა', date: d[1], status: 'absent', grade: null, note: '' },
      { student: sandro._id, teacher: scienceTeacher._id, className: '9-ა', subject: 'ფიზიკა', date: d[3], status: 'present', grade: 4, note: 'დამატებითი მომზადება სჭირდება.' },
      { student: sandro._id, teacher: mathTeacher._id, className: '9-ა', subject: 'ინფორმატიკა', date: d[4], status: 'present', grade: 9, note: '' },

      // ანა გოგოლაძე (9-ა)
      { student: ana._id, teacher: mathTeacher._id, className: '9-ა', subject: 'მათემატიკა', date: d[0], status: 'present', grade: 9, note: '' },
      { student: ana._id, teacher: georgianTeacher._id, className: '9-ა', subject: 'ისტორია', date: d[4], status: 'present', grade: 10, note: 'სანიმუშო პრეზენტაცია.' },
      { student: ana._id, teacher: mathTeacher._id, className: '9-ა', subject: 'მათემატიკა', date: d[5], status: 'present', grade: 10, note: '' },

      // დავით წიკლაური (9-ბ)
      { student: davit._id, teacher: mathTeacher._id, className: '9-ბ', subject: 'მათემატიკა', date: d[1], status: 'present', grade: 7, note: '' },
      { student: davit._id, teacher: georgianTeacher._id, className: '9-ბ', subject: 'ქართული ენა და ლიტერატურა', date: d[3], status: 'present', grade: 8, note: '' },
    ];

    await JournalEntry.insertMany(entries);

    await Homework.insertMany([
      {
        teacher: mathTeacher._id,
        className: '9-ა',
        subject: 'მათემატიკა',
        title: 'კვადრატული განტოლებები',
        description: 'სახელმძღვანელოს გვ. 84, ამოცანები #12–#18. ამოხსნის ნაბიჯები ჩაწერეთ რვეულში.',
        dueDate: getFutureSchoolDay(2),
      },
      {
        teacher: georgianTeacher._id,
        className: '9-ა',
        subject: 'ქართული ენა და ლიტერატურა',
        title: 'მოკლე ესე ტექსტის ანალიზზე',
        description: 'დაწერეთ 1-გვერდიანი მსჯელობა გაკვეთილზე განხილული ნაწარმოების მთავარ თემაზე.',
        dueDate: getFutureSchoolDay(3),
      },
      {
        teacher: scienceTeacher._id,
        className: '9-ა',
        subject: 'ფიზიკა',
        title: 'ნიუტონის კანონები',
        description: 'გადაიმეორეთ მეორე და მესამე კანონი და შეასრულეთ სამუშაო რვეულის დავალება #5.',
        dueDate: getFutureSchoolDay(4),
      },
      {
        teacher: scienceTeacher._id,
        className: '9-ა',
        subject: 'ინგლისური ენა',
        title: 'Reading & Vocabulary (Unit 4)',
        description: 'წაიკითხეთ ტექსტი გვ. 42-ზე და შეადგინეთ 8 წინადადება ახალი ლექსიკით.',
        dueDate: getFutureSchoolDay(1),
      },
      {
        teacher: mathTeacher._id,
        className: '9-ბ',
        subject: 'მათემატიკა',
        title: 'ალგებრული გამოსახულებების გამარტივება',
        description: 'სავარჯიშოები #4–#9 გვ. 76-დან.',
        dueDate: getFutureSchoolDay(2),
      },
    ]);

    console.log('Seed completed successfully.');
    console.log('Demo logins:');
    console.log('  Teacher: nino.beridze@school.ge / Teacher123!');
    console.log('  Student: luka.kapanadze@school.ge / Student123! (Code: ST-101)');
    console.log('  Parent:  elene.kapanadze@school.ge / Parent123!');
  } catch (error) {
    console.error('Seed failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seed();