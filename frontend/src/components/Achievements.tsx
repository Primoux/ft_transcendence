import { Lock, Trophy } from 'lucide-react';
import ErrorMessage from './ErrorMessage';
import { useAchievements } from './hooks/useAchievements';
import Spinner from './Spinner';

type AchievementsProps = { username: string };

function Achievements({ username }: AchievementsProps) {
  const result = useAchievements(username);

  if (result.status === 'loading') return <Spinner />;
  if (result.status === 'private') return null; // UserStats already says the profile is private, no need to say it twice
  if (result.status === 'error')
    return <ErrorMessage size="sm" message="Error while loading achievements." />;

  const achievements = result.achievements;
  const unlockedCount = achievements.filter(
    (achievement) => achievement.unlockedAt !== null,
  ).length;
  // most recently unlocked first, locked ones after (in their original order)
  const sorted = [...achievements].sort((a, b) => {
    if (a.unlockedAt === null || b.unlockedAt === null)
      return Number(a.unlockedAt === null) - Number(b.unlockedAt === null);
    return b.unlockedAt.localeCompare(a.unlockedAt);
  });

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between">
        <h2 className="font-beleren text-lg">Achievements</h2>
        <span className="text-sm text-base-content/70">
          {unlockedCount} / {achievements.length}
        </span>
      </div>
      <progress
        className="progress progress-primary w-full"
        value={unlockedCount}
        max={Math.max(achievements.length, 1)}
      />
      <ul className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-96 overflow-y-auto pr-1">
        {sorted.map((achievement) => {
          const { unlockedAt } = achievement;
          const unlocked = unlockedAt !== null;
          return (
            <li
              key={achievement.id}
              className={`flex flex-col items-center gap-1 rounded-box bg-base-200 p-3 text-center ${unlocked ? '' : 'opacity-50'}`}
            >
              {/* TODO: use achievement.icon once the team decides what it holds (seed has 'path' for now) */}
              {unlocked ? (
                <Trophy className="size-8 text-primary" aria-hidden />
              ) : (
                <Lock className="size-8" aria-hidden />
              )}
              <span className="font-semibold text-sm">{achievement.title}</span>
              <span className="text-xs text-base-content/70 line-clamp-2">
                {achievement.description}
              </span>
              <span className="mt-auto text-xs text-base-content/60">
                {unlockedAt === null ? 'Locked' : new Date(unlockedAt).toLocaleDateString()}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default Achievements;
