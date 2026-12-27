import { readdirSync } from 'fs';
import { ROADMAP_GROUPS } from '../features/roadmap/presets';

it('lists every roadmap file exactly once', () => {
  const files = readdirSync('DB/roadmap/presets')
    .filter((file) => file.endsWith('.json'))
    .map((file) => file.replace('.json', ''))
    .sort();
  expect(ROADMAP_GROUPS.flatMap((group) => group.tracks.map((track) => track.slug)).sort()).toEqual(files);
});
