"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserRepository = void 0;
const userModel_js_1 = __importDefault(require("../models/userModel.js"));
const db_repository_js_1 = require("./db.repository.js");
class UserRepository extends db_repository_js_1.DBRepository {
    constructor(model = userModel_js_1.default) {
        super(model);
    }
}
exports.UserRepository = UserRepository;
