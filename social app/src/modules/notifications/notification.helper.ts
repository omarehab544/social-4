import type { QueryFilter } from "mongoose";
import type { INotification } from "../../DB/models/notificationModel.js";
import { NotificationRepository } from "../../DB/repositories/notification.repository.js";

type NotificationInput = Pick<INotification, "recipient_id" | "sender_id" | "type" | "target_id" | "comment_id">;

const notificationRepo = new NotificationRepository();

export const notify = async (...inputs: NotificationInput[]) => {
  const data = inputs.filter(({ recipient_id, sender_id }) => !recipient_id.equals(sender_id));
  if (!data.length) return;

  try {
    await notificationRepo.insertMany(data);
  } catch (error) {
    console.error("Failed to create notification:", (error as Error).message);
  }
};

export const removeNotifications = async (filter: QueryFilter<INotification>) => {
  try {
    await notificationRepo.deleteMany({ filter });
  } catch (error) {
    console.error("Failed to delete notifications:", (error as Error).message);
  }
};
