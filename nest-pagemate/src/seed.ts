import type { INestApplicationContext } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { getConnectionToken, getModelToken } from '@nestjs/mongoose';
import type { Connection, Model } from 'mongoose';
import { AppModule } from './app.module';
import { AuthService } from './auth/auth.service';
import { Book } from './books/book.schema';
import { ReadingSession } from './sessions/reading-session.schema';
import { User } from './users/user.schema';
import { UsersService } from './users/users.service';

export const DEMO = { email: 'demo@example.com', password: 'read-every-day' };

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const PAGES_PER_SESSION = 8;
/** Read up to yesterday, so that a session in the demo makes the streak grow from 6 to 7. */
const READ_DAYS_AGO = [29, 28, 27, 26, 25, 24, 23, 22, 21, 6, 5, 4, 3, 2, 1];
const NOTES: Record<number, string> = {
  5: 'Harihar is away looking for work, and money is short at home.',
  3: 'Durga took Apu through the woods behind the house.',
  1: 'Apu is fascinated by the stories his father tells.',
};

const cover = (id: number) => `https://covers.openlibrary.org/b/id/${id}-M.jpg`;

const FINISHED = [
  { title: 'The White Tiger', author: 'Aravind Adiga', coverUrl: cover(2787359), totalPages: 304 },
  { title: 'The Guide', author: 'R. K. Narayan', coverUrl: cover(97546), totalPages: 223 },
  { title: 'Atomic Habits', author: 'James Clear', coverUrl: cover(12539702), totalPages: 323 },
];
const WISHLIST = [
  {
    title: 'The God of Small Things',
    author: 'Arundhati Roy',
    coverUrl: cover(10513792),
    totalPages: 356,
  },
  {
    title: 'Train to Pakistan',
    author: 'Khushwant Singh',
    coverUrl: cover(568646),
    totalPages: 206,
  },
];

/** Creates the demo account. An earlier one is removed first; other accounts are not touched. */
export async function seedDemo(app: INestApplicationContext, now = new Date()): Promise<void> {
  const db = app.get<Connection>(getConnectionToken());
  const users = app.get<Model<User>>(getModelToken(User.name), { strict: false });
  const books = app.get<Model<Book>>(getModelToken(Book.name), { strict: false });
  const sessions = app.get<Model<ReadingSession>>(getModelToken(ReadingSession.name), {
    strict: false,
  });

  const old = await users.findOne({ email: DEMO.email });
  if (old) {
    const owned = db.modelNames().filter((name) => name !== User.name);
    // Straight to the driver, which never drops a filter field that a schema does not know.
    await Promise.all(
      owned.map((name) => db.model(name).collection.deleteMany({ userId: old._id })),
    );
    await old.deleteOne();
  }

  const { _id: userId, id } = await app.get(AuthService, { strict: false }).register({
    name: 'Asha',
    ...DEMO,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  });
  await app.get(UsersService, { strict: false }).update(id, {
    yearlyBookGoal: 6,
    dailyGoalMinutes: 10,
  });

  const daysAgo = (days: number) => new Date(now.getTime() - days * MS_PER_DAY);
  const startOfYear = new Date(now.getFullYear(), 0, 1);
  /** Always in this year, so the goal ring is filled whenever the demo runs. */
  const thisYear = (part: number) =>
    new Date(startOfYear.getTime() + part * (now.getTime() - startOfYear.getTime()));

  const [current] = await books.insertMany(
    [
      {
        title: 'Pather Panchali',
        author: 'Bibhutibhushan Bandyopadhyay',
        coverUrl: cover(6975329),
        totalPages: 328,
        currentPage: READ_DAYS_AGO.length * PAGES_PER_SESSION,
        status: 'reading' as const,
        startedAt: daysAgo(29),
        updatedAt: daysAgo(1),
      },
      {
        title: 'Malgudi Days',
        author: 'R. K. Narayan',
        coverUrl: cover(7981639),
        totalPages: 246,
        currentPage: 41,
        status: 'reading' as const,
        startedAt: daysAgo(60),
        updatedAt: daysAgo(40),
      },
      ...FINISHED.map((book, i) => ({
        ...book,
        currentPage: book.totalPages,
        status: 'finished' as const,
        startedAt: thisYear((i + 0.5) / 4),
        finishedAt: thisYear((i + 1) / 4),
        updatedAt: thisYear((i + 1) / 4),
      })),
      ...WISHLIST.map((book) => ({
        ...book,
        status: 'wishlist' as const,
        updatedAt: daysAgo(50),
      })),
    ].map((book) => ({ ...book, userId, createdAt: book.updatedAt })),
    { timestamps: false },
  );

  await sessions.insertMany(
    READ_DAYS_AGO.map((days, i) => ({
      userId,
      bookId: current._id,
      startedAt: daysAgo(days),
      endedAt: new Date(daysAgo(days).getTime() + 10 * 60 * 1000),
      durationMinutes: 10,
      startPage: i * PAGES_PER_SESSION,
      endPage: (i + 1) * PAGES_PER_SESSION,
      notes: NOTES[days] ?? null,
    })),
  );
}

async function run() {
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });
  try {
    await seedDemo(app);
    console.log(`Demo account ready. Email: ${DEMO.email}  Password: ${DEMO.password}`);
  } finally {
    await app.close();
  }
}

if (require.main === module) void run();
