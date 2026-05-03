import mongoose from "mongoose";

const { Schema } = mongoose;

const waitingSchema = new Schema(
  {
    roomId: {
      type: String,
      required: true,
      unique: true
    },

   
    entries: [
  {
    studentId: { type: String, required: true },
    priorityScore: { type: Number, required: true },
    appliedAt: { type: Date, default: Date.now }
  }
],
  },
    
  { timestamps: true }
);



// export
const waitinglist = mongoose.model("waitinglist", waitingSchema);
export default waitinglist;