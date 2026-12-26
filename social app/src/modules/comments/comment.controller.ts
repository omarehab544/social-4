import { Router } from "express";
import CS from "./comment.service.js";
import { Validation } from "../../common/middleware/validation.js";
import { authentication } from "../../common/middleware/authentication.js";
import {
  commentIdSchema,
  createCommentSchema,
  getCommentRepliesSchema,
  getPostCommentsSchema,
  updateCommentSchema,
} from "./comment.validation.js";

const commentRouter = Router({ mergeParams: true });

commentRouter.post("/", authentication, Validation(createCommentSchema), CS.createComment);
commentRouter.get("/", authentication, Validation(getPostCommentsSchema), CS.getPostComments);
commentRouter.get("/:commentId", authentication, Validation(commentIdSchema), CS.getComment);
commentRouter.get("/:commentId/replies", authentication, Validation(getCommentRepliesSchema), CS.getCommentReplies);
commentRouter.patch("/:commentId", authentication, Validation(updateCommentSchema), CS.updateComment);
commentRouter.delete("/:commentId", authentication, Validation(commentIdSchema), CS.deleteComment);

export default commentRouter;
