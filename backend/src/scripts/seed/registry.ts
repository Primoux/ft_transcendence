import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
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
        oracleId: 'c186835d-9af2-4b24-a4f6-c5c567840b9b',
        name: 'Black Lotus',
        manaValue: 0,
        types: ['Artifact'],
        supertypes: [],
        subtypes: [],
        colorIdentity: [],
        power: null,
        toughness: null,
        rarity: Rarity.RARE,
        releaseDate: new Date('1993-08-05'),
        releaseSet: 'lea',
        releaseSetName: 'Limited Edition Alpha',
        imageUrl:
          'https://cards.scryfall.io/normal/front/b/d/bd8fa327-dd41-4737-8f19-2cf5eb1f7cdd.jpg',
        artUrl:
          'https://cards.scryfall.io/art_crop/front/b/d/bd8fa327-dd41-4737-8f19-2cf5eb1f7cdd.jpg',
        edhrecRank: 1200,
      },
      {
        oracleId: '67584666-88fb-47ea-a2fb-6d87131a4781',
        name: 'Lightning Bolt',
        manaValue: 1,
        types: ['Instant'],
        supertypes: [],
        subtypes: [],
        colorIdentity: [Color.RED],
        power: null,
        toughness: null,
        rarity: Rarity.COMMON,
        releaseDate: new Date('1993-08-05'),
        releaseSet: 'lea',
        releaseSetName: 'Limited Edition Alpha',
        imageUrl:
          'https://cards.scryfall.io/normal/front/e/3/e3285e6b-3e79-4d7c-bf96-d920f973b122.jpg',
        artUrl:
          'https://cards.scryfall.io/art_crop/front/e/3/e3285e6b-3e79-4d7c-bf96-d920f973b122.jpg',
        edhrecRank: 5,
      },
      {
        oracleId: '6b3f745e-49fa-4e0e-8ea2-1f5be6cb7de0',
        name: 'Counterspell',
        manaValue: 2,
        types: ['Instant'],
        supertypes: [],
        subtypes: [],
        colorIdentity: [Color.BLUE],
        power: null,
        toughness: null,
        rarity: Rarity.UNCOMMON,
        releaseDate: new Date('1993-08-05'),
        releaseSet: 'lea',
        releaseSetName: 'Limited Edition Alpha',
        imageUrl:
          'https://cards.scryfall.io/normal/front/4/f/4f616706-ec97-4923-bb1e-11a69fbaa1f8.jpg?1783909630',
        artUrl:
          'https://cards.scryfall.io/art_crop/front/4/f/4f616706-ec97-4923-bb1e-11a69fbaa1f8.jpg?1783909630',
        edhrecRank: 10,
      },
      {
        oracleId: '6ad8011d-3471-4369-9d68-b264cc027487',
        name: 'Sol Ring',
        manaValue: 1,
        types: ['Artifact'],
        supertypes: [],
        subtypes: [],
        colorIdentity: [],
        power: null,
        toughness: null,
        rarity: Rarity.UNCOMMON,
        releaseDate: new Date('1993-08-05'),
        releaseSet: 'lea',
        releaseSetName: 'Limited Edition Alpha',
        imageUrl:
          'https://cards.scryfall.io/normal/front/f/c/fc817e07-c1f3-469f-9cf7-0945dea7400f.jpg?1793021181',
        artUrl:
          'https://cards.scryfall.io/art_crop/front/f/c/fc817e07-c1f3-469f-9cf7-0945dea7400f.jpg?1793021181',
        edhrecRank: 1,
      },
      {
        oracleId: '550c74d4-1fcb-406a-b02a-639a760a4380',
        name: 'Ancestral Recall',
        manaValue: 1,
        types: ['Instant'],
        supertypes: [],
        subtypes: [],
        colorIdentity: [Color.BLUE],
        power: null,
        toughness: null,
        rarity: Rarity.RARE,
        releaseDate: new Date('1993-08-05'),
        releaseSet: 'lea',
        releaseSetName: 'Limited Edition Alpha',
        imageUrl:
          'https://cards.scryfall.io/normal/front/2/3/2398892d-28e9-4009-81ec-0d544af79d2b.jpg?1783939333',
        artUrl:
          'https://cards.scryfall.io/art_crop/front/2/3/2398892d-28e9-4009-81ec-0d544af79d2b.jpg?1783939333',
        edhrecRank: 15000,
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
      {
        oracleId: '82004860-e589-4e38-8d61-8c0210e4ea39',
        name: 'Demonic Tutor',
        manaValue: 2,
        types: ['Sorcery'],
        supertypes: [],
        subtypes: [],
        colorIdentity: [Color.BLACK],
        power: null,
        toughness: null,
        rarity: Rarity.UNCOMMON,
        releaseDate: new Date('1993-08-05'),
        releaseSet: 'lea',
        releaseSetName: 'Limited Edition Alpha',
        imageUrl:
          'https://cards.scryfall.io/normal/front/a/2/a24b4cb6-cebb-428b-8654-74347a6a8d63.jpg?1783915679',
        artUrl:
          'https://cards.scryfall.io/art_crop/front/a/2/a24b4cb6-cebb-428b-8654-74347a6a8d63.jpg?1783915679',
        edhrecRank: 2,
      },
      {
        oracleId: '956381ba-6d37-4a8a-846c-bad79222dbee',
        name: 'Force of Will',
        manaValue: 5,
        types: ['Instant'],
        supertypes: [],
        subtypes: [],
        colorIdentity: [Color.BLUE],
        power: null,
        toughness: null,
        rarity: Rarity.UNCOMMON,
        releaseDate: new Date('1996-06-10'),
        releaseSet: 'all',
        releaseSetName: 'Alliances',
        imageUrl:
          'https://cards.scryfall.io/normal/front/8/9/89f612d6-7c59-4a7b-a87d-45f789e88ba5.jpg?1789015964',
        artUrl:
          'https://cards.scryfall.io/art_crop/front/8/9/89f612d6-7c59-4a7b-a87d-45f789e88ba5.jpg?1789015964',
        edhrecRank: 300,
      },
    ];

    for (const card of cards) {
      await cardRepository.upsert(card);
    }
  },
};
