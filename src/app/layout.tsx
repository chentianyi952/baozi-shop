import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: '老字号包子铺',
    template: '%s | 老字号包子铺',
  },
  description: '传承百年美味，精选食材，现包现蒸，温暖每一餐',
  keywords: [
    '包子铺',
    '老字号',
    '猪肉大葱包',
    '蟹黄小笼包',
    '豆沙包',
    '美食',
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className={`antialiased`}>
        {children}
      </body>
    </html>
  );
}
