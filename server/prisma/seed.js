"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const env_1 = __importDefault(require("../src/config/env"));
const logger_1 = __importDefault(require("../src/config/logger"));
const seed_1 = require("../src/utils/seed");
void (async () => {
    logger_1.default.info(`Running seeders in ${env_1.default.NODE_ENV} mode`);
    try {
        await (0, seed_1.runSeeders)();
        logger_1.default.info('Database seed completed successfully');
        process.exit(0);
    }
    catch (error) {
        logger_1.default.error({ err: error }, 'Database seed failed');
        process.exit(1);
    }
})();
//# sourceMappingURL=seed.js.map