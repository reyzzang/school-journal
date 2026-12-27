import mongoose from 'mongoose';

const journalEntrySchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'მოსწავლე სავალდებულოა.'],
    },
    teacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'მასწავლებელი სავალდებულოა.'],
    },
    className: {
      type: String,
      required: [true, 'კლასი სავალდებულოა.'],
      trim: true,
    },
    subject: {
      type: String,
      required: [true, 'საგანი სავალდებულოა.'],
      trim: true,
      maxlength: [80, 'საგნის დასახელება ძალიან გრძელია.'],
    },
    date: {
      type: String,
      required: [true, 'თარიღი სავალდებულოა.'],
      match: [/^\d{4}-\d{2}-\d{2}$/, 'თარიღი უნდა იყოს YYYY-MM-DD ფორმატში.'],
    },
    status: {
      type: String,
      enum: {
        values: ['present', 'absent', 'late'],
        message: 'დასწრების სტატუსი არასწორია.',
      },
      default: 'present',
      required: true,
    },
    grade: {
      type: Number,
      default: null,
      min: [1, 'ნიშანი უნდა იყოს 1-დან 10-მდე.'],
      max: [10, 'ნიშანი უნდა იყოს 1-დან 10-მდე.'],
      validate: {
        validator: (value) => value === null || Number.isInteger(value),
        message: 'ნიშანი უნდა იყოს მთელი რიცხვი 1-დან 10-მდე.',
      },
    },
    note: {
      type: String,
      trim: true,
      maxlength: [300, 'შენიშვნა არ უნდა აღემატებოდეს 300 სიმბოლოს.'],
      default: '',
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
  }
);

journalEntrySchema.index({ student: 1, subject: 1, date: -1 });
journalEntrySchema.index({ className: 1, subject: 1, date: -1 });

const JournalEntry = mongoose.model('JournalEntry', journalEntrySchema);
export default JournalEntry;