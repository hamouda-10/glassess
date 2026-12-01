import { useEffect, useRef } from 'react';
import { Product } from '../data/products';

interface SpriteThumbProps {
  product: Product;
  sheetImages: (HTMLImageElement | null)[];
  className?: string;
}

export function SpriteThumb({ product, sheetImages, className = '' }: SpriteThumbProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = 112;
    const ch = 54;
    canvas.width = cw * dpr;
    canvas.height = ch * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cw, ch);

    const img = sheetImages[product.sheet];
    if (img && img.complete && img.naturalWidth > 0) {
      const pad = 6;
      const maxW = cw - pad * 2;
      const maxH = ch - pad * 2;
      const scale = Math.min(maxW / product.w, maxH / product.h);
      const dw = product.w * scale;
      const dh = product.h * scale;
      const dx = (cw - dw) / 2;
      const dy = (ch - dh) / 2;
      ctx.drawImage(img, product.x, product.y, product.w, product.h, dx, dy, dw, dh);
    } else {
      ctx.strokeStyle = '#334B61';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(38, 27, 15, 11, 0, 0, Math.PI * 2);
      ctx.ellipse(74, 27, 15, 11, 0, 0, Math.PI * 2);
      ctx.moveTo(53, 25);
      ctx.quadraticCurveTo(56, 22, 59, 25);
      ctx.stroke();
    }
  }, [product, sheetImages]);

  return (
    <canvas
      ref={canvasRef}
      aria-label={product.arabicName}
      className={`w-[112px] h-[54px] shrink-0 block ${className}`}
    />
  );
}
