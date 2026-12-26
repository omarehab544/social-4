import * as z from "zod";
import { Types } from "mongoose";

export const objectId = (name: string) =>
  z.string().refine((val) => Types.ObjectId.isValid(val), `invalid ${name}`);

export const paginationQuery = z.strictObject({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

const content = (max: number) => z.string().trim().min(1).max(max);

export const createPostSchema = {
  body: z.strictObject({
    content: content(5000),
  }),
};

export const getMyPostsSchema = {
  query: paginationQuery,
};

export const postIdSchema = {
  params: z.strictObject({
    postId: objectId("post id"),
  }),
};

export const updatePostSchema = {
  params: postIdSchema.params,
  body: z.strictObject({
    content: content(5000),
  }),
};

export const userPostsSchema = {
  params: z.strictObject({
    userId: objectId("user id"),
  }),
  query: paginationQuery,
};

export type CreatePostDto = z.infer<typeof createPostSchema.body>;
export type PaginationDto = z.infer<typeof paginationQuery>;
export type PostIdDto = z.infer<typeof postIdSchema.params>;
export type UserPostsDto = z.infer<typeof userPostsSchema.params>;
export type UpdatePostDto = z.infer<typeof updatePostSchema.body>;
