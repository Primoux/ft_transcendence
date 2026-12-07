import { prisma } from '../../data/prisma.ts';
import { registry } from './registry.ts';

const seeds = [
  { name: 'owner', run: registry.owner },
  { name: 'achievements', run: registry.achievements },
  { name: 'magicCards', run: registry.magicCards, devOnly: true },
  { name: 'fakeUsers', run: registry.fakeUsers, devOnly: true },
  { name: 'friendships', run: registry.friendships, devOnly: true },
  { name: 'dailyGames', run: registry.dailyGames, devOnly: true },
  { name: 'gameSessions', run: registry.gameSessions, devOnly: true },
];

try {
  console.log('Starting global seed...');

  for (const seed of seeds) {
    if (process.env.NODE_ENV === 'production' && seed.devOnly) {
      continue;
    }
    console.log(`Running: ${seed.name}...`);
    await seed.run();
    console.log(`${seed.name} completed.`);
  }

  console.log('All seeds executed successfully!');
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
  console.log('Prisma connection closed.');
}
