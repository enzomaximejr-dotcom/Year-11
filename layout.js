import './globals.css';
export const metadata = { title: 'LOOP | Stay in the loop', description: 'LOOP is a social platform to share, discover and connect.' };
export default function RootLayout({ children }) {
  return (<html lang="en"><body>{children}</body></html>);
}
