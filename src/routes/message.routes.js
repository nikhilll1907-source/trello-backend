import express from "express";
import { authenticate } from "../middleware/auth.middleware.js";
import { getMessages } from "../controllers/message.controller.js";

export const messageRoute = express.Router();

messageRoute.get("/:boardId/messages", authenticate, getMessages);
