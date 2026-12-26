import type { Types } from "mongoose";
import followModel from "../../DB/models/followModel.js";
import { FollowStatusEnum } from "../../common/enum/user.enum.js";
import { AppError } from "../../common/utils/globalErrorHandling.js";
import { PostRepository } from "../../DB/repositories/post.repository.js";
import { UserRepository } from "../../DB/repositories/user.repository.js";

const postRepo = new PostRepository();
const userRepo = new UserRepository();

export const AUTHOR_POPULATE = { path: "createdBy", select: "fName lName profileImage" };

export const canViewUserContent = async (viewerId: Types.ObjectId, authorId: Types.ObjectId) => {
  if (viewerId.equals(authorId)) return true;

  const author = await userRepo.findById({ id: authorId, projection: { isPrivate: 1 } });
  if (!author) return false;
  if (!author.isPrivate) return true;

  const follow = await followModel.exists({
    follower: viewerId,
    following: authorId,
    status: FollowStatusEnum.accepted,
  });
  return !!follow;
};

export const getVisiblePost = async (postId: string, viewerId: Types.ObjectId) => {
  const post = await postRepo.findById({ id: postId });
  if (!post) throw new AppError("post not found", 404);

  if (!(await canViewUserContent(viewerId, post.createdBy))) {
    throw new AppError("this account is private", 403);
  }

  return post;
};
