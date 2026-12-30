import { useCallback, useRef } from 'react';
import { useGaze } from './useGaze';

/** A small drawn Gaurav who travels along the line. His eyes follow the visitor. */
export default function MiniMe() {
  const svg = useRef<SVGSVGElement>(null);
  const eyes = useRef<SVGGElement>(null);
  const head = useRef<SVGGElement>(null);
  const look = useCallback((x: number, y: number) => {
    eyes.current?.setAttribute('transform', `translate(${x * 3.6} ${y * 3})`);
    head.current?.setAttribute('transform', `translate(${x * 2} ${y * 1.5}) rotate(${x * 5} 50 80)`);
  }, []);
  useGaze(svg, look);

  return (
    <svg ref={svg} viewBox="0 0 100 100" className="jr-mini-svg" aria-hidden="true">
      <defs><clipPath id="jr-mini-clip"><circle cx="50" cy="50" r="46" /></clipPath></defs>
      <circle cx="50" cy="50" r="46" fill="#d9d0fb" />
      <g clipPath="url(#jr-mini-clip)">
        <path d="M8 104c0-18 16-24 42-24s42 6 42 24z" fill="#cf9a5c" />
        <path d="M38 80l12 22 12-22z" fill="#17153a" />
        <path d="M42 68h16v13l-8 8-8-8z" fill="#8f5637" />
        <g ref={head}>
          <circle cx="26" cy="51" r="5" fill="#9c603f" />
          <circle cx="74" cy="51" r="5" fill="#9c603f" />
          <path d="M27 40c0-16 46-16 46 0v14c0 15-11 24-23 24S27 69 27 54z" fill="#b0714c" />
          <path d="M27 50c2 6 5 9 9 9 4-3 24-3 28 0 4 0 7-3 9-9v6c0 15-11 24-23 24S27 71 27 56z" fill="#1d1a2e" />
          <path d="M41 64c5 2.500 13 2.500 18 0-1 6-5 8-9 8s-8-2-9-8z" fill="#fff" />
          <path d="M25 44c-4-16 6-29 24-29 17-1 29 9 26 29-2-6-3-10-6-13-10 3-27 2-36-3-4 4-6 9-8 16z" fill="#1d1a2e" />
          <path d="M33 38c4-3 8-3 12-1M55 37c4-2 8-2 12 1" stroke="#1d1a2e" strokeWidth="3" strokeLinecap="round" fill="none" />
          <g className="jr-blink">
            <ellipse cx="39.500" cy="47" rx="6.500" ry="5.800" fill="#fff" />
            <ellipse cx="60.500" cy="47" rx="6.500" ry="5.800" fill="#fff" />
            <g ref={eyes}>
              <circle cx="39.500" cy="47" r="2.900" fill="#17153a" />
              <circle cx="60.500" cy="47" r="2.900" fill="#17153a" />
            </g>
          </g>
        </g>
      </g>
      <circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" strokeWidth="6" />
    </svg>
  );
}
