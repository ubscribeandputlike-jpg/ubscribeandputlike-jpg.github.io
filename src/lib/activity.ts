import type { ActivityItem, Wish } from '../types';

/**
 * Строит ленту активности пары из уже загруженных желаний.
 * Личные желания и комментарии к ним в ленту не попадают.
 */
export function buildActivity(wishes: Wish[], limit = 6): ActivityItem[] {
  const items: ActivityItem[] = [];

  for (const wish of wishes) {
    if (wish.visibility !== 'shared') continue;

    items.push({
      id: `wish-${wish.id}`,
      type: 'wish',
      at: wish.created_at,
      actor: wish.author,
      wishId: wish.id,
      wishTitle: wish.title,
    });

    if (wish.status === 'done' && wish.completed_at) {
      items.push({
        id: `done-${wish.id}-${wish.completed_at}`,
        type: 'done',
        at: wish.completed_at,
        actor: null,
        wishId: wish.id,
        wishTitle: wish.title,
      });
    }

    for (const comment of wish.comments) {
      items.push({
        id: `comment-${comment.id}`,
        type: 'comment',
        at: comment.created_at,
        actor: comment.author,
        wishId: wish.id,
        wishTitle: wish.title,
        comment: comment.body,
      });
    }
  }

  return items
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
    .slice(0, limit);
}
