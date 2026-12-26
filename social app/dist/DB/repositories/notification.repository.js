"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationRepository = void 0;
const notificationModel_js_1 = __importDefault(require("../models/notificationModel.js"));
const db_repository_js_1 = require("./db.repository.js");
class NotificationRepository extends db_repository_js_1.DBRepository {
    constructor(model = notificationModel_js_1.default) {
        super(model);
    }
}
exports.NotificationRepository = NotificationRepository;
