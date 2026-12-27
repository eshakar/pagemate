import { Logger } from '@nestjs/common';
import { ArchiveService } from './archive.service';

describe('ArchiveService', () => {
  const fetchMock = jest.spyOn(globalThis, 'fetch');
  const service = new ArchiveService();
  beforeEach(() => {
    fetchMock.mockReset();
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
  });
  afterAll(() => jest.restoreAllMocks());

  it('looks for the main title and any part of the author’s name', async () => {
    const doc = { identifier: 'a1', title: ['Alice'], creator: ['Carroll', 'Tenniel'], year: 1866 };
    fetchMock.mockResolvedValueOnce(Response.json({ response: { docs: [doc] } }));
    expect(await service.findEditions('Alice’s "Tea" OR x: a story', 'L. Carroll')).toEqual([
      {
        id: 'a1',
        url: 'https://archive.org/embed/a1',
        isPreview: false,
        title: 'Alice',
        author: 'Carroll',
        language: null,
        year: 1866,
      },
    ]);

    const query = new URL(fetchMock.mock.calls[0][0] as string).searchParams.get('q');
    expect(query).toContain(`title:("Alice's Tea OR x") AND creator:("Carroll")`);
    expect(query).toContain('-access-restricted-item:true');
  });

  it('allows other spellings of long names', async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ response: { docs: [] } }));
    await service.findEditions('Gora', 'Rabīndranātha Ṭhākura');
    const query = new URL(fetchMock.mock.calls[0][0] as string).searchParams.get('q');
    expect(query).toContain('creator:(Rabindranatha~2 OR "Thakura")');
  });

  it('is unavailable when the Internet Archive fails', async () => {
    fetchMock.mockResolvedValueOnce(new Response('', { status: 400 }));
    await expect(service.findEditions('Emma', 'Jane Austen')).rejects.toThrow('not available');
  });
});
