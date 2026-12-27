import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { type HydratedDocument, SchemaTypes, type Types } from 'mongoose';
import type { Speech } from '../language/language.service';
import { LANGUAGES, type Language } from '../users/user.schema';

@Schema({ timestamps: { createdAt: true, updatedAt: false } })
export class Recap {
  @Prop({ type: SchemaTypes.ObjectId, required: true })
  userId: Types.ObjectId;

  @Prop({ type: SchemaTypes.ObjectId, required: true })
  bookId: Types.ObjectId;

  /** The last session it covers. Null when the pages were read without the timer. */
  @Prop({ type: SchemaTypes.ObjectId, default: null })
  sessionId: Types.ObjectId | null;

  /** How far it goes, so it can be hidden when someone starts the book again. */
  @Prop({ required: true })
  page: number;

  @Prop({ required: true })
  text: string;

  @Prop({ type: String, enum: LANGUAGES, required: true })
  language: Language;

  /** For a translation: the English recap it was made from. */
  @Prop({ type: SchemaTypes.ObjectId, default: null })
  originalId: Types.ObjectId | null;

  /** Made on the first request. Excluded from queries unless asked for. */
  @Prop({ type: Buffer, select: false })
  audio?: Buffer;

  @Prop({ type: String, default: 'audio/mpeg' })
  audioType: Speech['type'];

  createdAt: Date;
}

export type RecapDocument = HydratedDocument<Recap>;
export const RecapSchema = SchemaFactory.createForClass(Recap);

RecapSchema.index({ bookId: 1, userId: 1, createdAt: -1 });
RecapSchema.index({ originalId: 1, language: 1 });
