import { useOutletContext } from 'react-router-dom';
import type { AppOutletContext } from '../components/AppLayout';
import { useAuth } from '../context/AuthContext';
import type { CoupleMember, Wish } from '../types';
import { useCoupleContext } from './useCouple';
import { useWishes } from './useWishes';

/** Доступ к действиям оболочки приложения (например, открыть форму нового желания). */
export function useAppShell(): AppOutletContext {
  return useOutletContext<AppOutletContext>();
}

/**
 * Общие данные основных экранов: пользователь, пара, участники, категории и желания.
 * AppLayout гарантирует, что к моменту рендера дочерних страниц пара уже загружена.
 */
export function useAppData() {
  const { user, profile } = useAuth();
  const coupleQuery = useCoupleContext();
  const context = coupleQuery.data ?? null;

  const couple = context?.couple ?? null;
  const members = context?.members ?? [];
  const categories = context?.categories ?? [];

  const wishesQuery = useWishes(couple?.id);
  const wishes: Wish[] = wishesQuery.data ?? [];

  const me = members.find((member) => member.user_id === user?.id) ?? null;
  const partner: CoupleMember | null =
    members.find((member) => member.user_id !== user?.id) ?? null;

  const sharedWishes = wishes.filter((wish) => wish.visibility === 'shared');
  const myWishes = wishes.filter((wish) => wish.author_id === user?.id);
  const myPersonalWishes = myWishes.filter((wish) => wish.visibility === 'personal');

  return {
    user,
    profile,
    couple,
    members,
    categories,
    wishes,
    sharedWishes,
    myWishes,
    myPersonalWishes,
    me,
    partner,
    wishesQuery,
    coupleQuery,
  };
}
