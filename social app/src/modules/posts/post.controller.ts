import { Router } from "express";
import PS from "./post.service.js";
import { Validation } from "../../common/middleware/validation.js";
import { authentication } from "../../common/middleware/authentication.js";
import commentRouter from "../comments/comment.controller.js";
import { createPostSchema, getMyPostsSchema, postIdSchema, updatePostSchema } from "./post.validation.js";

const postRouter = Router();

postRouter.use("/:postId/comments", commentRouter);

postRouter.post("/", authentication, Validation(createPostSchema), PS.createPost);
postRouter.get("/", authentication, Validation(getMyPostsSchema), PS.getMyPosts);
postRouter.get("/feed", authentication, Validation(getMyPostsSchema), PS.getFeed);
postRouter.get("/:postId", authentication, Validation(postIdSchema), PS.getPost);
postRouter.patch("/:postId", authentication, Validation(updatePostSchema), PS.updatePost);
postRouter.delete("/:postId", authentication, Validation(postIdSchema), PS.deletePost);

export default postRouter;
