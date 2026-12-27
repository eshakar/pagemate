import { ConflictException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { mongo, type Model } from 'mongoose';
import type { UpdateUserDto } from './user.dto';
import { User, type UserDocument } from './user.schema';

const DUPLICATE_KEY = 11000;

type NewUser = Pick<User, 'name' | 'email' | 'passwordHash'> & Partial<Pick<User, 'timezone'>>;

@Injectable()
export class UsersService {
  constructor(@InjectModel(User.name) private readonly users: Model<User>) {}

  async create(user: NewUser): Promise<UserDocument> {
    try {
      return await this.users.create(user);
    } catch (error) {
      // The unique index decides, so two sign-ups at the same moment cannot both succeed.
      if (error instanceof mongo.MongoServerError && error.code === DUPLICATE_KEY) {
        throw new ConflictException('An account with this email already exists');
      }
      throw error;
    }
  }

  findById(id: string): Promise<UserDocument | null> {
    return this.users.findById(id).exec();
  }

  findByEmailWithPassword(email: string): Promise<UserDocument | null> {
    return this.users.findOne({ email }).select('+passwordHash').exec();
  }

  update(id: string, changes: UpdateUserDto): Promise<UserDocument | null> {
    return this.users.findByIdAndUpdate(id, { $set: changes }, { returnDocument: 'after' }).exec();
  }
}
