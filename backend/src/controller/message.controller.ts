import mongoose from "mongoose";
import { Message } from "../models/message.model.js";
import { Conversation } from "../models/conversation.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const createMessage = asyncHandler(async (req, res) => {
  const { conversationId, role, content, type = "chat", source } = req.body;

  if (!conversationId || !role || !content) {
    throw new ApiError(400, "All fields are required");
  }

  const message = await Message.create({
    conversationId,
    role,
    content,
    type,
    ...(source ? { source } : {}),
  });

  // Touch parent conversation to update its updatedAt timestamp

const ownedConversation =  await Conversation.findOneAndUpdate(
    {
      _id: conversationId,
      userId: req.authUserId,
    },
    {
      updatedAt: new Date(),
    },
  );

  if(!ownedConversation){
     throw new ApiError(400, "Message not found")
  }

  return res
    .status(201)
    .json(new ApiResponse(201, message, "Message created successfully"));
});

export const getMessages = asyncHandler(async (req, res) => {
  const { conversationId } = req.params;

  if (
    typeof conversationId !== "string" ||
    !mongoose.isValidObjectId(conversationId)
  ) {
    throw new ApiError(400, "Invalid conversation ID");
  }

  const conversationExists = await Conversation.exists({
    _id: conversationId,
    userId: req.authUserId,
  });

  if (!conversationExists) {
    throw new ApiError(404, "Conversation not found");
  }

  const messages = await Message.find({
    conversationId: conversationId,
  }).sort({
    createdAt: 1,
  });

  return res
    .status(200)
    .json(new ApiResponse(200, messages, "Messages fetched successfully"));
});

export const updateMessage = asyncHandler(async (req, res) => {
  const { messageId } = req.params;
  const { content } = req.body;

  if (!messageId || !content) {
    throw new ApiError(400, "Content and messageId is required");
  }

  if (!mongoose.isValidObjectId(messageId)) {
    throw new ApiError(400, "Invalid messageId");
  }

  const existingMessage = await Message.findById(messageId);

  if (!existingMessage) {
    throw new ApiError(404, "Message not found");
  }

  const ownsConversations = await Conversation.exists({
     _id: existingMessage.conversationId,
     userId: req.authUserId
  })

  if(!ownsConversations){
    throw new ApiError(404, "Message not found");
  }

  await Message.deleteMany({
    conversationId: existingMessage.conversationId,
    createdAt: { $gt: existingMessage.createdAt },
  });

  existingMessage.content = content;
  const updatedMessage = await existingMessage.save();

  // Touch parent conversation to update its updatedAt timestamp
  await Conversation.findByIdAndUpdate(existingMessage.conversationId, {
    updatedAt: new Date(),
  });

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        updatedMessage,
        "Message updated and subsequent messages removed",
      ),
    );
});

export const patchSuggestedQuestions = asyncHandler(async (req, res) => {
  const { messageId } = req.params;
  const { suggestedQuestions } = req.body;

  if (!Array.isArray(suggestedQuestions)) {
    throw new ApiError(400, "suggestedQuestions must be an array of strings");
  }

  if(!messageId || mongoose.isValidObjectId(messageId)){
      throw new ApiError(400, "Invalid messageID")
  }
  
  const message = await Message.findByIdAndUpdate(
    messageId,
    { suggestedQuestions: suggestedQuestions.slice(0, 3) },
    { new: true },
  );

  if (!message) {
    throw new ApiError(404, "Message not found");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, message, "Suggested questions updated"));
});
