import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

/** Login attempts for one email address, whether or not it has an account. */
@Schema({ versionKey: false })
export class LoginAttempts {
  /** The email address. */
  @Prop({ type: String, required: true })
  _id: string;

  @Prop({ required: true })
  count: number;

  /** MongoDB removes the document at this time (TTL index), or up to a minute later. */
  @Prop({ required: true, expires: 0 })
  expiresAt: Date;
}

export const LoginAttemptsSchema = SchemaFactory.createForClass(LoginAttempts);
