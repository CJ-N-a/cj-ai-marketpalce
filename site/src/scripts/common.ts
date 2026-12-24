// Runs on every page: copy buttons and the theme switch.
export {};

const toast = document.getElementById('toast')!;
const themeButton = document.getElementById('theme')!;
let toastTimer: number | undefined;

function showToast(text: string): void {
  toast.textContent = text;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => { toast.textContent = ''; }, 2500);
}

document.addEventListener('click', async (event) => {
  const button = (event.target as Element).closest<HTMLElement>('[data-copy]');
  if (!button) return;
  try {
    await navigator.clipboard.writeText(button.dataset.copy!);
    showToast('Copied');
  } catch {
    showToast('Could not copy. Select the command and copy it manually.');
  }
});

// The saved theme is applied in <head>, before the page is drawn.
const root = document.documentElement;
const labelTheme = () => { themeButton.textContent = root.dataset.theme === 'dark' ? 'Light theme' : 'Dark theme'; };
themeButton.addEventListener('click', () => {
  const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  root.dataset.theme = theme;
  labelTheme();
  try {
    localStorage.setItem('theme', theme);
  } catch {
    // Storage may be blocked; the theme still applies to this page.
  }
});
labelTheme();
