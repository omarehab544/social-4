"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const app_bootstrap_js_1 = __importDefault(require("./app.bootstrap.js"));
(0, app_bootstrap_js_1.default)().catch((error) => {
    console.error("Failed to start the app:", error);
    process.exit(1);
});
