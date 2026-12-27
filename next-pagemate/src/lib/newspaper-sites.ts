type Site = { label: string; url: string };

/** Papers without a feed that we may use, and that do not allow showing their pages here. */
export const NEWSPAPER_SITES: Record<string, Site[]> = {
  'Anandabazar Patrika': [
    { label: 'Open the e-paper', url: 'https://epaper.anandabazar.com/' },
    { label: 'Open the website', url: 'https://www.anandabazar.com/' },
  ],
  'Dainik Jagran': [{ label: 'Open the website', url: 'https://www.jagran.com/' }],
  Eenadu: [{ label: 'Open the website', url: 'https://www.eenadu.net/' }],
  Lokmat: [{ label: 'Open the website', url: 'https://www.lokmat.com/' }],
  'Malayala Manorama': [{ label: 'Open the website', url: 'https://www.manoramaonline.com/' }],
  'The Telegraph': [{ label: 'Open the website', url: 'https://www.telegraphindia.com/' }],
};

export function sitesOf(newspaper: string): Site[] {
  const name = newspaper.toLowerCase();
  const match = Object.entries(NEWSPAPER_SITES).find(([key]) => key.toLowerCase() === name);
  return match?.[1] ?? [];
}
