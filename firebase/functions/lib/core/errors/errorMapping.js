"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.toAppError = toAppError;
const appError_1 = require("./appError");
function toAppError(error, fallbackMessage, fallbackCode = "INTERNAL") {
    if (error instanceof appError_1.AppError) {
        return error;
    }
    if (error instanceof Error && error.message.trim().length > 0) {
        return new appError_1.AppError(error.message, fallbackCode, 500);
    }
    return new appError_1.AppError(fallbackMessage, fallbackCode, 500);
}
