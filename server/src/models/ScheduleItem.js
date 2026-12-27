import mongoose from 'mongoose';

const scheduleItemSchema = new mongoose.Schema(
  {
    className: {
      type: String,
      required: true,
      trim: true,
    },
    dayOfWeek: {
      type: Number,
      required: true,
      min: 1,
      max: 5, // 1 = ორშაბათი ... 5 = პარასკევი
    },
    lessonNumber: {
      type: Number,
      required: true,
      min: 1,
      max: 7,
    },
    startTime: {
      type: String,
      required: true,
      match: [/^\d{2}:\d{2}$/, 'დრო უნდა იყოს HH:MM ფორმატში.'],
    },
    endTime: {
      type: String,
      required: true,
      match: [/^\d{2}:\d{2}$/, 'დრო უნდა იყოს HH:MM ფორმატში.'],
    },
    subject: {
      type: String,
      required: true,
      trim: true,
    },
    teacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    room: {
      type: String,
      trim: true,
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

scheduleItemSchema.index(
  { className: 1, dayOfWeek: 1, lessonNumber: 1 },
  { unique: true }
);

const ScheduleItem = mongoose.model('ScheduleItem', scheduleItemSchema);
export default ScheduleItem;