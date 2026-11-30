import { useMemo } from 'react';
import { useStore } from './store';
import { localeOf, makeT, type Lang, type T } from './i18n';
import { formatDate, formatMonth } from './logic/dates';
import { formatCents } from './logic/money';
import type { Member } from './types';

export interface I18n {
  t: T;
  lang: Lang;
  locale: string;
  date: (s: string) => string;
  month: (m: string) => string;
  money: (cents: number) => string;
}

/** Lingua dell'app = lingua madre della persona che la sta usando («Io sono»). */
export function useI18n(): I18n {
  const { state } = useStore();
  const me = state.members.find((m) => m.id === state.settings.meId);
  const lang: Lang = me?.lang ?? 'it';
  return useMemo(() => {
    const locale = localeOf(lang);
    return {
      t: makeT(lang),
      lang,
      locale,
      date: (s) => formatDate(s, locale),
      month: (m) => formatMonth(m, locale),
      money: (c) => formatCents(c, locale),
    };
  }, [lang]);
}

export function useMembers() {
  const { state } = useStore();
  const { t } = useI18n();
  return useMemo(() => {
    const byId = new Map<string, Member>(state.members.map((m) => [m.id, m]));
    return {
      members: state.members,
      byId,
      name: (id: string | null) => (id ? byId.get(id)?.name || t('exMember') : t('everyone')),
    };
  }, [state.members, t]);
}
