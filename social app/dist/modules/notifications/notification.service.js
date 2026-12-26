"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const globalErrorHandling_js_1 = require("../../common/utils/globalErrorHandling.js");
const notification_repository_js_1 = require("../../DB/repositories/notification.repository.js");
const notification_validation_js_1 = require("./notification.validation.js");
const SENDER_POPULATE = { path: "sender_id", select: "fName lName profileImage" };
class NotificationService {
    _notificationRepo = new notification_repository_js_1.NotificationRepository();
    //===============================getNotifications==========================================
    getNotifications = async (req, res) => {
        const { page, limit, is_seen } = notification_validation_js_1.getNotificationsSchema.query.parse(req.query);
        const recipient_id = req.user._id;
        const filter = { recipient_id, ...(is_seen !== undefined && { is_seen }) };
        const [notifications, total, unseenCount] = await Promise.all([
            this._notificationRepo.find({
                filter,
                options: {
                    sort: { created_at: -1, _id: -1 },
                    select: "-_id",
                    skip: (page - 1) * limit,
                    limit,
                    populate: SENDER_POPULATE,
                },
            }),
            this._notificationRepo.countDocuments({ filter }),
            this._notificationRepo.countDocuments({ filter: { recipient_id, is_seen: false } }),
        ]);
        res.status(200).json({
            message: "done",
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
            unseenCount,
            notifications,
        });
    };
    //===============================getUnseenCount==========================================
    getUnseenCount = async (req, res) => {
        const unseenCount = await this._notificationRepo.countDocuments({
            filter: { recipient_id: req.user._id, is_seen: false },
        });
        res.status(200).json({ message: "done", unseenCount });
    };
    //===============================markAsSeen==========================================
    markAsSeen = async (req, res) => {
        const { notificationId } = req.params;
        const notification = await this._notificationRepo.findOneAndUpdate({
            filter: { notification_id: notificationId, recipient_id: req.user._id },
            update: { is_seen: true },
            options: { returnDocument: "after", projection: { _id: 0 } },
        });
        if (!notification)
            throw new globalErrorHandling_js_1.AppError("notification not found", 404);
        res.status(200).json({ message: "notification marked as seen", notification });
    };
    //===============================markAllAsSeen==========================================
    markAllAsSeen = async (req, res) => {
        const { modifiedCount } = await this._notificationRepo.updateMany({
            filter: { recipient_id: req.user._id, is_seen: false },
            update: { is_seen: true },
        });
        res.status(200).json({ message: "all notifications marked as seen", modifiedCount });
    };
    //===============================deleteNotification==========================================
    deleteNotification = async (req, res) => {
        const { notificationId } = req.params;
        const deleted = await this._notificationRepo.findOneAndDelete({
            filter: { notification_id: notificationId, recipient_id: req.user._id },
        });
        if (!deleted)
            throw new globalErrorHandling_js_1.AppError("notification not found", 404);
        res.status(200).json({ message: "notification deleted" });
    };
}
exports.default = new NotificationService();
