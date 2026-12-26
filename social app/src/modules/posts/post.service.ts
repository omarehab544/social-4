import type { Request, Response } from "express";
import { AppError } from "../../common/utils/globalErrorHandling.js";
import { PostRepository } from "../../DB/repositories/post.repository.js";
import { CommentRepository } from "../../DB/repositories/comment.repository.js";
import { AUTHOR_POPULATE, canViewUserContent, getVisiblePost } from "./post.helper.js";
import { UserRepository } from "../../DB/repositories/user.repository.js";
import { removeNotifications } from "../notifications/notification.helper.js";
import { NotificationTypeEnum } from "../../common/enum/notification.enum.js";
import followModel from "../../DB/models/followModel.js";
import { FollowStatusEnum } from "../../common/enum/user.enum.js";
import {
  createPostSchema,
  paginationQuery,
  updatePostSchema,
  type PostIdDto,
  type UserPostsDto,
} from "./post.validation.js";

class PostService {
  private readonly _postRepo = new PostRepository();
  private readonly _commentRepo = new CommentRepository();
  private readonly _userRepo = new UserRepository();

  //===============================createPost==========================================

  createPost = async (req: Request, res: Response) => {
    const { content } = createPostSchema.body.parse(req.body);

    const post = await this._postRepo.create({ content, createdBy: req.user!._id });

    res.status(201).json({ message: "post created", post });
  };

  //===============================getMyPosts==========================================

  getMyPosts = async (req: Request, res: Response) => {
    const { page, limit } = paginationQuery.parse(req.query);
    const filter = { createdBy: req.user!._id };

    const [posts, total] = await Promise.all([
      this._postRepo.find({
        filter,
        options: { sort: { createdAt: -1 }, skip: (page - 1) * limit, limit, populate: AUTHOR_POPULATE },
      }),
      this._postRepo.countDocuments({ filter }),
    ]);

    res.status(200).json({
      message: "done",
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      posts,
    });
  };

  //===============================getFeed==========================================

  getFeed = async (req: Request, res: Response) => {
    const { page, limit } = paginationQuery.parse(req.query);
    const me = req.user!._id;

    const following = await followModel
      .find({ follower: me, status: FollowStatusEnum.accepted })
      .distinct("following");
    const filter = { createdBy: { $in: [me, ...following] } };

    const [posts, total] = await Promise.all([
      this._postRepo.find({
        filter,
        options: { sort: { createdAt: -1, _id: -1 }, skip: (page - 1) * limit, limit, populate: AUTHOR_POPULATE },
      }),
      this._postRepo.countDocuments({ filter }),
    ]);

    res.status(200).json({
      message: "done",
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      posts,
    });
  };

  //===============================getUserPosts==========================================

  getUserPosts = async (req: Request, res: Response) => {
    const { userId } = req.params as UserPostsDto;
    const { page, limit } = paginationQuery.parse(req.query);

    const author = await this._userRepo.findOne({
      filter: { _id: userId, isConfirmed: true },
      projection: { _id: 1 },
    });
    if (!author) throw new AppError("user not exist", 404);

    if (!(await canViewUserContent(req.user!._id, author._id))) {
      throw new AppError("this account is private", 403);
    }

    const filter = { createdBy: author._id };

    const [posts, total] = await Promise.all([
      this._postRepo.find({
        filter,
        options: { sort: { createdAt: -1, _id: -1 }, skip: (page - 1) * limit, limit, populate: AUTHOR_POPULATE },
      }),
      this._postRepo.countDocuments({ filter }),
    ]);

    res.status(200).json({
      message: "done",
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      posts,
    });
  };

  //===============================getPost==========================================

  getPost = async (req: Request, res: Response) => {
    const { postId } = req.params as PostIdDto;

    const post = await getVisiblePost(postId, req.user!._id);
    await post.populate(AUTHOR_POPULATE);

    res.status(200).json({ message: "done", post });
  };

  //===============================updatePost==========================================

  updatePost = async (req: Request, res: Response) => {
    const { postId } = req.params as PostIdDto;
    const { content } = updatePostSchema.body.parse(req.body);

    const post = await this._postRepo.findById({ id: postId });
    if (!post) throw new AppError("post not found", 404);

    if (!post.createdBy.equals(req.user!._id)) {
      throw new AppError("only the post owner can update this post", 403);
    }

    post.content = content;
    await post.save();

    res.status(200).json({ message: "post updated", post });
  };

  //===============================deletePost==========================================

  deletePost = async (req: Request, res: Response) => {
    const { postId } = req.params as PostIdDto;

    const post = await this._postRepo.findById({ id: postId });
    if (!post) throw new AppError("post not found", 404);

    if (!post.createdBy.equals(req.user!._id)) {
      throw new AppError("only the post owner can delete this post", 403);
    }

    await post.deleteOne();
    await this._commentRepo.deleteMany({ filter: { postId: post._id } });
    await removeNotifications({
      target_id: post._id,
      type: { $in: [NotificationTypeEnum.comment, NotificationTypeEnum.reply] },
    });

    res.status(200).json({ message: "post deleted" });
  };
}

export default new PostService();
