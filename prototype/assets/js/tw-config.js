// Theme bootstrap (runs in <head> before paint) + Tailwind Play CDN config mapped to shadcn/ui CSS variables.
(function () {
  const t = localStorage.getItem('theme');
  if (t === 'dark' || (!t && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
    document.documentElement.classList.add('dark');
  }
})();

const c = (v) => `hsl(var(--${v}) / <alpha-value>)`;
tailwind.config = {
  darkMode: 'class',
  theme: {
    container: { center: true, padding: '1.5rem', screens: { '2xl': '1280px' } },
    extend: {
      fontFamily: {
        sans: ['Geist', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"Geist Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        border: c('border'),
        input: c('input'),
        ring: c('ring'),
        background: c('background'),
        foreground: c('foreground'),
        primary: { DEFAULT: c('primary'), foreground: c('primary-foreground') },
        secondary: { DEFAULT: c('secondary'), foreground: c('secondary-foreground') },
        destructive: { DEFAULT: c('destructive'), foreground: c('destructive-foreground') },
        muted: { DEFAULT: c('muted'), foreground: c('muted-foreground') },
        accent: { DEFAULT: c('accent'), foreground: c('accent-foreground') },
        popover: { DEFAULT: c('popover'), foreground: c('popover-foreground') },
        card: { DEFAULT: c('card'), foreground: c('card-foreground') },
        sidebar: { DEFAULT: c('sidebar'), foreground: c('sidebar-foreground'), accent: c('sidebar-accent'), border: c('sidebar-border') },
        success: c('success'),
        warning: c('warning'),
        info: c('info'),
      },
      // Same as shadcn's `* { @apply border-border }`: default border colour follows the theme
      borderColor: { DEFAULT: c('border') },
      ringColor: { DEFAULT: c('ring') },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
    },
  },
};
