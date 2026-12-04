import { Select } from '../design-system';
import { Monitor, Moon, Sun } from 'lucide-react';
import { useLayoutEffect, useState } from 'react';
import {
  applyAppearance,
  parseAppearance,
  readAppearance,
  storeAppearance,
  type Appearance,
} from './theme';

const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');

export function useAppearance(accountPreference?: Appearance): AppearanceSettings {
  const [localPreference, setPreference] = useState(readAppearance);
  const preference = accountPreference ?? localPreference;

  useLayoutEffect(() => {
    const sync = () => applyAppearance(preference, systemTheme.matches);
    sync();
    systemTheme.addEventListener('change', sync);
    return () => systemTheme.removeEventListener('change', sync);
  }, [preference]);

  return {
    preference,
    selectAppearance(value: string) {
      const next = parseAppearance(value);
      storeAppearance(next);
      setPreference(next);
    },
  };
}

export type AppearanceSettings = {
  preference: Appearance;
  selectAppearance: (value: string) => void;
};

export function AppearanceControl({ preference, selectAppearance }: AppearanceSettings) {
  const Icon = preference === 'light' ? Sun : preference === 'dark' ? Moon : Monitor;

  return (
    <label className="ds-input-group appearance-control">
      <Icon aria-hidden="true" size={16} />
      <span className="sr-only">Aparência</span>
      <Select value={preference} onChange={(event) => selectAppearance(event.target.value)}>
        <option value="light">Claro</option>
        <option value="dark">Escuro</option>
        <option value="system">Sistema</option>
      </Select>
    </label>
  );
}
