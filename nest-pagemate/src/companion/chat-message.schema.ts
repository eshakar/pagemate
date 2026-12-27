import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { type HydratedDocument, SchemaTypes, type Types } from 'mongoose';

/** One question together with its answer. */
@Schema({ timestamps: { createdAt: true, updatedAt: false } })
export class ChatMessage {
  @Prop({ type: SchemaTypes.ObjectId, required: true })
  userId: Types.ObjectId;

  @Prop({ type: SchemaTypes.ObjectId, required: true })
  bookId: Types.ObjectId;

  /** Where the reader was, so it can be hidden when they start the book again. */
  @Prop({ required: true })
  page: number;

  @Prop({ required: true })
  question: string;

  @Prop({ required: true })
  answer: string;

  createdAt: Date;
}

export type ChatMessageDocument = HydratedDocument<ChatMessage>;
export const ChatMessageSchema = SchemaFactory.createForClass(ChatMessage);

ChatMessageSchema.index({ bookId: 1, userId: 1, createdAt: -1 });
