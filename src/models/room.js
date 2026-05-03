import mongoose from "mongoose";

const { Schema } = mongoose;

const roomSchema = new Schema(
  {
    roomId: {
      type: String,
      required: true,
      unique: true
    },

    type: {
      type: String,
      enum: ["single", "shared"],
      required: true
    },

    capacity: {
      type: Number,
      required: true
    },

    gender: {
      type: String,
      enum: ["male", "female", "any"],
      required: true
    },

    departmentTag: {
      type: String,
      default: "any"
    },

    occupants: [
      {
         type: String  // studentId store kar rahe ho
      }
    ],

    isAvailable: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

// virtuals
roomSchema.virtual("currentOccupancy").get(function () {
  return this.occupants.length;
});

roomSchema.virtual("isFull").get(function () {
  return this.occupants.length >= this.capacity;
});

// virtuals ko response me include karna
roomSchema.set("toJSON", { virtuals: true });
roomSchema.set("toObject", { virtuals: true });

// export
const Room = mongoose.model("Room", roomSchema);
export default Room;