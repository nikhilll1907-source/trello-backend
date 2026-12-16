import jwt from "jsonwebtoken";
import User from "../models/user.model.js";
import { sendJson } from "./socketUtils.js";

export const authenticateSocket = async (socket, token) => {
  if (!token) {
    sendJson(socket, {
      type: "AUTH_ERROR",
      message: "Access token required",
    });
    socket.close();
    return null;
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId).select(
      "_id name email emailVerified"
    );

    if (!user) {
      sendJson(socket, {
        type: "AUTH_ERROR",
        message: "User not found",
      });
      socket.close();
      return null;
    }

    if (!user.emailVerified) {
      sendJson(socket, {
        type: "AUTH_ERROR",
        message: "Please verify your email first",
      });
      socket.close();
      return null;
    }

    return user;
  } catch {
    sendJson(socket, {
      type: "AUTH_ERROR",
      message: "Invalid or expired access token",
    });
    socket.close();
    return null;
  }
};
