import mongoose from "mongoose";

const { Schema } = mongoose;

const AllocationSchema = new Schema(
  {
    studentId: {
      type: String,
      required: true,
      unique: true
    },

   roomId: {
      type: String,
      required: true,
      
    },

   

    status: {
      type: String,
      enum: ["active", "cancelled"],
      default:"active",
      required: true
    },


  },
  { timestamps: true }
);
AllocationSchema.index({ roomId: 1 });

const Allocation = mongoose.model("Allocation", AllocationSchema);


export { Allocation };