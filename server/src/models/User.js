import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'სახელი და გვარი სავალდებულოა.'],
      trim: true,
      minlength: [2, 'სახელი და გვარი უნდა შეიცავდეს მინიმუმ 2 სიმბოლოს.'],
      maxlength: [100, 'სახელი და გვარი არ უნდა აღემატებოდეს 100 სიმბოლოს.'],
    },
    email: {
      type: String,
      required: [true, 'ელფოსტა სავალდებულოა.'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'შეიყვანეთ ვალიდური ელფოსტის მისამართი.'],
    },
    password: {
      type: String,
      required: [true, 'პაროლი სავალდებულოა.'],
      minlength: [6, 'პაროლი უნდა შეიცავდეს მინიმუმ 6 სიმბოლოს.'],
      select: false,
    },
    role: {
      type: String,
      enum: {
        values: ['teacher', 'student', 'parent'],
        message: 'არასწორი მომხმარებლის როლი.',
      },
      required: [true, 'როლის არჩევა სავალდებულოა.'],
    },
    className: {
      type: String,
      trim: true,
      default: '',
    },
    teachingClasses: {
      type: [String],
      default: [],
    },
    subjects: {
      type: [String],
      default: [],
    },
    studentCode: {
      type: String,
      trim: true,
      uppercase: true,
      unique: true,
      sparse: true,
    },
    linkedStudentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.password;
        delete ret.__v;
        return ret;
      },
    },
  }
);

userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

const User = mongoose.model('User', userSchema);
export default User;