import mongoose, { Types } from "mongoose";

export interface IComment {
  content: string;
  postId: Types.ObjectId;
  parentId: Types.ObjectId | null;
  createdBy: Types.ObjectId;
}

const commentSchema = new mongoose.Schema<IComment>(
  {
    content: { type: String, trim: true, minLength: 1, maxLength: 1000, required: true },
    postId: { type: mongoose.Schema.Types.ObjectId, ref: "Post", required: true },
    parentId: { type: mongoose.Schema.Types.ObjectId, ref: "Comment", default: null, immutable: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true, id: false, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

commentSchema.index({ postId: 1, parentId: 1, createdAt: -1 });
commentSchema.index({ parentId: 1, createdAt: 1 });

commentSchema.virtual("repliesCount", {
  ref: "Comment",
  localField: "_id",
  foreignField: "parentId",
  count: true,
});

const commentModel = mongoose.model<IComment>("Comment", commentSchema);
export default commentModel;
