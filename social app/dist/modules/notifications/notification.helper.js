"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.removeNotifications = exports.notify = void 0;
const notification_repository_js_1 = require("../../DB/repositories/notification.repository.js");
const notificationRepo = new notification_repository_js_1.NotificationRepository();
const notify = async (...inputs) => {
    const data = inputs.filter(({ recipient_id, sender_id }) => !recipient_id.equals(sender_id));
    if (!data.length)
        return;
    try {
        await notificationRepo.insertMany(data);
    }
    catch (error) {
        console.error("Failed to create notification:", error.message);
    }
};
exports.notify = notify;
const removeNotifications = async (filter) => {
    try {
        await notificationRepo.deleteMany({ filter });
    }
    catch (error) {
        console.error("Failed to delete notifications:", error.message);
    }
};
exports.removeNotifications = removeNotifications;
