import { FileText, ImageMinus, QrCode, TextCursor } from 'lucide-react';

export const tools = [
  {
    slug: 'typewink',
    name: 'TypeWink',
    shortDescription: ['Input Source Indicator', '在光标旁显示当前输入法'],
    description: [
      'See your input source beside the cursor when you switch apps or pause typing.',
      '切换 App 或暂停输入时，在光标旁显示当前输入法。',
    ],
    category: ['Input Source Indicator', '输入法提示'],
    Icon: TextCursor,
  },
  {
    slug: 'nanobanana-peel',
    name: 'Nanobanana Peel',
    shortDescription: ['Remove backgrounds from AI images', '移除 AI 生成图片的背景'],
    description: ['Remove a colored background from an image and export a transparent PNG.', '移除图片的纯色背景并导出透明 PNG。'],
    category: ['Image editing', '图像处理'],
    Icon: ImageMinus,
  },
  {
    slug: 'texpurify',
    name: 'TexPurify',
    shortDescription: ['Remove LaTeX formatting commands', '移除 LaTeX 格式命令'],
    description: ['Strip selected LaTeX formatting commands and copy the cleaned text.', '移除选定的 LaTeX 格式命令，并复制清理后的文本。'],
    category: ['Writing assistance', '写作帮助'],
    Icon: FileText,
  },
  {
    slug: 'qrstamp',
    name: 'QRStamp',
    shortDescription: ['Make a QR code your own', '定制你的专属二维码'],
    description: ['Customize a QR code with a logo and colors, then export it as PNG or SVG.', '为二维码设置标志和配色，再导出 PNG 或 SVG。'],
    category: ['Link to QR code', '链接转二维码'],
    Icon: QrCode,
  },
];

export function toolUrl(slug) {
  return `/works/${slug}/`;
}
