import mongoose, { type HydratedDocument, Types } from "mongoose";
import { FollowStatusEnum } from "../../common/enum/user.enum.js";
import { AppError } from "../../common/utils/globalErrorHandling.js";

export interface IFollow {
  follower: Types.ObjectId;
  following: Types.ObjectId;
  status: FollowStatusEnum;
}

const followSchema = new mongoose.Schema<IFollow>(
  {
    follower: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    following: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    status: {
      type: String,
      enum: Object.values(FollowStatusEnum),
      default: FollowStatusEnum.accepted,
    },
  },
  { timestamps: true }
);

followSchema.index({ follower: 1, following: 1 }, { unique: true });

//===============================hooks==========================================


followSchema.pre("validate", (function (this: HydratedDocument<IFollow>) {
  if (this.follower && this.following && this.follower.equals(this.following)) {
    throw new AppError("you can't follow yourself", 400);
  }
}) as any);


followSchema.post("save", (function (error: any, _doc: any, next: (err?: Error) => void) {
  if (error?.name === "MongoServerError" && error.code === 11000) {
    return next(new AppError("you already follow this user", 409));
  }
  next(error);
}) as any);

const followModel = mongoose.model<IFollow>("Follow", followSchema);
export default followModel;
