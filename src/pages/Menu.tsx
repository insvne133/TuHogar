import { useState, type FormEvent } from 'react';
import { useStore } from '../store';
import { useI18n, useMembers } from '../hooks';
import type { Key } from '../i18n';
import type { Meal, Recipe } from '../types';
import { newId } from '../logic/id';
import { addDays, today, weekStart } from '../logic/dates';
import { guessAisle, missingIngredients, normalizeName } from '../logic/shopping';
import { Chip, Empty, ErrorText, Modal, Section } from '../components/ui';
import { Comments, ProposalCard } from '../components/Proposals';
import recipesImg from '../assets/recipes.webp';
import { Translated } from '../components/Translated';
import { openProposals, propose, revise } from '../logic/proposals';
import type { MenuChoice } from '../types';

const MEALS: { id: Meal; icon: string }[] = [
  { id: 'colazione', icon: '☕' },
  { id: 'pranzo', icon: '🍝' },
  { id: 'cena', icon: '🌙' },
];
const mealKey = (m: Meal) => `meal_${m}` as Key;

function RecipeForm({ initial, onSave }: { initial?: Recipe; onSave: (r: Omit<Recipe, 'id'>) => void }) {
  const { t } = useI18n();
  const [name, setName] = useState(initial?.name ?? '');
  const [meal, setMeal] = useState<Meal>(initial?.meal ?? 'pranzo');
  const [servings, setServings] = useState(String(initial?.servings ?? 2));
  const [minutes, setMinutes] = useState(String(initial?.minutes ?? 20));
  const [ings, setIngs] = useState(initial ? initial.ingredients.map((i) => (i.qty ? `${i.name} | ${i.qty}` : i.name)).join('\n') : '');
  const [steps, setSteps] = useState(initial?.steps ?? '');
  const [error, setError] = useState<Key | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const s = Number(servings.trim());
    const m = Number(minutes.trim());
    if (!name.trim()) return setError('e_r_name');
    if (!Number.isInteger(s) || s < 1 || s > 50) return setError('e_r_serv');
    if (!Number.isInteger(m) || m < 1 || m > 1440) return setError('e_r_min');
    const ingredients = ings
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => {
        const [n, q = ''] = l.split('|');
        return { name: n.trim(), qty: q.trim() };
      })
      .filter((i) => i.name);
    if (ingredients.length === 0) return setError('e_r_ing');
    onSave({ name: name.trim(), meal, servings: s, minutes: m, ingredients, steps: steps.trim() });
  };

  return (
    <form className="form" onSubmit={submit} noValidate>
      <label>
        {t('r_name')}
        <input value={name} onChange={(e) => setName(e.target.value)} autoFocus maxLength={80} />
      </label>
      <div className="row3">
        <label>
          {t('r_meal')}
          <select value={meal} onChange={(e) => setMeal(e.target.value as Meal)}>
            {MEALS.map((m) => (
              <option key={m.id} value={m.id}>
                {t(mealKey(m.id))}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t('r_servings')}
          <input inputMode="numeric" value={servings} onChange={(e) => setServings(e.target.value)} />
        </label>
        <label>
          {t('r_minutes')}
          <input inputMode="numeric" value={minutes} onChange={(e) => setMinutes(e.target.value)} />
        </label>
      </div>
      <label>
        {t('r_ings')}
        <textarea rows={5} value={ings} onChange={(e) => setIngs(e.target.value)} placeholder={t('r_ings_ph')} />
      </label>
      <label>
        {t('r_steps')}
        <textarea rows={5} value={steps} onChange={(e) => setSteps(e.target.value)} />
      </label>
      <ErrorText>{error && t(error)}</ErrorText>
      <button className="btn primary" type="submit">
        {t('save_recipe')}
      </button>
    </form>
  );
}

export function Menu() {
  const { state, update } = useStore();
  const { t, date, lang } = useI18n();
  const { name } = useMembers();
  // Bozza della settimana: le scelte non cambiano il menu finché tutti non accettano la proposta.
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [editingProposal, setEditingProposal] = useState<string | null>(null);
  const menuProposals = openProposals(state, 'menu');
  const [tab, setTab] = useState<'settimana' | 'ricettario'>('settimana');
  const [meal, setMeal] = useState<Meal>('colazione');
  const [start, setStart] = useState(weekStart(today()));
  const [viewing, setViewing] = useState<Recipe | null>(null);
  const [editing, setEditing] = useState<Recipe | 'new' | null>(null);
  const [notice, setNotice] = useState('');

  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const weekPlan = state.plan.filter((p) => p.date >= days[0] && p.date <= days[6]);
  const inMeal = state.recipes.filter((r) => r.meal === meal);

  const planned = (day: string, m: Meal) => weekPlan.find((p) => p.date === day && p.meal === m)?.recipeId ?? '';
  const slotValue = (day: string, m: Meal) => draft[`${day}|${m}`] ?? planned(day, m);
  const setSlot = (day: string, m: Meal, recipeId: string) => setDraft((d) => ({ ...d, [`${day}|${m}`]: recipeId }));
  const changes = Object.entries(draft).filter(([k, v]) => {
    const [day, m] = k.split('|');
    return v !== planned(day, m as Meal) || editingProposal !== null;
  });

  const editProposal = (pid: string) => {
    const p = state.proposals.find((x) => x.id === pid);
    if (!p) return;
    setDraft(Object.fromEntries((p.menu ?? []).map((c) => [`${c.date}|${c.meal}`, c.recipeId])));
    setEditingProposal(pid);
    setTab('settimana');
    if (p.menu?.[0]) setStart(weekStart(p.menu[0].date));
  };

  const sendMenu = () => {
    const menu: MenuChoice[] = Object.entries(draft)
      .filter(([, v]) => v)
      .map(([k, recipeId]) => {
        const [day, m] = k.split('|');
        return { date: day, meal: m as Meal, recipeId };
      });
    if (menu.length === 0) return;
    const me = state.settings.meId;
    const input = { kind: 'menu' as const, items: [], menu, estimate: null, note: '' };
    update((s) => (editingProposal ? revise(s, editingProposal, input, me, lang) : propose(s, input, me, lang, newId)));
    setDraft({});
    setEditingProposal(null);
  };

  const addMissing = () => {
    if (weekPlan.length === 0) return setNotice(t('n_plan_first'));
    const missing = missingIngredients(weekPlan, state.recipes, state.pantry, state.shopping);
    if (missing.length === 0) return setNotice(t('n_all_have'));
    update((s) => ({ ...s, shopping: [...s.shopping, ...missing.map((i) => ({ id: newId(), name: i.name, qty: i.qty, aisle: guessAisle(i.name), checked: false }))] }));
    setNotice(t('n_added', { n: missing.length, list: missing.map((i) => i.name).join(', ') }));
  };

  const saveRecipe = (data: Omit<Recipe, 'id'>) => {
    update((s) => {
      if (editing && editing !== 'new') return { ...s, recipes: s.recipes.map((r) => (r.id === editing.id ? { ...data, id: r.id } : r)) };
      return { ...s, recipes: [...s.recipes, { ...data, id: newId(), lang, createdBy: s.settings.meId }] };
    });
    setMeal(data.meal);
    setEditing(null);
    setViewing(null);
  };

  const deleteRecipe = (r: Recipe) => {
    const used = state.plan.filter((p) => p.recipeId === r.id).length;
    if (!confirm(used ? t('confirm_del_recipe_used', { x: r.name, n: used }) : t('confirm_del_recipe', { x: r.name }))) return;
    update((s) => ({ ...s, recipes: s.recipes.filter((x) => x.id !== r.id), plan: s.plan.filter((p) => p.recipeId !== r.id) }));
    setViewing(null);
  };

  return (
    <div className="page">
      <img className="hero-img" src={recipesImg} alt="" width={1200} height={500} />
      {menuProposals.map((p) => (
        <ProposalCard key={p.id} proposal={p} onEdit={() => editProposal(p.id)} />
      ))}
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'settimana'} className={tab === 'settimana' ? 'active' : ''} onClick={() => setTab('settimana')}>
          {t('tab_week')}
        </button>
        <button role="tab" aria-selected={tab === 'ricettario'} className={tab === 'ricettario' ? 'active' : ''} onClick={() => setTab('ricettario')}>
          {t('tab_recipes', { n: state.recipes.length })}
        </button>
      </div>

      {tab === 'settimana' ? (
        <Section
          title={t('week_range', { a: date(days[0]), b: date(days[6]) })}
          action={
            <div className="btn-group">
              <button className="icon-btn" onClick={() => setStart(addDays(start, -7))} aria-label={t('prev_week')}>
                ‹
              </button>
              <button className="btn ghost small" onClick={() => setStart(weekStart(today()))}>
                {t('today')}
              </button>
              <button className="icon-btn" onClick={() => setStart(addDays(start, 7))} aria-label={t('next_week')}>
                ›
              </button>
            </div>
          }
        >
          <button className="btn primary wide" onClick={addMissing}>
            {t('add_missing')}
          </button>
          {notice && (
            <p className="notice" role="status">
              {notice}
            </p>
          )}
          {editingProposal && (
            <p className="notice" role="status">
              {t('menu_editing', { x: name(state.proposals.find((p) => p.id === editingProposal)?.createdBy ?? null) })}
            </p>
          )}
          <div className="week">
            {days.map((d) => (
              <div key={d} className={`card day${d === today() ? ' is-today' : ''}`}>
                <h3>{date(d)}</h3>
                {MEALS.map((m) => {
                  return (
                    <label key={m.id} className="slot">
                      <span>
                        {m.icon} {t(mealKey(m.id))}
                      </span>
                      <select className={draft[`${d}|${m.id}`] !== undefined ? 'changed' : ''} value={slotValue(d, m.id)} onChange={(e) => setSlot(d, m.id, e.target.value)}>
                        <option value="">—</option>
                        {state.recipes
                          .filter((r) => r.meal === m.id)
                          .map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.name}
                            </option>
                          ))}
                      </select>
                    </label>
                  );
                })}
              </div>
            ))}
          </div>
          {changes.length > 0 && (
            <div className="sticky-bar" role="region" aria-label={t('menu_changes', { n: changes.length })}>
              <span className="small">{t('menu_changes', { n: changes.length })}</span>
              <div className="btn-row">
                <button className="btn ghost small" onClick={() => { setDraft({}); setEditingProposal(null); }}>
                  {t('menu_cancel')}
                </button>
                <button className="btn primary" onClick={sendMenu}>
                  {editingProposal ? t('menu_repropose') : t('menu_propose')}
                </button>
              </div>
            </div>
          )}
        </Section>
      ) : (
        <Section
          title={t('recipes')}
          action={
            <button className="btn primary" onClick={() => setEditing('new')}>
              {t('new_recipe')}
            </button>
          }
        >
          <div className="chips">
            {MEALS.map((m) => (
              <Chip key={m.id} active={meal === m.id} onClick={() => setMeal(m.id)}>
                {m.icon} {t(mealKey(m.id))}
              </Chip>
            ))}
          </div>
          {inMeal.length === 0 ? (
            <Empty icon="📖">{t('empty_recipes')}</Empty>
          ) : (
            <ul className="grid">
              {inMeal.map((r) => (
                <li key={r.id}>
                  <button className="card recipe" onClick={() => setViewing(r)}>
                    <strong>
                      <Translated text={r.name} from={r.lang} />
                    </strong>
                    <span className="muted small">{t('rec_meta', { m: r.minutes, s: r.servings, i: r.ingredients.length })}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Section>
      )}

      <Modal open={viewing !== null && editing === null} title={viewing?.name ?? ''} onClose={() => setViewing(null)} closeLabel={t('close')}>
        {viewing && (
          <div className="recipe-view">
            <p className="muted">{t('rec_meta', { m: viewing.minutes, s: viewing.servings, i: viewing.ingredients.length })}</p>
            <h3>{t('ingredients')}</h3>
            <ul className="ing">
              {viewing.ingredients.map((i, k) => (
                <li key={k}>
                  <Translated text={i.name} from={viewing.lang} /> {i.qty && <span className="muted">· {i.qty}</span>}{' '}
                  {state.pantry.some((p) => normalizeName(p.name) === normalizeName(i.name)) && <span className="tag ok">{t('in_home')}</span>}
                </li>
              ))}
            </ul>
            <h3>{t('preparation')}</h3>
            <ol className="steps">
              {viewing.steps
                .split('\n')
                .filter((s) => s.trim())
                .map((s, k) => (
                  <li key={k}>
                    <Translated text={s} from={viewing.lang} />
                  </li>
                ))}
            </ol>
            <h3>💬 {t('recipe_comments')}</h3>
            <Comments targetId={viewing.id} />
            <div className="btn-row">
              <button className="btn ghost" onClick={() => setEditing(viewing)}>
                {t('edit')}
              </button>
              <button className="btn danger" onClick={() => deleteRecipe(viewing)}>
                {t('delete')}
              </button>
            </div>
          </div>
        )}
      </Modal>
      <Modal open={editing !== null} title={editing === 'new' ? t('modal_new_recipe') : t('modal_edit_recipe')} onClose={() => setEditing(null)} closeLabel={t('close')}>
        <RecipeForm initial={editing && editing !== 'new' ? editing : undefined} onSave={saveRecipe} />
      </Modal>
    </div>
  );
}
