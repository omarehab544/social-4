"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const globalErrorHandling_js_1 = require("../../common/utils/globalErrorHandling.js");
const comment_repository_js_1 = require("../../DB/repositories/comment.repository.js");
const post_repository_js_1 = require("../../DB/repositories/post.repository.js");
const post_helper_js_1 = require("../posts/post.helper.js");
const post_validation_js_1 = require("../posts/post.validation.js");
const notification_helper_js_1 = require("../notifications/notification.helper.js");
const notification_enum_js_1 = require("../../common/enum/notification.enum.js");
const comment_validation_js_1 = require("./comment.validation.js");
const COMMENT_POPULATE = [post_helper_js_1.AUTHOR_POPULATE, { path: "repliesCount" }];
class CommentService {
    _commentRepo = new comment_repository_js_1.CommentRepository();
    _postRepo = new post_repository_js_1.PostRepository();
    getThreadIds = async (rootId) => {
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
    createComment = async (req, res) => {
        const { postId } = req.params;
        const { content, parentId } = comment_validation_js_1.createCommentBody.parse(req.body);
        const post = await (0, post_helper_js_1.getVisiblePost)(postId, req.user._id);
        const parent = parentId
            ? await this._commentRepo.findOne({ filter: { _id: parentId, postId: post._id } })
            : null;
        if (parentId && !parent)
            throw new globalErrorHandling_js_1.AppError("parent comment not found", 404);
        const comment = await this._commentRepo.create({
            content,
            postId: post._id,
            parentId: parent?._id ?? null,
            createdBy: req.user._id,
        });
        await (0, notification_helper_js_1.notify)({
            recipient_id: parent ? parent.createdBy : post.createdBy,
            sender_id: req.user._id,
            type: parent ? notification_enum_js_1.NotificationTypeEnum.reply : notification_enum_js_1.NotificationTypeEnum.comment,
            target_id: post._id,
            comment_id: comment._id,
        });
        res.status(201).json({ message: parent ? "reply created" : "comment created", comment });
    };
    //===============================getPostComments==========================================
    getPostComments = async (req, res) => {
        const { postId } = req.params;
        const { page, limit } = post_validation_js_1.paginationQuery.parse(req.query);
        const post = await (0, post_helper_js_1.getVisiblePost)(postId, req.user._id);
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
    getCommentReplies = async (req, res) => {
        const { postId, commentId } = req.params;
        const { page, limit } = post_validation_js_1.paginationQuery.parse(req.query);
        const post = await (0, post_helper_js_1.getVisiblePost)(postId, req.user._id);
        const comment = await this._commentRepo.findOne({ filter: { _id: commentId, postId: post._id } });
        if (!comment)
            throw new globalErrorHandling_js_1.AppError("comment not found", 404);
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
    getComment = async (req, res) => {
        const { postId, commentId } = req.params;
        const post = await (0, post_helper_js_1.getVisiblePost)(postId, req.user._id);
        const comment = await this._commentRepo.findOne({
            filter: { _id: commentId, postId: post._id },
            options: { populate: COMMENT_POPULATE },
        });
        if (!comment)
            throw new globalErrorHandling_js_1.AppError("comment not found", 404);
        res.status(200).json({ message: "done", comment });
    };
    //===============================updateComment==========================================
    updateComment = async (req, res) => {
        const { postId, commentId } = req.params;
        const { content } = comment_validation_js_1.commentBody.parse(req.body);
        const comment = await this._commentRepo.findOne({ filter: { _id: commentId, postId } });
        if (!comment)
            throw new globalErrorHandling_js_1.AppError("comment not found", 404);
        if (!comment.createdBy.equals(req.user._id)) {
            throw new globalErrorHandling_js_1.AppError("only the comment owner can update this comment", 403);
        }
        comment.content = content;
        await comment.save();
        res.status(200).json({ message: "comment updated", comment });
    };
    //===============================deleteComment==========================================
    deleteComment = async (req, res) => {
        const { postId, commentId } = req.params;
        const me = req.user._id;
        const post = await this._postRepo.findById({ id: postId });
        if (!post)
            throw new globalErrorHandling_js_1.AppError("post not found", 404);
        const comment = await this._commentRepo.findOne({ filter: { _id: commentId, postId: post._id } });
        if (!comment)
            throw new globalErrorHandling_js_1.AppError("comment not found", 404);
        if (!comment.createdBy.equals(me) && !post.createdBy.equals(me)) {
            throw new globalErrorHandling_js_1.AppError("only the comment owner or the post owner can delete this comment", 403);
        }
        const ids = await this.getThreadIds(comment._id);
        await this._commentRepo.deleteMany({ filter: { _id: { $in: ids } } });
        await (0, notification_helper_js_1.removeNotifications)({ comment_id: { $in: ids } });
        res.status(200).json({ message: "comment deleted", deletedReplies: ids.length - 1 });
    };
}
exports.default = new CommentService();
