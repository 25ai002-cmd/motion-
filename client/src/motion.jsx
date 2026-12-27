import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

gsap.registerPlugin(ScrollTrigger);
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function useLenis() {
  useEffect(() => {
    if (reduced) return;
    const lenis = new Lenis({ lerp: 0.12 }); // touch scrolling stays native
    lenis.on('scroll', ScrollTrigger.update);
    const tick = (t) => lenis.raf(t * 1000);
    gsap.ticker.add(tick);
    const ro = new ResizeObserver(() => { lenis.resize(); ScrollTrigger.refresh(); });
    ro.observe(document.body);
    return () => { ro.disconnect(); gsap.ticker.remove(tick); lenis.destroy(); };
  }, []);
}

// Reveals panels and rows as they scroll into view, including ones that load later.
export function useReveal(key) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    if (reduced) return;
    const seen = new Set();
    let triggers = [];
    const scan = () => {
      const els = [...ref.current.querySelectorAll('.panel, li, h1')].filter((e) => !seen.has(e));
      if (!els.length) return;
      els.forEach((e) => seen.add(e));
      gsap.set(els, { autoAlpha: 0, y: 28 });
      triggers.push(...ScrollTrigger.batch(els, {
        start: 'top bottom', once: true,
        onEnter: (b) => gsap.to(b, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.07, overwrite: true, clearProps: 'transform' }),
      }));
    };
    const mo = new MutationObserver(scan);
    mo.observe(ref.current, { childList: true, subtree: true });
    scan();
    return () => {
      mo.disconnect();
      triggers.forEach((t) => t.kill());
      gsap.killTweensOf([...seen]);
      gsap.set([...seen], { clearProps: 'all' });
    };
  }, [key]);
  return ref;
}

export function CountUp({ value, format }) {
  const [shown, setShown] = useState(reduced ? value : 0);
  const state = useRef({ v: reduced ? value : 0 });
  useEffect(() => {
    const tween = gsap.to(state.current, { v: value, duration: reduced ? 0 : 1.2, ease: 'power3.out', onUpdate: () => setShown(Math.round(state.current.v)) });
    return () => tween.kill();
  }, [value]);
  return <>{format(shown)}</>;
}

// Mounts a chart only once visible, so its drawing animation is actually seen.
export function InView({ height, children }) {
  const ref = useRef(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setOn(true), { threshold: 0.2 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} style={{ height }}>{on && children}</div>;
}

export function Ring({ value }) {
  const arc = useRef(null);
  useEffect(() => {
    const t = gsap.to(arc.current, { strokeDashoffset: 100 - value, duration: reduced ? 0 : 1.2, ease: 'power3.inOut' });
    return () => t.kill();
  }, [value]);
  return (
    <svg viewBox="0 0 36 36" className={`h-11 w-11 -rotate-90 ${value >= 100 ? 'goal-done' : ''}`} aria-hidden="true">
      <circle cx="18" cy="18" r="15.9" fill="none" strokeWidth="3" stroke="#2c2c31" />
      <circle ref={arc} cx="18" cy="18" r="15.9" fill="none" strokeWidth="3" strokeLinecap="round" pathLength="100" strokeDasharray="100" strokeDashoffset="100" stroke={value >= 100 ? '#6ee7b7' : '#d9c8a0'} />
    </svg>
  );
}

export function useMagnetic() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || reduced || !matchMedia('(pointer: fine)').matches) return;
    const x = gsap.quickTo(el, 'x', { duration: 0.4 }), y = gsap.quickTo(el, 'y', { duration: 0.4 });
    const move = (e) => { const r = el.getBoundingClientRect(); x((e.clientX - r.left - r.width / 2) * 0.12); y((e.clientY - r.top - r.height / 2) * 0.25); };
    const leave = () => { x(0); y(0); };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); };
  }, []);
  return ref;
}

export function Preloader() {
  const ref = useRef(null);
  const [done, setDone] = useState(reduced);
  useLayoutEffect(() => {
    if (done) return;
    const ctx = gsap.context(() => {
      gsap.timeline({ onComplete: () => setDone(true) })
        .fromTo('path', { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.7, stagger: 0.2, ease: 'power2.inOut' })
        .from('.pl-word', { yPercent: 110, duration: 0.6, ease: 'power3.out' }, 0.3)
        .fromTo('.pl-bar', { scaleX: 0 }, { scaleX: 1, duration: 0.9, ease: 'power2.inOut' }, 0.3)
        .to(ref.current, { yPercent: -100, duration: 0.7, ease: 'expo.inOut' }, '+=0.1');
    }, ref);
    return () => ctx.revert();
  }, []);
  if (done) return null;
  return (
    <div ref={ref} aria-hidden="true" className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-slate-50">
      <svg viewBox="0 0 24 24" className="h-14 w-14 fill-none stroke-slate-900" strokeWidth="1.5">
        {['M4 17l5-5 4 4 7-9', 'M16 7h4v4'].map((d) => <path key={d} d={d} pathLength="1" strokeDasharray="1" />)}
      </svg>
      <div className="overflow-hidden"><p className="pl-word text-2xl font-semibold">LifeSync</p></div>
      <div className="h-px w-40 bg-slate-200"><div className="pl-bar h-full origin-left bg-slate-900" /></div>
    </div>
  );
}

export function useHero() {
  const ref = useRef(null);
  useLayoutEffect(() => {
    if (reduced) return;
    let off = () => {};
    const ctx = gsap.context(() => {
      gsap.timeline({ delay: 1.7, defaults: { ease: 'power4.out', duration: 1.1 } })
        .from('.line > span', { yPercent: 110, stagger: 0.12 })
        .from('.hero-fade', { autoAlpha: 0, y: 24, stagger: 0.1 }, 0.4)
        .from('.preview', { autoAlpha: 0, scale: 0.92, y: 40 }, 0.5);
      gsap.to('.preview-float', { y: -12, duration: 3, yoyo: true, repeat: -1, ease: 'sine.inOut' });
      gsap.from('.pbar', { scaleY: 0, transformOrigin: 'bottom', stagger: 0.06, delay: 2.4, duration: 0.9, ease: 'power3.out' });
      if (matchMedia('(pointer: fine)').matches) {
        const x = gsap.quickTo('.preview', 'x', { duration: 0.8 }), ry = gsap.quickTo('.preview', 'rotationY', { duration: 0.8 });
        const move = (e) => { const n = e.clientX / innerWidth - 0.5; x(n * 24); ry(n * 10); };
        addEventListener('pointermove', move);
        off = () => removeEventListener('pointermove', move);
      }
    }, ref);
    return () => { off(); ctx.revert(); };
  }, []);
  return ref;
}
