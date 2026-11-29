import { useAchievements } from './hooks/useAchievements';
import Spinner from './Spinner';

type AchievementsProps = { username: string };

function Achievements({ username }: AchievementsProps) {
  const result = useAchievements(username);

  if (result.status === 'loading') return <Spinner />;
  if (result.status === 'private') return null; // UserStats already says the profile is private, no need to say it twice
  if (result.status === 'error') return <p>Error while loading achievements.</p>;

  const achievements = result.achievements;
  const unlockedCount = achievements.filter(
    (achievement) => achievement.unlockedAt !== null,
  ).length;

  return (
    <>
      <h2>
        Achievements ({unlockedCount} / {achievements.length})
      </h2>
      <ul>
        {achievements.map((achievement) => (
          <li key={achievement.id}>
            <strong>{achievement.title}</strong> : {achievement.description}{' '}
            {achievement.unlockedAt === null
              ? '(locked)'
              : `(unlocked on ${new Date(achievement.unlockedAt).toLocaleDateString()})`}
          </li>
        ))}
      </ul>
    </>
  );
}

export default Achievements;
