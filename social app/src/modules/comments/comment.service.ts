import type { Request, Response } from "express";
import type { Types } from "mongoose";
import { AppError } from "../../common/utils/globalErrorHandling.js";
import { CommentRepository } from "../../DB/repositories/comment.repository.js";
import { PostRepository } from "../../DB/repositories/post.repository.js";
import { AUTHOR_POPULATE, getVisiblePost } from "../posts/post.helper.js";
import { paginationQuery } from "../posts/post.validation.js";
import { notify, removeNotifications } from "../notifications/notification.helper.js";
import { NotificationTypeEnum } from "../../common/enum/notification.enum.js";
import {
  commentBody,
  createCommentBody,
  type CommentParamsDto,
  type PostParamsDto,
} from "./comment.validation.js";

const COMMENT_POPULATE = [AUTHOR_POPULATE, { path: "repliesCount" }];

class CommentService {
  private readonly _commentRepo = new CommentRepository();
  private readonly _postRepo = new PostRepository();

  private getThreadIds = async (rootId: Types.ObjectId) => {
    const ids = [rootId];
    let level = [rootId];

    while (level.length) {
      const replies = await this._commentRepo.find({
        filter: { parentId: { $in: level } },
        options: { select: "_id" },
      });
      level = replies.map((reply) => reply._id);
      ids.push(...level);
    }

    return ids;
  };

  //===============================createComment==========================================

  createComment = async (req: Request, res: Response) => {
    const { postId } = req.params as PostParamsDto;
    const { content, parentId } = createCommentBody.parse(req.body);

    const post = await getVisiblePost(postId, req.user!._id);

    const parent = parentId
      ? await this._commentRepo.findOne({ filter: { _id: parentId, postId: post._id } })
      : null;
    if (parentId && !parent) throw new AppError("parent comment not found", 404);

    const comment = await this._commentRepo.create({
      content,
      postId: post._id,
      parentId: parent?._id ?? null,
      createdBy: req.user!._id,
    });

    await notify({
      recipient_id: parent ? parent.createdBy : post.createdBy,
      sender_id: req.user!._id,
      type: parent ? NotificationTypeEnum.reply : NotificationTypeEnum.comment,
      target_id: post._id,
      comment_id: comment._id,
    });

    res.status(201).json({ message: parent ? "reply created" : "comment created", comment });
  };

  //===============================getPostComments==========================================

  getPostComments = async (req: Request, res: Response) => {
    const { postId } = req.params as PostParamsDto;
    const { page, limit } = paginationQuery.parse(req.query);

    const post = await getVisiblePost(postId, req.user!._id);
    const filter = { postId: post._id, parentId: null };

    const [comments, total] = await Promise.all([
      this._commentRepo.find({
        filter,
        options: { sort: { createdAt: -1, _id: -1 }, skip: (page - 1) * limit, limit, populate: COMMENT_POPULATE },
      }),
      this._commentRepo.countDocuments({ filter }),
    ]);

    res.status(200).json({
      message: "done",
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      comments,
    });
  };

  //===============================getCommentReplies==========================================

  getCommentReplies = async (req: Request, res: Response) => {
    const { postId, commentId } = req.params as CommentParamsDto;
    const { page, limit } = paginationQuery.parse(req.query);

    const post = await getVisiblePost(postId, req.user!._id);

    const comment = await this._commentRepo.findOne({ filter: { _id: commentId, postId: post._id } });
    if (!comment) throw new AppError("comment not found", 404);

    const filter = { postId: post._id, parentId: comment._id };

    const [replies, total] = await Promise.all([
      this._commentRepo.find({
        filter,
        options: { sort: { createdAt: 1, _id: 1 }, skip: (page - 1) * limit, limit, populate: COMMENT_POPULATE },
      }),
      this._commentRepo.countDocuments({ filter }),
    ]);

    res.status(200).json({
      message: "done",
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      replies,
    });
  };

  //===============================getComment==========================================

  getComment = async (req: Request, res: Response) => {
    const { postId, commentId } = req.params as CommentParamsDto;

    const post = await getVisiblePost(postId, req.user!._id);

    const comment = await this._commentRepo.findOne({
      filter: { _id: commentId, postId: post._id },
      options: { populate: COMMENT_POPULATE },
    });
    if (!comment) throw new AppError("comment not found", 404);

    res.status(200).json({ message: "done", comment });
  };

  //===============================updateComment==========================================

  updateComment = async (req: Request, res: Response) => {
    const { postId, commentId } = req.params as CommentParamsDto;
    const { content } = commentBody.parse(req.body);

    const comment = await this._commentRepo.findOne({ filter: { _id: commentId, postId } });
    if (!comment) throw new AppError("comment not found", 404);

    if (!comment.createdBy.equals(req.user!._id)) {
      throw new AppError("only the comment owner can update this comment", 403);
    }

    comment.content = content;
    await comment.save();

    res.status(200).json({ message: "comment updated", comment });
  };

  //===============================deleteComment==========================================

  deleteComment = async (req: Request, res: Response) => {
    const { postId, commentId } = req.params as CommentParamsDto;
    const me = req.user!._id;

    const post = await this._postRepo.findById({ id: postId });
    if (!post) throw new AppError("post not found", 404);

    const comment = await this._commentRepo.findOne({ filter: { _id: commentId, postId: post._id } });
    if (!comment) throw new AppError("comment not found", 404);

    if (!comment.createdBy.equals(me) && !post.createdBy.equals(me)) {
      throw new AppError("only the comment owner or the post owner can delete this comment", 403);
    }

    const ids = await this.getThreadIds(comment._id);

    await this._commentRepo.deleteMany({ filter: { _id: { $in: ids } } });
    await removeNotifications({ comment_id: { $in: ids } });

    res.status(200).json({ message: "comment deleted", deletedReplies: ids.length - 1 });
  };
}

export default new CommentService();
