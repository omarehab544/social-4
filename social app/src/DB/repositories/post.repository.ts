import type { Model } from "mongoose";
import postModel, { type IPost } from "../models/postModel.js";
import { DBRepository } from "./db.repository.js";

export class PostRepository extends DBRepository<IPost> {
  constructor(model: Model<IPost> = postModel) {
    super(model);
  }
}
