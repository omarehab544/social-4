import type { Model } from "mongoose";
import userModel, { type IUser } from "../models/userModel.js";
import { DBRepository } from "./db.repository.js";

export class UserRepository extends DBRepository<IUser> {
  constructor(model: Model<IUser> = userModel as Model<IUser>) {
    super(model);
  }
}
