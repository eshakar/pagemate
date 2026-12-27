import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { type HydratedDocument, SchemaTypes, type Types } from 'mongoose';

const ONE_DAY_IN_SECONDS = 24 * 60 * 60;

@Schema()
export class ReadingSession {
  @Prop({ type: SchemaTypes.ObjectId, required: true })
  userId: Types.ObjectId;

  @Prop({ type: SchemaTypes.ObjectId, required: true })
  bookId: Types.ObjectId;

  @Prop({ required: true })
  startedAt: Date;

  /** Null while the session is running. */
  @Prop({ type: Date, default: null })
  endedAt: Date | null;

  /** Time spent reading, without pauses. Can have decimals: 90 seconds is 1.5. */
  @Prop({ default: 0 })
  durationMinutes: number;

  @Prop({ required: true })
  startPage: number;

  @Prop({ type: Number, default: null })
  endPage: number | null;

  @Prop({ type: String, default: null })
  notes: string | null;
}

export type ReadingSessionDocument = HydratedDocument<ReadingSession>;
export const ReadingSessionSchema = SchemaFactory.createForClass(ReadingSession);

ReadingSessionSchema.index({ userId: 1, startedAt: 1 });

// MongoDB removes sessions that were started but never finished after a day.
ReadingSessionSchema.index(
  { startedAt: 1 },
  { expireAfterSeconds: ONE_DAY_IN_SECONDS, partialFilterExpression: { endedAt: null } },
);
