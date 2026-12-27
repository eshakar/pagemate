'use client';

import { Pause, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { FieldError } from '@/components/ui/field';
import { useRecapAudio } from '@/lib/companion';

/** Give it the recap's id as `key`, so that another recap starts with a fresh player. */
export function RecapAudio({ recapId }: { recapId: string }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const load = useRecapAudio(recapId);

  useEffect(() => {
    const audio = audioRef.current;
    return () => {
      if (!audio?.src) return;
      audio.pause();
      URL.revokeObjectURL(audio.src);
    };
  }, []);

  function play() {
    // Some browsers only allow sound right after a tap, and making the audio takes seconds.
    // The button then stays on "Listen", and the next tap plays at once.
    audioRef.current?.play().catch(() => setIsPlaying(false));
  }

  function handleClick() {
    if (isPlaying) {
      audioRef.current?.pause();
    } else if (load.data) {
      play();
    } else {
      load.mutate(undefined, {
        onSuccess: (mp3) => {
          if (!audioRef.current) return;
          audioRef.current.src = URL.createObjectURL(mp3);
          play();
        },
      });
    }
  }

  return (
    <div className="space-y-2">
      <audio ref={audioRef} onPlay={() => setIsPlaying(true)} onPause={() => setIsPlaying(false)} />
      <Button variant="outline" disabled={load.isPending} onClick={handleClick}>
        {isPlaying ? <Pause aria-hidden /> : <Play aria-hidden />}
        {load.isPending ? 'Preparing audio…' : isPlaying ? 'Pause' : 'Listen'}
      </Button>
      {load.error && <FieldError>{load.error.message}</FieldError>}
    </div>
  );
}
