import { useState, type FormEvent } from 'react';
import { useStore } from '../store';
import { useI18n } from '../hooks';
import type { AisleKey } from '../types';
import { newId } from '../logic/id';
import { AISLES, groupByAisle, guessAisle, normalizeName } from '../logic/shopping';
import { Empty, Section } from '../components/ui';
import emptyShopping from '../assets/empty-shopping.webp';
import { ProposalCard, ProposalEditor } from '../components/Proposals';
import { openProposals } from '../logic/proposals';
import { Translated } from '../components/Translated';

export function Spesa() {
  const { state, update } = useStore();
  const { t, locale, lang } = useI18n();
  const [tab, setTab] = useState<'lista' | 'dispensa'>('lista');
  const [name, setName] = useState('');
  const [qty, setQty] = useState('');
  const [aisle, setAisle] = useState<AisleKey | 'auto'>('auto');
  const [msg, setMsg] = useState<{ text: string; error: boolean } | null>(null);
  const [proposing, setProposing] = useState(false);
  const proposals = openProposals(state, 'shopping');

  const sameName = (a: string, b: string) => normalizeName(a) === normalizeName(b);

  const add = (e: FormEvent) => {
    e.preventDefault();
    const n = name.trim();
    if (!n) return setMsg({ text: t('e_buy_empty'), error: true });
    if (tab === 'lista') {
      if (state.shopping.some((s) => !s.checked && sameName(s.name, n))) return setMsg({ text: t('e_in_list', { x: n }), error: true });
      const inPantry = state.pantry.some((p) => sameName(p.name, n));
      update((s) => ({ ...s, shopping: [...s.shopping, { id: newId(), name: n, qty: qty.trim(), aisle: aisle === 'auto' ? guessAisle(n) : aisle, checked: false, lang }] }));
      setMsg(inPantry ? { text: t('w_in_pantry', { x: n }), error: false } : null);
    } else {
      if (state.pantry.some((p) => sameName(p.name, n))) return setMsg({ text: t('e_in_pantry', { x: n }), error: true });
      update((s) => ({ ...s, pantry: [...s.pantry, { id: newId(), name: n, qty: qty.trim() }] }));
      setMsg(null);
    }
    setName('');
    setQty('');
  };

  const toggle = (id: string) => update((s) => ({ ...s, shopping: s.shopping.map((i) => (i.id === id ? { ...i, checked: !i.checked } : i)) }));
  const removeItem = (id: string) => update((s) => ({ ...s, shopping: s.shopping.filter((i) => i.id !== id) }));
  const checked = state.shopping.filter((i) => i.checked);

  /** Le cose comprate escono dalla lista ed entrano in dispensa. */
  const finishShopping = () =>
    update((s) => {
      const bought = s.shopping.filter((i) => i.checked);
      const pantry = [...s.pantry];
      for (const b of bought) {
        const ex = pantry.findIndex((p) => sameName(p.name, b.name));
        if (ex >= 0) pantry[ex] = { ...pantry[ex], qty: b.qty || pantry[ex].qty };
        else pantry.push({ id: newId(), name: b.name, qty: b.qty });
      }
      return { ...s, shopping: s.shopping.filter((i) => !i.checked), pantry };
    });

  const takeFromPantry = (id: string, toList: boolean) =>
    update((s) => {
      const p = s.pantry.find((x) => x.id === id);
      if (!p) return s;
      const already = s.shopping.some((i) => !i.checked && sameName(i.name, p.name));
      return {
        ...s,
        pantry: s.pantry.filter((x) => x.id !== id),
        shopping: toList && !already ? [...s.shopping, { id: newId(), name: p.name, qty: '', aisle: guessAisle(p.name), checked: false }] : s.shopping,
      };
    });

  const switchTab = (next: 'lista' | 'dispensa') => {
    setTab(next);
    setMsg(null);
  };

  return (
    <div className="page">
      {proposals.map((p) => (
        <ProposalCard key={p.id} proposal={p} />
      ))}
      <button className="btn ghost wide" onClick={() => setProposing(true)}>
        {t('prop_new')}
      </button>
      <ProposalEditor open={proposing} onClose={() => setProposing(false)} />
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'lista'} className={tab === 'lista' ? 'active' : ''} onClick={() => switchTab('lista')}>
          {t('tab_list', { n: state.shopping.filter((i) => !i.checked).length })}
        </button>
        <button role="tab" aria-selected={tab === 'dispensa'} className={tab === 'dispensa' ? 'active' : ''} onClick={() => switchTab('dispensa')}>
          {t('tab_pantry', { n: state.pantry.length })}
        </button>
      </div>

      <form className="card add-row" onSubmit={add} noValidate>
        <input aria-label={t('product')} value={name} onChange={(e) => setName(e.target.value)} placeholder={tab === 'lista' ? t('ph_buy') : t('ph_have')} maxLength={80} />
        <input aria-label={t('qty')} className="qty" value={qty} onChange={(e) => setQty(e.target.value)} placeholder={t('qty')} maxLength={30} />
        {tab === 'lista' && (
          <select aria-label={t('aisle')} value={aisle} onChange={(e) => setAisle(e.target.value as AisleKey | 'auto')}>
            <option value="auto">{t('aisle_auto')}</option>
            {AISLES.map((a) => (
              <option key={a} value={a}>
                {t(`aisle_${a}`)}
              </option>
            ))}
          </select>
        )}
        <button className="btn primary" type="submit">
          {t('add')}
        </button>
      </form>
      {msg && (
        <p className={msg.error ? 'error' : 'notice'} role={msg.error ? 'alert' : 'status'}>
          {msg.text}
        </p>
      )}

      {tab === 'lista' ? (
        <Section
          title={t('by_aisle')}
          action={
            checked.length > 0 && (
              <button className="btn primary" onClick={finishShopping}>
                {t('finish', { n: checked.length })}
              </button>
            )
          }
        >
          {state.shopping.length === 0 ? (
            <Empty icon="🛒" img={emptyShopping}>
              {t('empty_list')}
            </Empty>
          ) : (
            groupByAisle(state.shopping).map(([a, items]) => (
              <div key={a} className="aisle">
                <h3>{t(`aisle_${a}`)}</h3>
                <ul className="list">
                  {items.map((i) => (
                    <li key={i.id} className={`card item${i.checked ? ' done' : ''}`}>
                      <label className="check grow">
                        <input type="checkbox" checked={i.checked} onChange={() => toggle(i.id)} />
                        <span className={i.checked ? 'strike' : ''}>
                          <Translated text={i.name} from={i.lang} /> {i.qty && <span className="muted">· {i.qty}</span>}
                        </span>
                      </label>
                      <button className="icon-btn" onClick={() => removeItem(i.id)} aria-label={t('remove_x', { x: i.name })}>
                        ✕
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))
          )}
        </Section>
      ) : (
        <Section title={t('pantry_title')}>
          {state.pantry.length === 0 ? (
            <Empty icon="🥫">{t('empty_pantry')}</Empty>
          ) : (
            <ul className="list">
              {[...state.pantry]
                .sort((a, b) => a.name.localeCompare(b.name, locale))
                .map((p) => (
                  <li key={p.id} className="card item">
                    <span className="grow">
                      {p.name} {p.qty && <span className="muted">· {p.qty}</span>}
                    </span>
                    <button className="btn ghost small" onClick={() => takeFromPantry(p.id, true)}>
                      {t('finished_to_list')}
                    </button>
                    <button className="icon-btn" onClick={() => takeFromPantry(p.id, false)} aria-label={t('remove_x', { x: p.name })}>
                      ✕
                    </button>
                  </li>
                ))}
            </ul>
          )}
        </Section>
      )}
    </div>
  );
}
