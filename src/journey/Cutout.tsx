import { useCallback, useRef } from 'react';
import { useGaze } from './useGaze';

const photo = new URL('../assets/journey/gaurav-cutout.webp', import.meta.url).href;

/** The photo cutout. It leans and turns towards the visitor. */
export default function Cutout() {
  const img = useRef<HTMLImageElement>(null);
  const look = useCallback((x: number, y: number) => {
    if (!img.current) return;
    img.current.style.transform =
      `perspective(900px) translate(${x * 14}px, ${y * 6}px) rotateY(${x * 16}deg) rotateX(${-y * 6}deg) rotate(${x * 4}deg)`;
  }, []);
  useGaze(img, look);

  return (
    <span className="jr-cutout">
      <span className="jr-disc" />
      <img ref={img} src={photo} width={900} height={1000} alt="Gaurav Habad, smiling, in a tan blazer" />
    </span>
  );
}
