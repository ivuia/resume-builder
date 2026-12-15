import { ThemeSwitch } from '@/components/ui/notchset/theme-switch';
import { setUiTheme, useUiTheme } from './theme';

/** Light / dark switch: the Notchset Theme Switch, driven by the app's own theme store. */
export function ThemeToggle() {
  const theme = useUiTheme();
  return (
    <ThemeSwitch
      className="theme-toggle"
      iconOnly
      theme={theme}
      onThemeChange={setUiTheme}
      label="Tema"
      labels={{ toDark: 'Usar tema escuro', toLight: 'Usar tema claro' }}
    />
  );
}
