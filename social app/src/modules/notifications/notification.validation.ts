import * as z from "zod";
import { paginationQuery } from "../posts/post.validation.js";

export const getNotificationsSchema = {
  query: paginationQuery.extend({
    is_seen: z
      .enum(["true", "false"])
      .transform((val) => val === "true")
      .optional(),
  }),
};

export const notificationIdSchema = {
  params: z.strictObject({
    notificationId: z.uuid("invalid notification id"),
  }),
};

export type NotificationIdDto = z.infer<typeof notificationIdSchema.params>;
