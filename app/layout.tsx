import type { Metadata } from 'next';

// Fonts are bundled with the app, so nothing is fetched from Google at build time.
import '@fontsource/source-code-pro/400.css';
import '@fontsource/figtree/400.css';
import '@fontsource/figtree/500.css';
import '@fontsource/figtree/600.css';
import '@fontsource/figtree/700.css';
import '@fontsource/figtree/800.css';

import './globals.css';

export const metadata: Metadata = {
  description: 'Generate and review JavaScript teasers.',
  title: 'Algrith Content Studio'
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        {children}
      </body>
    </html>
  );
}