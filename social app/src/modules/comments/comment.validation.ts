import * as z from "zod";
import { objectId, paginationQuery } from "../posts/post.validation.js";

const postParams = z.strictObject({
  postId: objectId("post id"),
});

const commentParams = z.strictObject({
  postId: objectId("post id"),
  commentId: objectId("comment id"),
});

export const commentBody = z.strictObject({
  content: z.string().trim().min(1).max(1000),
});

export const createCommentBody = commentBody.extend({
  parentId: objectId("parent id").nullish(),
});

export const createCommentSchema = {
  params: postParams,
  body: createCommentBody,
};

export const getPostCommentsSchema = {
  params: postParams,
  query: paginationQuery,
};

export const getCommentRepliesSchema = {
  params: commentParams,
  query: paginationQuery,
};

export const commentIdSchema = {
  params: commentParams,
};

export const updateCommentSchema = {
  params: commentParams,
  body: commentBody,
};

export type PostParamsDto = z.infer<typeof postParams>;
export type CommentParamsDto = z.infer<typeof commentParams>;
export type CommentBodyDto = z.infer<typeof commentBody>;
