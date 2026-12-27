import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { SchemaTypes, type Types } from 'mongoose';

/** One login on one device. Deleting it makes that device's refresh token useless. */
@Schema()
export class AuthSession {
  @Prop({ type: SchemaTypes.ObjectId, required: true, index: true })
  userId: Types.ObjectId;

  /** MongoDB removes the document at this time (TTL index). */
  @Prop({ required: true, expires: 0 })
  expiresAt: Date;
}

export const AuthSessionSchema = SchemaFactory.createForClass(AuthSession);
