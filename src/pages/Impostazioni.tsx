import { useRef, useState, type FormEvent } from 'react';
import { useStore } from '../store';
import { useI18n } from '../hooks';
import { LANGS, type Key, type Lang } from '../i18n';
import { newId } from '../logic/id';
import { HueWheel } from '../components/HueWheel';
import { Avatar, Chip, Section } from '../components/ui';
import { buildICS } from '../logic/ics';
import { today } from '../logic/dates';

const PRESETS = [0, 25, 45, 145, 175, 200, 225, 265, 290, 330];

function download(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function Impostazioni() {
  const { state, update, reset, importData } = useStore();
  const { t, lang } = useI18n();
  const { settings, members } = state;
  const [newName, setNewName] = useState('');
  const [newLang, setNewLang] = useState<Lang>(lang);
  const [msg, setMsg] = useState<{ key: Key; error: boolean } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const setSettings = (patch: Partial<typeof settings>) => update((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
  const err = (key: Key) => setMsg({ key, error: true });
  const ok = (key: Key) => setMsg({ key, error: false });

  const addMember = (e: FormEvent) => {
    e.preventDefault();
    const n = newName.trim();
    if (!n) return err('e_name_empty');
    if (members.some((m) => m.name.toLowerCase() === n.toLowerCase())) return err('e_name_dup');
    if (members.length >= 12) return err('e_max');
    update((s) => ({ ...s, members: [...s.members, { id: newId(), name: n, hue: Math.floor(Math.random() * 360), lang: newLang }] }));
    setNewName('');
    setMsg(null);
  };

  const removeMember = (id: string, name: string) => {
    if (id === settings.meId) return err('e_remove_self');
    if (!confirm(t('confirm_remove', { x: name }))) return;
    update((s) => ({
      ...s,
      members: s.members.filter((m) => m.id !== id),
      tasks: s.tasks.map((x) => (x.assignee === id && !x.completedAt ? { ...x, assignee: null } : x)),
    }));
  };

  const patchMember = (id: string, patch: { name?: string; lang?: Lang }) => {
    if (patch.name !== undefined && !patch.name.trim()) return;
    update((s) => ({ ...s, members: s.members.map((m) => (m.id === id ? { ...m, ...patch, name: (patch.name ?? m.name).trim() } : m)) }));
  };

  const askNotifications = async () => {
    if (!('Notification' in window)) return err('i_notif_unsupported');
    if (settings.notifications) return setSettings({ notifications: false });
    const p = await Notification.requestPermission();
    if (p === 'granted') {
      setSettings({ notifications: true });
      ok('i_notif_active');
    } else err('i_notif_denied');
  };

  const exportCalendar = () => {
    download(`tuhogar-${today()}.ics`, buildICS(state.tasks, state.recurring, members, t('cal_name', { x: settings.householdName })), 'text/calendar;charset=utf-8');
    ok('i_cal_done');
  };

  const exportBackup = () => download(`tuhogar-backup-${today()}.json`, JSON.stringify(state, null, 2), 'application/json');

  const onImport = async (f: File | undefined) => {
    if (!f) return;
    if (f.size > 5_000_000) return err('e_big_file');
    const e = importData(await f.text());
    if (e) err(e);
    else ok('i_restored');
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <div className="page">
      <Section title={t('theme')}>
        <div className="chips">
          <Chip active={settings.mode === 'dark'} onClick={() => setSettings({ mode: 'dark' })}>
            {t('dark')}
          </Chip>
          <Chip active={settings.mode === 'light'} onClick={() => setSettings({ mode: 'light' })}>
            {t('light')}
          </Chip>
        </div>
        <HueWheel hue={settings.hue} onChange={(h) => setSettings({ hue: h })} label={t('wheel_label')} hint={t('wheel_hint')} />
        <div className="swatches" role="group" aria-label={t('quick_colors')}>
          {PRESETS.map((h) => (
            <button key={h} className="swatch" style={{ background: `hsl(${h} 75% 55%)` }} aria-label={t('hue_n', { n: h })} onClick={() => setSettings({ hue: h })} />
          ))}
        </div>
      </Section>

      <Section title={t('house_people')}>
        <label className="form">
          {t('house_name')}
          <input value={settings.householdName} maxLength={40} onChange={(e) => setSettings({ householdName: e.target.value })} />
        </label>
        <p className="muted small">{t('people_hint')}</p>
        <ul className="list">
          {members.map((m) => (
            <li key={m.id} className="card member">
              <Avatar name={m.name} hue={m.hue} />
              <input
                key={`${m.id}-${m.name}`}
                className="grow inline-input"
                aria-label={t('name_of', { x: m.name })}
                defaultValue={m.name}
                maxLength={30}
                onBlur={(e) => patchMember(m.id, { name: e.target.value })}
              />
              <select className="lang-select" aria-label={t('lang_of', { x: m.name })} value={m.lang} onChange={(e) => patchMember(m.id, { lang: e.target.value as Lang })}>
                {LANGS.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.flag} {l.name}
                  </option>
                ))}
              </select>
              <label className="check small">
                <input type="radio" name="me" checked={settings.meId === m.id} onChange={() => setSettings({ meId: m.id })} />
                {t('i_am')}
              </label>
              <button className="icon-btn" onClick={() => removeMember(m.id, m.name)} aria-label={t('remove_x', { x: m.name })}>
                ✕
              </button>
            </li>
          ))}
        </ul>
        <form className="add-row card" onSubmit={addMember} noValidate>
          <input aria-label={t('new_person_ph')} value={newName} onChange={(e) => setNewName(e.target.value)} placeholder={t('new_person_ph')} maxLength={30} />
          <select aria-label={t('language')} value={newLang} onChange={(e) => setNewLang(e.target.value as Lang)}>
            {LANGS.map((l) => (
              <option key={l.id} value={l.id}>
                {l.flag} {l.name}
              </option>
            ))}
          </select>
          <button className="btn primary" type="submit">
            {t('add')}
          </button>
        </form>
      </Section>

      <Section title={t('cal_title')}>
        <p className="muted small">{t('cal_text')}</p>
        <div className="btn-row">
          <button className="btn primary" onClick={exportCalendar}>
            {t('export_cal')}
          </button>
          <button className="btn ghost" onClick={askNotifications}>
            {settings.notifications ? t('notif_off') : t('notif_on')}
          </button>
        </div>
      </Section>

      <Section title={t('data_title')}>
        <p className="muted small">{t('data_text')}</p>
        <div className="btn-row">
          <button className="btn ghost" onClick={exportBackup}>
            {t('export_backup')}
          </button>
          <button className="btn ghost" onClick={() => fileRef.current?.click()}>
            {t('import_backup')}
          </button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => onImport(e.target.files?.[0])} />
          <button className="btn danger" onClick={() => confirm(t('confirm_reset')) && reset()}>
            {t('reset_btn')}
          </button>
        </div>
      </Section>
      {msg && (
        <p className={msg.error ? 'error' : 'notice'} role={msg.error ? 'alert' : 'status'}>
          {t(msg.key)}
        </p>
      )}
    </div>
  );
}
