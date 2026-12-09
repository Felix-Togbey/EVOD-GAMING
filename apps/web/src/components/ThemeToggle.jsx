import { useTheme } from '../context/ThemeContext.jsx';

export default function ThemeToggle() {
  const { isLight, toggle } = useTheme();
  return (
    <button id="themeToggle" type="button" onClick={toggle} aria-label={isLight ? 'Switch to dark mode' : 'Switch to light mode'}>
      {isLight ? '☾' : '☼'}
    </button>
  );
}
