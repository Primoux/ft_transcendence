import type { Request, Response } from 'express';
import express from 'express';
import * as zod from 'zod';
import {
  DailyGame,
  Rarity as DatabaseRarity,
  GameMode,
  GameSession,
  GameStatus,
  MagicCard,
  Prisma,
} from '../../generated/client.ts';
import {
  cardRepository,
  dailyGameRepository,
  gameSessionRepository,
  guessRepository,
} from '../data/repositories/index.ts';
import {
  AttributeStatus,
  CardEntity,
  ColorIdentity,
  Rarity as FrontRarity,
  GuessEntity,
  GuessResult,
} from '../types/game.types.ts';
import { normalizeToUtcDay } from '../utils/date.ts';
import { dailyCardQuerySchema, guessSchema } from '../utils/validation/zodSchema.ts';
import leaderboardRoutes from './leaderboardRoutes.ts';
import { gamesStarted, gamesWon, guessesMade } from './metricsRoutes.ts';
import { sendValidationError } from '../utils/validation/validationError.ts';

const router = express.Router();

const DEFAULT_PLAYABLE_CARDS_LIMIT = 5000;

router.get('/', (req: Request, res: Response) => {
  res.json({ msg: 'hw' });
});

router.get('/classic/init', async (req: Request, res: Response) => {
  if (!req.userId) {
    return res.status(401).json({ err: 'no user logged' });
  }
  res.status(200);
  try {
    var cardPool: MagicCard[] = await cardRepository.findAllPlayable(DEFAULT_PLAYABLE_CARDS_LIMIT);
    const today: Date = normalizeToUtcDay(new Date());

    var session: GameSession | null = await gameSessionRepository.findByUserAndDateAndMode(
      req.userId,
      today,
      GameMode.CLASSIC,
    );
    if (!session) {
      const daily: DailyGame = await dailyGameRepository.findOrCreate(
        cardPool[Math.floor(Math.random() * cardPool.length)].oracleId,
        today,
        GameMode.CLASSIC,
      );
      session = await gameSessionRepository.create({ userId: req.userId, dailyGameId: daily.id });
      gamesStarted.inc();
      res.status(201);
    }
    let dailyCard: MagicCard | null = await dailyGameRepository.findTargetCard(session.dailyGameId);
    if (!dailyCard) throw new Error('could not retrieve daily solution for this mode');
    var dailyCardEntity: CardEntity = buildCardEntity(dailyCard);
    console.log(dailyCard.name);
    var guessCardList: MagicCard[] = await guessRepository.findGuessedCardsBySession(session.id);
    var totalWinners = await gameSessionRepository.countWinnersByDailyGameId(session.dailyGameId);
    // so a reloaded won game still shows the player's place among the day's winners
    var winnerRank =
      session.status === GameStatus.WON
        ? await gameSessionRepository.findWinnerRank(session.id)
        : null;
  } catch (err) {
    return res.status(500).json({ err: 'database issue' });
  }
  const frontCardPool: GuessEntity[] = cardPool.map((item) => ({
    id: item.oracleId,
    name: item.name,
    artUrl: item.artUrl,
  }));
  try {
    var guessResultList: GuessResult[] = guessCardList.map((card) => {
      let cardEntity = buildCardEntity(card);
      return {
        win: cardEntity.id === dailyCardEntity.id,
        fullCardUrl: cardEntity.id === dailyCardEntity.id ? card.imageUrl : undefined,
        card: cardEntity,
        comp: buildGuessComp(cardEntity, dailyCardEntity),
      };
    });
  } catch (err) {
    return res.status(500).json({ err: "couldn't resolve card properties" });
  }
  return res.json({
    pool: frontCardPool,
    session: session.id,
    guessResultList: guessResultList,
    totalWinners,
    winnerRank,
  });
});

// card: null when there was no game that day, or for today's card until the user has won,
// so the leaderboard can't spoil it
router.get('/classic/daily-card', async (req: Request, res: Response) => {
  if (!req.userId) {
    return res.status(401).json({ err: 'no user logged' });
  }
  const parsedQuery = dailyCardQuerySchema.safeParse(req.query);
  if (!parsedQuery.success) {
    return sendValidationError(res, parsedQuery.error);
  }
  const day = normalizeToUtcDay(parsedQuery.data.date);
  const today = normalizeToUtcDay(new Date());
  if (day > today) {
    return res.status(200).json({ card: null });
  }

  try {
    const daily = await dailyGameRepository.findByDateAndMode(day, GameMode.CLASSIC);
    if (!daily) {
      return res.status(200).json({ card: null });
    }
    if (day.getTime() === today.getTime()) {
      const session = await gameSessionRepository.findByUserAndGame(req.userId, daily.id);
      if (session?.status !== GameStatus.WON) {
        return res.status(200).json({ card: null });
      }
    }
    const card = await dailyGameRepository.findTargetCard(daily.id);
    if (!card) {
      return res.status(200).json({ card: null });
    }
    return res.status(200).json({ card: { name: card.name, imageUrl: card.imageUrl } });
  } catch (err) {
    return res.status(500).json({ err: 'database issue' });
  }
});

router.post('/guess', async (req: Request, res: Response) => {
  if (!req.userId) {
    return res.status(401).json({ err: 'no user logged' });
  }
  const parsedInput = guessSchema.safeParse(req.body);
  if (!parsedInput.success) {
    return res.status(404).json({ err: parsedInput.error.issues });
  }
  try {
    const today: Date = normalizeToUtcDay(new Date());
    var session: GameSession | null = await gameSessionRepository.findByUserAndDateAndMode(
      req.userId,
      today,
      GameMode.CLASSIC,
    );
    if (!session) {
      return res.status(404).json({ err: 'no session found' });
    }
    var rawGuess: MagicCard | null = await cardRepository.findById(parsedInput.data.card);
    if (!rawGuess) {
      return res.status(404).json({ err: 'no card found with id ' + parsedInput.data.card });
    }
    var rawAnswer: MagicCard | null = await dailyGameRepository.findTargetCard(session.dailyGameId);
    if (!rawAnswer) {
      throw new Error('could not retrieve daily solution for this mode');
    }
    await guessRepository.create(session.id, rawGuess.oracleId);
    guessesMade.inc();
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      return res.status(406).json({ err: 'card already guessed for this game session' });
    }
    return res.status(500).json({ err: 'database issue' });
  }
  try {
    var guessEntity: CardEntity = buildCardEntity(rawGuess);
    var answerEntity: CardEntity = buildCardEntity(rawAnswer);
  } catch (err) {
    return res.status(500).json({ err: "couldn't resolve card properties" });
  }
  let result: GuessResult = {
    win: guessEntity.id === answerEntity.id,
    fullCardUrl: guessEntity.id === answerEntity.id ? rawGuess.imageUrl : undefined,
    card: guessEntity,
    comp: buildGuessComp(guessEntity, answerEntity),
  };
  let winnerRank: number | null = null;
  if (result.win) {
    const now = new Date();
    const elapsedTimeMs = Math.max(0, now.getTime() - session.createdAt.getTime());

    session = await gameSessionRepository.updateById(session.id, {
      status: GameStatus.WON,
      elapsedTimeMs,
      wonAt: now,
    });
    if (!session) {
      return res.status(404).json({ err: 'cannot find game session to update status' });
    }
    gamesWon.inc();
    winnerRank = await gameSessionRepository.findWinnerRank(session.id);
  }
  return res.status(200).json({ result: result, winnerRank });
});

router.use('/classic/leaderboard', leaderboardRoutes);

// router.post("/classic/session", async (req: Request, res: Response) => {
// 	try {
// 		// const userId = req.user.id;
// 		const dailyClassic: DailyGame = await dailyGameRepository.find(new Date(), GameMode.CLASSIC);
// 		if (!dailyClassic) {
// 			return res.status(404).json({error: "daily game not found"});
// 		}
// 		let sessionClassic: GameSession | null = await gameSessionRepository.findByGame("null", dailyClassic.id);
// 		if (!sessionClassic) {
// 			sessionClassic = await gameSessionRepository.createAnon( dailyClassic.id);
// 		}
// 		res.cookie("gameSession", sessionClassic.id, {
// 			httpOnly: true,
// 			sameSite: "strict",
// 			maxAge: 30 * 24 * 60 * 60 * 1000,
// 		});
// 		return res.status(200).json({success: true});
// 	} catch (err) {
// 		return res.status(500).json({success: false, error: "error init session"});
// 	}
// });

const COLOR_IDENTITY_RECORD: Record<string, ColorIdentity> = {
  WHITE: 'White',
  BLACK: 'Black',
  BLUE: 'Blue',
  RED: 'Red',
  GREEN: 'Green',
  COLORLESS: 'Colorless',
} as const;

const RARITY_RECORD: Record<DatabaseRarity, FrontRarity> = {
  COMMON: 'Common',
  UNCOMMON: 'Uncommon',
  RARE: 'Rare',
  MYTHIC: 'Mythic',
  SPECIAL: 'Special',
  BONUS: 'Bonus',
} as const;

function buildCardEntity(rawCard: MagicCard): CardEntity {
  return {
    id: rawCard.oracleId,
    name: rawCard.name,
    artUrl: rawCard.artUrl,
    manaValue: rawCard.manaValue,
    colorIdentity: rawCard.colorIdentity.map((stringColor) => {
      const cardColor: ColorIdentity = COLOR_IDENTITY_RECORD[stringColor];
      if (cardColor === undefined) {
        throw new Error('cannot match colors');
      }
      return cardColor;
    }),
    legStatus: rawCard.supertypes.includes('Legendary'),
    types: rawCard.types,
    subtypes: rawCard.subtypes,
    power:
      rawCard.power === null ? undefined : rawCard.power.includes('*') ? 'Variable' : rawCard.power,
    toughness:
      rawCard.toughness === null
        ? undefined
        : rawCard.toughness.includes('*')
          ? 'Variable'
          : rawCard.toughness,
    rarity:
      RARITY_RECORD[rawCard.rarity] ??
      (() => {
        throw new Error('cannot match rarities');
      })(),
    releaseSet: rawCard.releaseSet,
    releaseSetName: rawCard.releaseSetName,
    releaseYear: rawCard.releaseDate.getFullYear(),
  };
}

function buildGuessComp(guess: CardEntity, answer: CardEntity): Record<string, AttributeStatus> {
  return {
    manaValue: compareNumber(answer.manaValue, guess.manaValue),
    colorIdentity: compareArray(answer.colorIdentity, guess.colorIdentity),
    legStatus: guess.legStatus === answer.legStatus ? 'correct' : 'incorrect',
    types: compareArray(answer.types, guess.types),
    subtypes: compareArray(answer.subtypes, guess.subtypes),
    power: compareStringNumber(answer.power, guess.power),
    toughness: compareStringNumber(answer.toughness, guess.toughness),
    rarity: guess.rarity === answer.rarity ? 'correct' : 'incorrect',
    releaseSet:
      guess.releaseSet === answer.releaseSet
        ? 'correct'
        : guess.releaseYear === answer.releaseYear
          ? 'partially'
          : 'incorrect',
    releaseYear: compareNumber(answer.releaseYear, guess.releaseYear),
  };
}

const compareNumber = (a: number, b: number): AttributeStatus => {
  return a === b ? 'correct' : a < b ? 'lower' : 'higher';
};

const compareArray = (a: any[], b: any[]): AttributeStatus => {
  return a.length === b.length && a.every((elt) => b.includes(elt))
    ? 'correct'
    : a.some((elt) => b.includes(elt))
      ? 'partially'
      : 'incorrect';
};

const compareStringNumber = (a: string | undefined, b: string | undefined): AttributeStatus => {
  if (a === b) {
    return 'correct';
  }
  if (a === undefined || b === undefined || a === 'Variable' || b === 'Variable') {
    return 'incorrect';
  }
  return a.localeCompare(b, undefined, { numeric: true }) < 0 ? 'lower' : 'higher';
};

export default router;
