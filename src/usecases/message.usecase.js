import mongoose from "mongoose";
import Board from "../models/board.model.js";
import Message from "../models/message.model.js";
import {
  requireActiveMembership,
  UseCaseError,
  validateObjectId,
} from "./usecase.helpers.js";

export const validateBoardAccess = async (userId, boardId) => {
  validateObjectId(boardId, "board");

  const board = await Board.findById(boardId);
  if (!board) {
    throw new UseCaseError("Board not found", 404);
  }

  await requireActiveMembership(
    userId,
    board.organizationId,
    "You must be an active member of this board"
  );

  return board;
};

const normalizeMessageContent = (content) => {
  if (typeof content !== "string") {
    throw new UseCaseError("Message content must be a string", 400);
  }

  const trimmedContent = content.trim();
  if (!trimmedContent) {
    throw new UseCaseError("Message cannot be empty", 400);
  }
  if (trimmedContent.length > 5000) {
    throw new UseCaseError("Message cannot exceed 5000 characters", 400);
  }

  return trimmedContent;
};

export const createMessage = async ({ userId, boardId, content }) => {
  const board = await validateBoardAccess(userId, boardId);
  const trimmedContent = normalizeMessageContent(content);

  const savedMessage = await Message.create({
    boardId: board._id,
    senderId: userId,
    content: trimmedContent,
  });

  return Message.findById(savedMessage._id)
    .populate("senderId", "name")
    .lean();
};

export const getBoardMessages = async ({
  userId,
  boardId,
  limit = 30,
  before,
}) => {
  const board = await validateBoardAccess(userId, boardId);

  const parsedLimit = Number(limit);
  if (
    !Number.isInteger(parsedLimit) ||
    parsedLimit < 1 ||
    parsedLimit > 100
  ) {
    throw new UseCaseError("Limit must be an integer between 1 and 100", 400);
  }

  const query = { boardId: board._id };

  if (before !== undefined && before !== null && before !== "") {
    if (!mongoose.Types.ObjectId.isValid(before)) {
      throw new UseCaseError("Invalid before message id", 400);
    }

    const cursorMessage = await Message.findOne({
      _id: before,
      boardId: board._id,
    }).select("_id createdAt");

    if (!cursorMessage) {
      throw new UseCaseError("Invalid before message id", 400);
    }

    query.$or = [
      { createdAt: { $lt: cursorMessage.createdAt } },
      {
        createdAt: cursorMessage.createdAt,
        _id: { $lt: cursorMessage._id },
      },
    ];
  }

  const latestMessages = await Message.find(query)
    .populate("senderId", "name")
    .sort({ createdAt: -1, _id: -1 })
    .limit(parsedLimit + 1)
    .lean();

  const hasMore = latestMessages.length > parsedLimit;
  const pageMessages = latestMessages.slice(0, parsedLimit);

  pageMessages.reverse();

  const oldestMessage = pageMessages[0];
  return {
    messages: pageMessages.map(formatMessageForClient),
    pagination: {
      limit: parsedLimit,
      hasMore,
      nextCursor: hasMore && oldestMessage ? oldestMessage._id : null,
    },
  };
};

export const formatMessageForClient = (message) => ({
  _id: message._id,
  boardId: message.boardId,
  sender: {
    id: message.senderId?._id?.toString?.() || message.senderId?.toString?.(),
    name: message.senderId?.name || "Member",
  },
  content: message.content,
  createdAt: message.createdAt,
});
