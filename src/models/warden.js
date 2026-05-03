import mongoose from "mongoose";
import bcrypt from "bcrypt";

const { Schema } = mongoose;

const wardenSchema = new Schema(
  {
    wardenId: {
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

    password:{
        type:String,
        required:true,

    }
  },
  { timestamps: true }
);


const warden = mongoose.model("warden", wardenSchema);
wardenSchema.pre("save", async function(next) {
  if(!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

export { warden};