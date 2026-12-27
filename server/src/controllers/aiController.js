import mongoose from 'mongoose';
import { GoogleGenAI } from '@google/genai';
import JournalEntry from '../models/JournalEntry.js';
import Homework from '../models/Homework.js';
import User from '../models/User.js';
import {
  calculateStudentMetrics,
  getTbilisiDateInfo,
  teacherCanAccessClass,
} from '../utils/schoolHelpers.js';

const DIFFICULTY_LABELS = {
  easy: 'მარტივი',
  medium: 'საშუალო',
  hard: 'რთული',
};

const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    const err = new Error('AI სერვისი დროებით გამორთულია: GEMINI_API_KEY არ არის მითითებული.');
    err.statusCode = 503;
    throw err;
  }

  const rawModel = (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim();
  const model = rawModel.replace(/^models\//, '');

  return {
    ai: new GoogleGenAI({ apiKey }),
    model,
  };
};

const mapGeminiError = (error) => {
  if (error.statusCode) return error;

  const status = error?.status || error?.response?.status;
  const rawMessage = String(error?.message || '');

  if (status === 429 || rawMessage.includes('429') || rawMessage.toLowerCase().includes('quota')) {
    const err = new Error('AI სერვისის მოთხოვნების ლიმიტი დროებით ამოიწურა. სცადეთ მოგვიანებით.');
    err.statusCode = 429;
    return err;
  }

  if (status === 404 || rawMessage.includes('404') || rawMessage.toLowerCase().includes('not found')) {
    const err = new Error('მითითებული Gemini მოდელი მიუწვდომელია. გადაამოწმეთ GEMINI_MODEL სერვერზე.');
    err.statusCode = 502;
    return err;
  }

  if (status === 401 || status === 403 || rawMessage.toLowerCase().includes('api key')) {
    const err = new Error('Gemini API გასაღები არავალიდურია ან შეზღუდულია.');
    err.statusCode = 502;
    return err;
  }

  const err = new Error('AI პასუხის გენერირება ვერ მოხერხდა. სცადეთ თავიდან.');
  err.statusCode = 502;
  return err;
};

const extractJsonObject = (rawText) => {
  const cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (!match) return null;
    try {
      return JSON.parse(match[0]);
    } catch {
      return null;
    }
  }
};

export const generateProgressSummary = async (req, res, next) => {
  try {
    const { studentId, focusNote = '' } = req.body || {};

    if (typeof focusNote !== 'string' || focusNote.trim().length > 300) {
      return res.status(400).json({
        success: false,
        message: 'დამატებითი შეკითხვა არ უნდა აღემატებოდეს 300 სიმბოლოს.',
      });
    }

    let targetStudent = null;

    if (req.user.role === 'student') {
      targetStudent = req.user;
    } else if (req.user.role === 'parent') {
      if (!req.user.linkedStudentId) {
        return res.status(400).json({
          success: false,
          message: 'მშობლის ანგარიშზე მოსწავლე არ არის მიბმული.',
        });
      }
      targetStudent = await User.findById(req.user.linkedStudentId).select(
        'fullName className studentCode'
      );
    } else if (req.user.role === 'teacher') {
      if (typeof studentId !== 'string' || !mongoose.isValidObjectId(studentId.trim())) {
        return res.status(400).json({
          success: false,
          message: 'აირჩიეთ მოსწავლე ანალიზისთვის.',
        });
      }
      targetStudent = await User.findOne({ _id: studentId.trim(), role: 'student' }).select(
        'fullName className studentCode'
      );
      if (targetStudent && !teacherCanAccessClass(req.user, targetStudent.className)) {
        return res.status(403).json({
          success: false,
          message: 'ამ მოსწავლის მონაცემებზე წვდომა არ გაქვთ.',
        });
      }
    }

    if (!targetStudent) {
      return res.status(404).json({
        success: false,
        message: 'მოსწავლე ვერ მოიძებნა.',
      });
    }

    const { today } = getTbilisiDateInfo();

    const [entries, upcomingHomework] = await Promise.all([
      JournalEntry.find({ student: targetStudent._id })
        .sort({ date: -1, createdAt: -1 })
        .limit(40),
      Homework.find({
        className: targetStudent.className,
        dueDate: { $gte: today },
      })
        .sort({ dueDate: 1 })
        .limit(6),
    ]);

    const metrics = calculateStudentMetrics(entries);

    if (entries.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'ამ მოსწავლეზე ანალიზისთვის ჟურნალში ჩანაწერები ჯერ არ არის.',
      });
    }

    const { ai, model } = getGeminiClient();

    const subjectLines = metrics.subjectAverages
      .map(
        (item) =>
          `- ${item.subject}: საშუალო ${item.average ?? 'არა'}, ბოლო ნიშანი ${
            item.latestGrade ?? 'არა'
          }, გაცდენა ${item.absentCount}, დაგვიანება ${item.lateCount}`
      )
      .join('\n');

    const homeworkLines =
      upcomingHomework.length > 0
        ? upcomingHomework
            .map((hw) => `- ${hw.subject}: ${hw.title} (ვადა: ${hw.dueDate})`)
            .join('\n')
        : 'მოახლოებული დავალებები არ არის.';

    const noteLines = entries
      .filter((entry) => entry.note)
      .slice(0, 5)
      .map((entry) => `- ${entry.date}, ${entry.subject}: ${entry.note}`)
      .join('\n');

    const audience =
      req.user.role === 'parent'
        ? 'მშობელს'
        : req.user.role === 'teacher'
          ? 'მასწავლებელს'
          : 'მოსწავლეს';

    const prompt = `
შენ ხარ სასკოლო აკადემიური კონსულტანტი. მოამზადე მოკლე, მკაფიო და პრაქტიკული შეჯამება ქართულ ენაზე, მიმართული ${audience}.

მკაცრი წესები:
- გამოიყენე მხოლოდ ქვემოთ მოცემული რეალური მონაცემები. არ გამოიგონო ახალი ნიშნები, გაცდენები ან საგნები.
- არ გამოიყენო ემოჯიები, Markdown ცხრილები ან ზედმეტი დეკორატიული სიმბოლოები.
- ტექსტი დაყავი 3 მოკლე სექციად სათაურებით:
  1. ზოგადი სურათი
  2. ძლიერი მხარეები და საყურადღებო საგნები
  3. კონკრეტული რეკომენდაციები (3 პუნქტი)

მონაცემები:
მოსწავლე: ${targetStudent.fullName} (კლასი: ${targetStudent.className})
ჩანაწერების რაოდენობა: ${metrics.totalEntries}
საერთო საშუალო ქულა: ${metrics.averageGrade ?? 'არა'}
დასწრების მაჩვენებელი: ${metrics.attendanceRate ?? 0}% (დაესწრო: ${metrics.presentCount}, დააგვიანა: ${metrics.lateCount}, გააცდინა: ${metrics.absentCount})

საგნების მიხედვით:
${subjectLines}

მასწავლებლის ბოლო შენიშვნები:
${noteLines || 'შენიშვნები არ არის.'}

მოახლოებული საშინაო დავალებები:
${homeworkLines}

${focusNote.trim() ? `მომხმარებლის დამატებითი შეკითხვა: ${focusNote.trim()}` : ''}
`.trim();

    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        temperature: 0.4,
      },
    });

    const summary = response?.text?.trim();
    if (!summary) {
      const err = new Error('AI-მ ცარიელი პასუხი დააბრუნა. სცადეთ თავიდან.');
      err.statusCode = 502;
      throw err;
    }

    return res.json({
      success: true,
      data: {
        student: {
          _id: targetStudent._id,
          fullName: targetStudent.fullName,
          className: targetStudent.className,
        },
        summary,
        metrics,
        model,
        generatedAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    next(mapGeminiError(error));
  }
};

export const generateHomeworkDraft = async (req, res, next) => {
  try {
    const { subject, className, topic, difficulty = 'medium' } = req.body || {};

    if (typeof subject !== 'string' || subject.trim().length < 2 || subject.trim().length > 80) {
      return res.status(400).json({
        success: false,
        message: 'მიუთითეთ საგნის დასახელება (2–80 სიმბოლო).',
      });
    }

    if (typeof className !== 'string' || className.trim().length < 2 || className.trim().length > 20) {
      return res.status(400).json({
        success: false,
        message: 'მიუთითეთ კლასი (მაგ: 9-ა).',
      });
    }

    if (!teacherCanAccessClass(req.user, className.trim())) {
      return res.status(403).json({
        success: false,
        message: 'ამ კლასისთვის დავალების გენერაციის უფლება არ გაქვთ.',
      });
    }

    if (typeof topic !== 'string' || topic.trim().length < 2 || topic.trim().length > 160) {
      return res.status(400).json({
        success: false,
        message: 'მიუთითეთ თემა (2–160 სიმბოლო).',
      });
    }

    const normalizedDifficulty = DIFFICULTY_LABELS[difficulty] ? difficulty : 'medium';
    const { ai, model } = getGeminiClient();

    const prompt = `
შენ ხარ ქართული სკოლის მეთოდისტი. შეადგინე ერთი კარგად ჩამოყალიბებული საშინაო დავალება ქართულ ენაზე.

პარამეტრები:
- საგანი: ${subject.trim()}
- კლასი: ${className.trim()}
- თემა: ${topic.trim()}
- სირთულე: ${DIFFICULTY_LABELS[normalizedDifficulty]}

მოთხოვნები:
- დააბრუნე მხოლოდ ვალიდური JSON ობიექტი ზუსტად ორი ველით: "title" და "description".
- "title" იყოს მოკლე (მაქსიმუმ 90 სიმბოლო).
- "description" იყოს მკაფიო, ნაბიჯ-ნაბიჯ დავალება (3-დან 5 სავარჯიშო ან პუნქტი, 300–1200 სიმბოლო).
- არ გამოიყენო ემოჯიები.
`.trim();

    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        temperature: 0.6,
        responseMimeType: 'application/json',
      },
    });

    const rawText = response?.text?.trim();
    if (!rawText) {
      const err = new Error('AI-მ ცარიელი პასუხი დააბრუნა. სცადეთ თავიდან.');
      err.statusCode = 502;
      throw err;
    }

    const parsed = extractJsonObject(rawText);
    const title =
      typeof parsed?.title === 'string' && parsed.title.trim().length >= 2
        ? parsed.title.trim().slice(0, 120)
        : topic.trim().slice(0, 120);
    const description =
      typeof parsed?.description === 'string' && parsed.description.trim().length >= 5
        ? parsed.description.trim().slice(0, 2000)
        : rawText.slice(0, 2000);

    return res.json({
      success: true,
      data: {
        className: className.trim(),
        subject: subject.trim(),
        difficulty: normalizedDifficulty,
        title,
        description,
        model,
        generatedAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    next(mapGeminiError(error));
  }
};