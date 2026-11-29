import { User } from '../api';

export function Avatar({ user, large }: { user: User; large?: boolean }) {
  const pictureUrl = user.profilePictureS3Key
    ? `https://images.slacklineinternational.org/${user.profilePictureS3Key}`
    : undefined;
  return (
    <span className={`avatar ${large ? 'large' : ''}`}>
      {pictureUrl ? (
        <img alt="" src={pictureUrl} />
      ) : (
        `${user.name?.substring(0, 1) ?? ''}${user.surname?.substring(0, 1) ?? ''}`
      )}
    </span>
  );
}
