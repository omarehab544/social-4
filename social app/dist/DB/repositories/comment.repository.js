"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CommentRepository = void 0;
const commentModel_js_1 = __importDefault(require("../models/commentModel.js"));
const db_repository_js_1 = require("./db.repository.js");
class CommentRepository extends db_repository_js_1.DBRepository {
    constructor(model = commentModel_js_1.default) {
        super(model);
    }
}
exports.CommentRepository = CommentRepository;
