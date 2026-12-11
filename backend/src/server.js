"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const app_1 = __importDefault(require("./app"));
const database_1 = require("./config/database");
const port = Number(process.env.PORT) || 4000;
(0, database_1.connectDatabase)().then(() => app_1.default.listen(port, () => console.log(`IT Helpdesk API running on http://localhost:${port}`)))
    .catch(error => { console.error('MongoDB connection failed:', error.message); process.exit(1); });
