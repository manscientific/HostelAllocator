import mongoose from "mongoose";

const { Schema } = mongoose;

const studentSchema = new Schema(
  {
    studentId: {
      type: String,
      required: true,
      unique: true
    },

    name: {
      type: String,
      required: true
    },

    email: {
      type: String,
      required: true,
      unique: true
    },

    gender: {
      type: String,
      enum: ["male", "female"],
      required: true
    },

    year: {
      type: Number,
      enum: [1, 2, 3, 4],
      required: false
    },

    cgpa: {
      type: Number,
      min: 0,
      max: 10,
      required: true
    },

    department: {
      type: String,
      required: true
    },

    studentType: {
      type: String,
      enum: ["exchange", "regular"],
      default: "regular"
    },

    priorityScore: {
      type: Number,
      default: 0
    },

    appliedAt: {
      type: Date,
      default: Date.now
    }
  },
  { timestamps: true }
);


const Student = mongoose.model("Student", studentSchema);
const ExchangeStudent = Student.discriminator(
  "ExchangeStudent",
  new Schema({ homeUniversity: { type: String, required: true } })
);

export { Student, ExchangeStudent };