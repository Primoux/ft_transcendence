import bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import {
  achievementRepository,
  cardRepository,
  dailyGameRepository,
  friendshipRepository,
  gameSessionRepository,
  userRepository,
} from '../../data/repositories/index.ts';
import { Rarity, Color, Category, GameMode } from '../../../generated/client.ts';
import { SpecialAchievementId } from '../../types/achievement.ts';
import { normalizeToUtcDay } from '../../utils/date.ts';

const FAKE_USERS = [
  { username: 'alice', role: 'ADMIN' },
  { username: 'bob', role: 'MODERATOR' },
  { username: 'charlie', role: 'MODERATOR' },
  { username: 'diane' },
  { username: 'eliott' },
  { username: 'fanny', privateProfile: true },
  { username: 'gabin' },
  { username: 'hugo', privateProfile: true },
  { username: 'ines' },
  { username: 'jules' },
] as const;

const SEEDED_DAYS = 14;

function pickRandom<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function randomInt(min: number, max: number) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

// not Math.random: a skipped day must stay skipped when the seed runs again
function playedThatDay(username: string, date: Date) {
  let hash = 0;
  for (const char of `${username}${date.toISOString()}`) {
    hash = (hash * 31 + char.charCodeAt(0)) | 0;
  }
  return Math.abs(hash) % 4 !== 0;
}

function shuffled<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = randomInt(0, i);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const registry = {
  // The password is generated here and only ever shown once, in the logs of the first startup:
  // the database keeps the hash, nothing keeps the clear text.
  async owner() {
    const username = process.env.OWNER_USERNAME?.toLowerCase();
    if (!username) {
      console.log('OWNER_USERNAME not set: no owner account created.');
      return;
    }
    if (await userRepository.findByUsername(username)) return;

    const password = randomBytes(32).toString('hex');
    const passwordHash = await bcrypt.hash(password, 10);
    // marked verified: the owner has no email to confirm, and the cleanup job deletes unverified accounts
    await userRepository.create({
      username,
      passwordHash,
      role: 'OWNER',
      emailVerifiedAt: new Date(),
    });
    console.log(`Owner account created: username "${username}", password "${password}"`);
  },
  // Dev only: a handful of accounts to try the admin page and the profiles on.
  // They all share one known password, which is why they must never exist in prod.
  async fakeUsers() {
    const passwordHash = await bcrypt.hash('password', 10);
    for (const user of FAKE_USERS) {
      if (await userRepository.findByUsername(user.username)) continue;
      // a fake but verified address, for the same reason as the owner
      await userRepository.create({
        ...user,
        passwordHash,
        email: `${user.username}@example.com`,
        emailVerifiedAt: new Date(),
      });
    }
    console.log(`Fake users ready, all with the password "password".`);
  },
  async friendships() {
    const pairs = [
      ['alice', 'bob'],
      ['alice', 'diane'],
      ['alice', 'eliott'],
      ['bob', 'charlie'],
      ['diane', 'eliott'],
      ['gabin', 'ines'],
      ['ines', 'jules'],
    ] as const;

    for (const [senderName, receiverName] of pairs) {
      const sender = await userRepository.findByUsername(senderName);
      const receiver = await userRepository.findByUsername(receiverName);
      if (!sender || !receiver) continue;
      if (await friendshipRepository.findByUsers(sender.id, receiver.id)) continue;
      await friendshipRepository.create({
        senderId: sender.id,
        receiverId: receiver.id,
        status: 'ACCEPTED',
      });
    }
    console.log('Fake friendships ready.');
  },
  async dailyGames() {
    const cards = await cardRepository.findAllPlayable(500);
    if (cards.length === 0) {
      console.log('No playable card: daily games not created.');
      return;
    }

    const today = normalizeToUtcDay(new Date());
    for (let daysAgo = 0; daysAgo < SEEDED_DAYS; daysAgo++) {
      const date = new Date(today);
      date.setUTCDate(today.getUTCDate() - daysAgo);
      await dailyGameRepository.findOrCreate(pickRandom(cards).oracleId, date, GameMode.CLASSIC);
    }
    console.log(`Daily games ready for the last ${SEEDED_DAYS} days.`);
  },
  async gameSessions() {
    const cards = await cardRepository.findAllPlayable(500);
    const today = normalizeToUtcDay(new Date());

    for (let daysAgo = 0; daysAgo < SEEDED_DAYS; daysAgo++) {
      const date = new Date(today);
      date.setUTCDate(today.getUTCDate() - daysAgo);
      const dailyGame = await dailyGameRepository.findByDateAndMode(date, GameMode.CLASSIC);
      if (!dailyGame) continue;

      for (const { username } of FAKE_USERS) {
        const user = await userRepository.findByUsername(username);
        if (!user) continue;
        if (await gameSessionRepository.findByUserAndDateAndMode(user.id, date, GameMode.CLASSIC)) {
          continue;
        }

        if (!playedThatDay(username, date)) continue;
        const won = Math.random() < 0.8;

        // a card can't be guessed twice in a game
        const wrongCards = shuffled(cards.filter((c) => c.oracleId !== dailyGame.targetCardId));
        const wrongCount = Math.min(randomInt(won ? 0 : 1, 9), wrongCards.length);
        const guessedIds = wrongCards.slice(0, wrongCount).map((c) => c.oracleId);
        if (won) guessedIds.push(dailyGame.targetCardId);

        const elapsedTimeMs = won ? randomInt(20_000, 600_000) : null;
        await gameSessionRepository.create({
          userId: user.id,
          dailyGameId: dailyGame.id,
          status: won ? 'WON' : 'IN_PROGRESS',
          elapsedTimeMs,
          wonAt: elapsedTimeMs !== null ? new Date(Date.now() + elapsedTimeMs) : null,
          guesses: {
            create: guessedIds.map((guessedCardId, i) => ({ attemptNumber: i + 1, guessedCardId })),
          },
        });
      }
    }
    console.log('Fake game sessions ready.');
  },
  async achievements() {
    const achievements = [
      {
        id: 'first_win',
        category: Category.WIN,
        targetValue: 1,
        title: 'First win',
        description: 'Win your first game',
        icon: 'path',
      },
      {
        id: '5_wins',
        category: Category.WIN,
        targetValue: 5,
        title: 'Regular',
        description: 'Win 5 games',
        icon: 'path',
      },
      {
        id: '10_wins',
        category: Category.WIN,
        targetValue: 10,
        title: 'Spellslinger',
        description: 'Win 10 games',
        icon: 'path',
      },
      {
        id: '25_wins',
        category: Category.WIN,
        targetValue: 25,
        title: 'Planeswalker',
        description: 'Win 25 games',
        icon: 'path',
      },
      {
        id: '50_wins',
        category: Category.WIN,
        targetValue: 50,
        title: 'Archmage',
        description: 'Win 50 games',
        icon: 'path',
      },
      {
        id: '100_wins',
        category: Category.WIN,
        targetValue: 100,
        title: 'Legend',
        description: 'Win 100 games',
        icon: 'path',
      },
      {
        id: '250_wins',
        category: Category.WIN,
        targetValue: 250,
        title: 'Mythic',
        description: 'Win 250 games',
        icon: 'path',
      },
      {
        id: SpecialAchievementId.FIRST_TRY,
        category: Category.OTHER,
        targetValue: null,
        title: 'Oracle',
        description: 'Find the card on your first guess',
        icon: 'path',
      },
      {
        id: '10_guesses',
        category: Category.GUESS,
        targetValue: 10,
        title: 'Apprentice',
        description: 'Make 10 guesses',
        icon: 'path',
      },
      {
        id: '50_guesses',
        category: Category.GUESS,
        targetValue: 50,
        title: 'Scholar',
        description: 'Make 50 guesses',
        icon: 'path',
      },
      {
        id: '100_guesses',
        category: Category.GUESS,
        targetValue: 100,
        title: 'Card collector',
        description: 'Make 100 guesses',
        icon: 'path',
      },
      {
        id: '250_guesses',
        category: Category.GUESS,
        targetValue: 250,
        title: 'Librarian',
        description: 'Make 250 guesses',
        icon: 'path',
      },
      {
        id: '500_guesses',
        category: Category.GUESS,
        targetValue: 500,
        title: 'Archivist',
        description: 'Make 500 guesses',
        icon: 'path',
      },
      {
        id: '1000_guesses',
        category: Category.GUESS,
        targetValue: 1000,
        title: 'Vault keeper',
        description: 'Make 1000 guesses',
        icon: 'path',
      },
    ];

    for (const achievement of achievements) {
      await achievementRepository.upsert(achievement);
    }
  },
  async magicCards() {
    const cards = [
      {
        oracleId: '68954295-54e3-4303-a6bc-fc4547a4e3a3',
        name: 'Llanowar Elves',
        manaValue: 1,
        types: ['Creature'],
        supertypes: [],
        subtypes: ['Elf', 'Druid'],
        colorIdentity: [Color.GREEN],
        power: '1',
        toughness: '1',
        rarity: Rarity.COMMON,
        releaseDate: new Date('2024-11-15'),
        releaseSet: 'fdn',
        releaseSetName: 'Foundations',
        imageUrl:
          'https://cards.scryfall.io/normal/front/6/a/6a0b230b-d391-4998-a3f7-7b158a0ec2cd.jpg',
        artUrl:
          'https://cards.scryfall.io/art_crop/front/6/a/6a0b230b-d391-4998-a3f7-7b158a0ec2cd.jpg',
        edhrecRank: 112,
      },
      {
        oracleId: '44623693-51d6-49ad-8cd7-140505caf02f',
        name: 'Fury Sliver',
        manaValue: 6,
        types: ['Creature'],
        supertypes: [],
        subtypes: ['Sliver'],
        colorIdentity: [Color.RED],
        power: '3',
        toughness: '3',
        rarity: Rarity.UNCOMMON,
        releaseDate: new Date('2006-10-06'),
        releaseSet: 'tsp',
        releaseSetName: 'Time Spiral',
        imageUrl:
          'https://cards.scryfall.io/normal/front/0/0/0000579f-7b35-4ed3-b44c-db2a538066fe.jpg',
        artUrl:
          'https://cards.scryfall.io/art_crop/front/0/0/0000579f-7b35-4ed3-b44c-db2a538066fe.jpg',
        edhrecRank: 6877,
      },
      {
        oracleId: 'e43e06fb-52b7-4f38-8fac-f31973b043f7',
        name: 'Phantom Nishoba',
        manaValue: 7,
        types: ['Creature'],
        supertypes: [],
        subtypes: ['Cat', 'Beast', 'Spirit'],
        colorIdentity: [Color.GREEN, Color.WHITE],
        power: '0',
        toughness: '0',
        rarity: Rarity.RARE,
        releaseDate: new Date('2002-05-27'),
        releaseSet: 'jud',
        releaseSetName: 'Judgment',
        imageUrl:
          'https://cards.scryfall.io/normal/front/5/6/56ebc372-aabd-4174-a943-c7bf59e5028d.jpg',
        artUrl:
          'https://cards.scryfall.io/art_crop/front/5/6/56ebc372-aabd-4174-a943-c7bf59e5028d.jpg',
        edhrecRank: 14644,
      },
      {
        oracleId: '01317d6c-8c11-40e1-8f7b-d36050973ada',
        name: 'Starnheim Courser',
        manaValue: 3,
        types: ['Creature'],
        supertypes: [],
        subtypes: ['Pegasus'],
        colorIdentity: [Color.WHITE],
        power: '2',
        toughness: '2',
        rarity: Rarity.COMMON,
        releaseDate: new Date('2021-02-05'),
        releaseSet: 'khm',
        releaseSetName: 'Kaldheim',
        imageUrl:
          'https://cards.scryfall.io/normal/front/5/c/5c5373dd-4aec-4e93-97fb-a639aa096764.jpg',
        artUrl:
          'https://cards.scryfall.io/art_crop/front/5/c/5c5373dd-4aec-4e93-97fb-a639aa096764.jpg',
        edhrecRank: 3113,
      },
      {
        oracleId: '1f74e26f-5cf3-4b0e-bcc6-f858599474fc',
        name: 'Asmoranomardicadaistinaculdacar',
        manaValue: 0,
        types: ['Creature'],
        supertypes: ['Legendary'],
        subtypes: ['Human', 'Wizard'],
        colorIdentity: [Color.BLACK, Color.RED],
        power: '3',
        toughness: '3',
        rarity: Rarity.RARE,
        releaseDate: new Date('2021-06-18'),
        releaseSet: 'mh2',
        releaseSetName: 'Modern Horizons 2',
        imageUrl:
          'https://cards.scryfall.io/normal/front/d/9/d99a9a7d-d9ca-4c11-80ab-e39d5943a315.jpg',
        artUrl:
          'https://cards.scryfall.io/art_crop/front/d/9/d99a9a7d-d9ca-4c11-80ab-e39d5943a315.jpg',
        edhrecRank: 12728,
      },
      {
        oracleId: '25fc274f-d5af-4174-b8e8-c2e65bb4c13f',
        name: 'Airdrop Condor',
        manaValue: 5,
        types: ['Creature'],
        supertypes: [],
        subtypes: ['Bird'],
        colorIdentity: [Color.RED],
        power: '2',
        toughness: '2',
        rarity: Rarity.UNCOMMON,
        releaseDate: new Date('2002-10-07'),
        releaseSet: 'ons',
        releaseSetName: 'Onslaught',
        imageUrl:
          'https://cards.scryfall.io/normal/front/e/c/ec9796ac-11e2-4295-bf00-f684d0111970.jpg',
        artUrl:
          'https://cards.scryfall.io/art_crop/front/e/c/ec9796ac-11e2-4295-bf00-f684d0111970.jpg',
        edhrecRank: 24500,
      },
      {
        oracleId: '00c0543c-2a1f-4425-8283-4062d74a1637',
        name: 'Solemn Simulacrum',
        manaValue: 4,
        types: ['Artifact', 'Creature'],
        supertypes: [],
        subtypes: ['Golem'],
        colorIdentity: [],
        power: '2',
        toughness: '2',
        rarity: Rarity.RARE,
        releaseDate: new Date('2003-10-02'),
        releaseSet: 'mrd',
        releaseSetName: 'Mirrodin',
        imageUrl:
          'https://cards.scryfall.io/normal/front/d/a/daafd816-f7c1-4630-9e5c-a1e5db570a35.jpg?1783903212',
        artUrl:
          'https://cards.scryfall.io/art_crop/front/d/a/daafd816-f7c1-4630-9e5c-a1e5db570a35.jpg?1783903212',
        edhrecRank: 65,
      },
      {
        oracleId: 'd3a0b660-358c-41bd-9cd2-41fbf3491b1a',
        name: 'Birds of Paradise',
        manaValue: 1,
        types: ['Creature'],
        supertypes: [],
        subtypes: ['Bird', 'Avatar'],
        colorIdentity: [Color.GREEN],
        power: '0',
        toughness: '1',
        rarity: Rarity.RARE,
        releaseDate: new Date('1993-08-05'),
        releaseSet: 'lea',
        releaseSetName: 'Limited Edition Alpha',
        imageUrl:
          'https://cards.scryfall.io/normal/front/4/9/492c2f9a-51e7-4e0f-9899-23bf43ea988b.jpg?1783903230',
        artUrl:
          'https://cards.scryfall.io/art_crop/front/4/9/492c2f9a-51e7-4e0f-9899-23bf43ea988b.jpg?1783903230',
        edhrecRank: 12,
      },
      {
        oracleId: '45900b2f-f6a9-4c42-9642-008f3c1cf6dd',
        name: 'Tarmogoyf',
        manaValue: 2,
        types: ['Creature'],
        supertypes: [],
        subtypes: ['Lhurgoyf'],
        colorIdentity: [Color.GREEN],
        power: '*',
        toughness: '*+1',
        rarity: Rarity.RARE,
        releaseDate: new Date('2007-05-04'),
        releaseSet: 'fut',
        releaseSetName: 'Future Sight',
        imageUrl:
          'https://cards.scryfall.io/normal/front/8/b/8be5ee47-8f8a-4e3c-b1a1-9ca0e1fdec7f.jpg?1789127270',
        artUrl:
          'https://cards.scryfall.io/art_crop/front/8/b/8be5ee47-8f8a-4e3c-b1a1-9ca0e1fdec7f.jpg?1789127270',
        edhrecRank: 3500,
      },
    ];

    for (const card of cards) {
      await cardRepository.upsert(card);
    }
  },
};
