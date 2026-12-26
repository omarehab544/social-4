"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PostRepository = void 0;
const postModel_js_1 = __importDefault(require("../models/postModel.js"));
const db_repository_js_1 = require("./db.repository.js");
class PostRepository extends db_repository_js_1.DBRepository {
    constructor(model = postModel_js_1.default) {
        super(model);
    }
}
exports.PostRepository = PostRepository;
