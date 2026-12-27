import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mockApi, renderApp } from '@/test/render';
import { RecapAudio } from './recap-audio';

const mp3 = () => new Response('mp3', { headers: { 'Content-Type': 'audio/mpeg' } });
const button = (name: string) => screen.findByRole('button', { name });

describe('RecapAudio', () => {
  // jsdom has no media player, so these stand in for the browser's.
  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:recap');
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(async function (
      this: HTMLMediaElement,
    ) {
      fireEvent.play(this);
    });
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function (
      this: HTMLMediaElement,
    ) {
      fireEvent.pause(this);
    });
  });

  it('loads the audio once, plays and pauses it, and cleans up', async () => {
    const requests = mockApi({ 'POST /companion/recap/7/audio': mp3 });
    const { unmount } = renderApp(<RecapAudio recapId="7" />);

    await userEvent.click(await button('Listen'));
    await userEvent.click(await button('Pause'));
    await userEvent.click(await button('Listen'));
    await button('Pause');
    expect(requests).toHaveLength(1);

    unmount();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:recap');
  });

  it('shows why there is no audio', async () => {
    mockApi({
      'POST /companion/recap/7/audio': () =>
        Response.json({ message: 'Audio is busy' }, { status: 503 }),
    });
    renderApp(<RecapAudio recapId="7" />);
    await userEvent.click(await button('Listen'));
    await screen.findByText('Audio is busy');
    await button('Listen');
  });
});
