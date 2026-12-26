import mongoose, { Types } from "mongoose";

export interface IPost {
  content: string;
  createdBy: Types.ObjectId;
}

const postSchema = new mongoose.Schema<IPost>(
  {
    content: { type: String, trim: true, minLength: 1, maxLength: 5000, required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

postSchema.index({ createdBy: 1, createdAt: -1 });

const postModel = mongoose.model<IPost>("Post", postSchema);
export default postModel;
