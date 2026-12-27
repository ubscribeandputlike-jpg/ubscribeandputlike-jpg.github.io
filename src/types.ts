export type Visibility = 'shared' | 'personal';
export type WishStatus = 'new' | 'discussing' | 'planned' | 'done' | 'postponed';
export type WishPriority = 'low' | 'medium' | 'high';
export type AvatarColor = 'violet' | 'rose' | 'amber' | 'teal' | 'sky' | 'fuchsia';
export type CoupleRole = 'owner' | 'member';

export interface ProfileLite {
  id: string;
  display_name: string;
  avatar_emoji: string;
  avatar_color: AvatarColor;
}

export interface Profile extends ProfileLite {
  default_visibility: Visibility;
  notify_new_wishes: boolean;
  notify_comments: boolean;
  notify_reactions: boolean;
  notify_status: boolean;
  created_at: string;
  updated_at: string;
}

export interface Couple {
  id: string;
  name: string;
  invite_code: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface CoupleMember {
  couple_id: string;
  user_id: string;
  role: CoupleRole;
  joined_at: string;
  profile: Profile | null;
}

export interface Category {
  id: string;
  couple_id: string;
  name: string;
  emoji: string;
  color: AvatarColor;
  description: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface WishPhoto {
  id: string;
  wish_id: string;
  uploader_id: string;
  storage_path: string;
  created_at: string;
  url?: string | null;
}

export interface WishLink {
  id: string;
  wish_id: string;
  url: string;
  title: string;
  created_at: string;
}

export interface WishReaction {
  wish_id: string;
  user_id: string;
  emoji: string;
  created_at: string;
}

export interface WishComment {
  id: string;
  wish_id: string;
  author_id: string;
  body: string;
  created_at: string;
  updated_at: string;
  author: ProfileLite | null;
}

export interface Wish {
  id: string;
  couple_id: string;
  author_id: string;
  category_id: string | null;
  title: string;
  description: string;
  visibility: Visibility;
  status: WishStatus;
  priority: WishPriority;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
  category: Category | null;
  author: ProfileLite | null;
  photos: WishPhoto[];
  links: WishLink[];
  reactions: WishReaction[];
  comments: WishComment[];
}

export interface CoupleContext {
  couple: Couple;
  members: CoupleMember[];
  categories: Category[];
}

export type NotificationType = 'new_wish' | 'comment' | 'reaction' | 'status';

export interface AppNotification {
  id: string;
  user_id: string;
  couple_id: string;
  actor_id: string | null;
  actor_name: string;
  type: NotificationType;
  wish_id: string | null;
  title: string;
  body: string;
  read_at: string | null;
  created_at: string;
}

export interface WishLinkInput {
  url: string;
  title: string;
}

export interface WishInput {
  title: string;
  description: string;
  category_id: string | null;
  visibility: Visibility;
  status: WishStatus;
  priority: WishPriority;
  links: WishLinkInput[];
}

export interface WishSavePayload extends WishInput {
  newPhotos: File[];
  removedPhotoIds: string[];
}

export interface ActivityItem {
  id: string;
  type: 'wish' | 'comment' | 'done';
  at: string;
  actor: ProfileLite | null;
  wishId: string;
  wishTitle: string;
  comment?: string;
}
