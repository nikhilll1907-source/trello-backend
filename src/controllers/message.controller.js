import { respondToUseCaseError } from "./controllerError.js";
import { getBoardMessages } from "../usecases/message.usecase.js";

export const getMessages = async (req, res) => {
  try {
    const limit =
      req.query.limit === undefined ? 30 : Number(req.query.limit);

    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      return res.status(400).json({
        success: false,
        message: "Limit must be an integer between 1 and 100",
      });
    }

    const result = await getBoardMessages({
      userId: req.userId,
      boardId: req.params.boardId,
      limit,
      before: req.query.before,
    });

    return res.status(200).json({
      success: true,
      data: result.messages,
      pagination: result.pagination,
    });
  } catch (error) {
    return respondToUseCaseError(
      res,
      error,
      "Failed to fetch board messages",
      { includeSuccess: true, includeError: true }
    );
  }
};
