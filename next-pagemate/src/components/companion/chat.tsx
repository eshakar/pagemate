'use client';

import { ArrowUp } from 'lucide-react';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { FieldError } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import type { Book } from '@/lib/books';
import { type ChatMessage, MAX_QUESTION_LENGTH, useAsk } from '@/lib/companion';

export function Chat({ book, messages }: { book: Book; messages: ChatMessage[] }) {
  const ask = useAsk(book.id);
  const [question, setQuestion] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (messages.length > 0 || ask.isPending) endRef.current?.scrollIntoView({ block: 'end' });
  }, [messages.length, ask.isPending]);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const text = question.trim();
    if (!text || ask.isPending) return;
    setQuestion('');
    // Give the question back when it fails, so nobody has to type it again.
    ask.mutate(text, { onError: () => setQuestion(text) });
  }

  return (
    <div className="flex min-h-[calc(100dvh-14rem)] flex-col gap-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold wrap-anywhere">{book.title}</h1>
        <p className="text-sm text-muted-foreground tabular-nums">
          {book.status === 'finished'
            ? 'You finished it, so we can talk about all of it.'
            : `No spoilers beyond page ${book.currentPage}.`}{' '}
          Answers are written by AI and can be wrong.
        </p>
      </div>

      <div role="log" aria-label="Conversation" className="flex-1 space-y-6">
        {messages.length === 0 && !ask.isPending && (
          <p className="text-muted-foreground">
            Ask who someone is, what a passage means, or what you may have missed.
          </p>
        )}
        {messages.map(({ id, question, answer }) => (
          <div key={id} className="space-y-3">
            <Question>{question}</Question>
            <p className="whitespace-pre-line wrap-anywhere">{answer}</p>
          </div>
        ))}
        {ask.isPending && (
          <div className="space-y-3">
            <Question>{ask.variables}</Question>
            <p className="text-muted-foreground">Thinking…</p>
          </div>
        )}
        {/* The margin keeps the newest answer clear of the form and the navigation. */}
        <div ref={endRef} className="scroll-mb-40" />
      </div>

      <form
        method="post"
        onSubmit={handleSubmit}
        className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] space-y-2 bg-background py-3"
      >
        {ask.error && <FieldError>{ask.error.message}</FieldError>}
        <div className="flex gap-2">
          <Input
            aria-label="Your question"
            name="question"
            placeholder="Ask about the book"
            autoComplete="off"
            maxLength={MAX_QUESTION_LENGTH}
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            className="h-11"
          />
          <Button
            type="submit"
            size="icon"
            aria-label="Send"
            className="size-11"
            disabled={!question.trim() || ask.isPending}
          >
            <ArrowUp aria-hidden />
          </Button>
        </div>
      </form>
    </div>
  );
}

function Question({ children }: { children: string }) {
  return (
    <p className="ml-auto w-fit max-w-[85%] rounded-2xl border-2 px-4 py-2 whitespace-pre-line wrap-anywhere">
      <span className="sr-only">You asked: </span>
      {children}
    </p>
  );
}
