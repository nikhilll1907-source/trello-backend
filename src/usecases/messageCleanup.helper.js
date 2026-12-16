import Message from "../models/message.model.js";

export const deleteMessagesForBoards = async (boardIds, session) => {
  if (boardIds.length === 0) return;

  await Message.deleteMany(
    { boardId: { $in: boardIds } },
    { session }
  );
};
