import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { HydratedDocument } from 'mongoose';

/** English, the 22 scheduled languages of India, and five from elsewhere. BCP 47 codes. */
export const LANGUAGES = [
  'en',
  'as',
  'bn',
  'brx',
  'doi',
  'gu',
  'hi',
  'kn',
  'kok',
  'ks',
  'mai',
  'ml',
  'mni',
  'mr',
  'ne',
  'or',
  'pa',
  'sa',
  'sat',
  'sd',
  'ta',
  'te',
  'ur',
  'es',
  'fr',
  'ja',
  'ko',
  'zh-Hans',
] as const;
export type Language = (typeof LANGUAGES)[number];

@Schema({ timestamps: { createdAt: true, updatedAt: false } })
export class User {
  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email: string;

  /** Excluded from queries unless asked for with `.select('+passwordHash')`. */
  @Prop({ required: true, select: false })
  passwordHash: string;

  @Prop({ type: String, enum: LANGUAGES, default: 'en' })
  preferredLanguage: Language;

  @Prop({ default: 10 })
  dailyGoalMinutes: number;

  /** Null until the user finishes onboarding. */
  @Prop({ type: Number, default: null })
  yearlyBookGoal: number | null;

  /** IANA name, for example "Asia/Kolkata". Decides when a reading day starts. */
  @Prop({ default: 'UTC' })
  timezone: string;

  createdAt: Date;
}

export type UserDocument = HydratedDocument<User>;
export const UserSchema = SchemaFactory.createForClass(User);
