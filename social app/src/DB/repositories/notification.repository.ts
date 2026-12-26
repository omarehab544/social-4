import type { Model } from "mongoose";
import notificationModel, { type INotification } from "../models/notificationModel.js";
import { DBRepository } from "./db.repository.js";

export class NotificationRepository extends DBRepository<INotification> {
  constructor(model: Model<INotification> = notificationModel) {
    super(model);
  }
}
