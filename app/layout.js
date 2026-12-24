export const metadata = {
  title: 'BTAGOL — Футболни прогнози и анализи | Football Predictions',
  description: 'Ежедневни статистически футболни прогнози, точен резултат, ПП/КИ и Гол/Гол от BTAGOL.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="bg">
      <body style={{ margin: 0, backgroundColor: '#e5e7eb', fontFamily: 'system-ui, -apple-system, sans-serif', color: '#1f2937' }}>
        {children}
      </body>
    </html>
  );
}
