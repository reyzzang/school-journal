import mongoose from 'mongoose';

const homeworkSchema = new mongoose.Schema(
  {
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
    title: {
      type: String,
      required: [true, 'დავალების სათაური სავალდებულოა.'],
      trim: true,
      minlength: [2, 'სათაური უნდა შეიცავდეს მინიმუმ 2 სიმბოლოს.'],
      maxlength: [120, 'სათაური არ უნდა აღემატებოდეს 120 სიმბოლოს.'],
    },
    description: {
      type: String,
      required: [true, 'დავალების აღწერა სავალდებულოა.'],
      trim: true,
      minlength: [5, 'აღწერა უნდა შეიცავდეს მინიმუმ 5 სიმბოლოს.'],
      maxlength: [2000, 'აღწერა არ უნდა აღემატებოდეს 2000 სიმბოლოს.'],
    },
    dueDate: {
      type: String,
      required: [true, 'ჩაბარების ვადა სავალდებულოა.'],
      match: [/^\d{4}-\d{2}-\d{2}$/, 'თარიღი უნდა იყოს YYYY-MM-DD ფორმატში.'],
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

homeworkSchema.index({ className: 1, dueDate: 1 });

const Homework = mongoose.model('Homework', homeworkSchema);
export default Homework;