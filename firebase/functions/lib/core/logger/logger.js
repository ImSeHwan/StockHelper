"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.logger = void 0;
exports.logger = {
    info: (message, data) => {
        console.info(message, data ?? {});
    },
    warn: (message, data) => {
        console.warn(message, data ?? {});
    },
    error: (message, data) => {
        console.error(message, data ?? {});
    },
};
