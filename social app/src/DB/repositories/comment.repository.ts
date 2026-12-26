import type { Model } from "mongoose";
import commentModel, { type IComment } from "../models/commentModel.js";
import { DBRepository } from "./db.repository.js";

export class CommentRepository extends DBRepository<IComment> {
  constructor(model: Model<IComment> = commentModel) {
    super(model);
  }
}
