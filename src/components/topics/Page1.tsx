import React, { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { useAppContext } from '../../context/AppContext';
import { MascotMood } from '../mascot/mascotTypes';
import {
  LessonStage,
  LessonTopBar,
  QuestionHeader,
  BottomActionDock,
  OpenIntroCanvas,
} from '../lesson/LessonUI';
import { MAP_ART, playMapSound } from './MapSceneShared';

const CRANE_DIALOGUE = [
  {
    id: 1,
    role: 'girl' as const,
    bg: 'bg-teal-50/90 border-teal-200/80',
    text: 'I visited the Bharatpur Bird Sanctuary in Rajasthan and saw an amazing bird called the Siberian Crane!',
  },
  {
    id: 2,
    role: 'boy' as const,
    bg: 'bg-amber-50/90 border-amber-200/80',
    text: 'Wow! Do you know that these birds fly all the way from Siberia, a very cold place, to India?',
  },
  {
    id: 3,
    role: 'girl' as const,
    bg: 'bg-sky-50/90 border-sky-200/80',
    text: 'I wonder how they find their path.',
  },
  {
    id: 4,
    role: 'boy2' as const,
    bg: 'bg-rose-50/90 border-rose-200/80',
    text: 'Human beings also keep track of directions. One of the ways we figure out directions is by facing the rising Sun. Let’s try!',
  },
];

interface Vec2 {
  x: number;
  y: number;
}

function quadPoint(p0: Vec2, p1: Vec2, p2: Vec2, u: number): Vec2 {
  const c = Math.max(0, Math.min(1, u));
  const inv = 1 - c;
  return {
    x: inv * inv * p0.x + 2 * inv * c * p1.x + c * c * p2.x,
    y: inv * inv * p0.y + 2 * inv * c * p1.y + c * c * p2.y,
  };
}

/**
 * Continuous 4-part storybook flight path over a 520x380 clean canvas:
 * Center nest is (260, 190).
 * 0.00..0.20: Set out & fly high from nest -> East (430, 190)
 * 0.20..0.48: Fly East (430, 190) -> West (90, 190)
 * 0.48..0.58: Bank from West (90, 190) -> North (260, 62)
 * 0.58..0.82: Fly North (260, 62) -> South (260, 326)
 * 0.82..1.00: Return home South (260, 326) -> Center Nest (260, 190)
 */
function getPoemFlightPoint(progress: number): Vec2 {
  const t = Math.max(0, Math.min(1, progress));
  if (t <= 0.20) {
    return quadPoint({ x: 260, y: 190 }, { x: 325, y: 82 }, { x: 430, y: 190 }, t / 0.20);
  }
  if (t <= 0.48) {
    return quadPoint({ x: 430, y: 190 }, { x: 260, y: 158 }, { x: 90, y: 190 }, (t - 0.20) / 0.28);
  }
  if (t <= 0.58) {
    return quadPoint({ x: 90, y: 190 }, { x: 112, y: 68 }, { x: 260, y: 62 }, (t - 0.48) / 0.10);
  }
  if (t <= 0.82) {
    return quadPoint({ x: 260, y: 62 }, { x: 282, y: 195 }, { x: 260, y: 326 }, (t - 0.58) / 0.24);
  }
  return quadPoint({ x: 260, y: 326 }, { x: 155, y: 265 }, { x: 260, y: 190 }, (t - 0.82) / 0.18);
}

export const Page1: React.FC = () => {
  const { markCompleted, nextTopic } = useAppContext();

  const [slide, setSlide] = useState(1); // 1: Intro, 2: Finding Directions, 3: Four Little Chicks
  const [visitedSlide2, setVisitedSlide2] = useState(false);
  const [visitedSlide3, setVisitedSlide3] = useState(false);
  const [heroDance, setHeroDance] = useState(false);

  // Slide 3: Simple continuous poem flight (0 -> 1)
  const [flightProgress, setFlightProgress] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const [feedback, setFeedback] = useState<{
    mood: MascotMood;
    tone: 'neutral' | 'success' | 'error';
    text: string;
  }>({
    mood: 'wave',
    tone: 'neutral',
    text: 'Tap Start Activity to read the short story and poem!',
  });

  useEffect(() => {
    if (slide !== 3 || !isPlaying) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setFlightProgress(1);
      setIsPlaying(false);
      return;
    }

    let rafId = 0;
    const totalMs = 7200;
    const startVal = flightProgress >= 0.99 ? 0 : flightProgress;
    const remainingMs = Math.max(250, totalMs * (1 - startVal));
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const frac = Math.min(1, elapsed / remainingMs);
      const next = startVal + (1 - startVal) * frac;
      setFlightProgress(next);
      if (frac < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        setFlightProgress(1);
        setIsPlaying(false);
        playMapSound('match');
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [slide, isPlaying]);

  const completedSlides: number[] = [];
  if (slide > 1) completedSlides.push(1);
  if (visitedSlide2 && slide !== 2) completedSlides.push(2);
  if (visitedSlide3 && slide !== 3) completedSlides.push(3);

  useEffect(() => {
    if (visitedSlide2 && visitedSlide3) {
      markCompleted('page-1');
    }
  }, [visitedSlide2, visitedSlide3, markCompleted]);

  const goToSlide = (target: number) => {
    setSlide(target);
    playMapSound('click');
    if (target === 1) {
      setIsPlaying(false);
      setFeedback({
        mood: 'wave',
        tone: 'neutral',
        text: 'Tap Start Activity to read the short story and poem!',
      });
    } else if (target === 2) {
      setVisitedSlide2(true);
      setIsPlaying(false);
      setFeedback({
        mood: 'happy',
        tone: 'neutral',
        text: 'Read the short conversation and click Next Slide!',
      });
    } else {
      setVisitedSlide2(true);
      setVisitedSlide3(true);
      setFlightProgress(0);
      setIsPlaying(true);
      setFeedback({
        mood: 'happy',
        tone: 'neutral',
        text: 'Read the poem as the four little chicks fly in all four directions and return home!',
      });
    }
  };

  const handleReset = () => {
    if (slide === 1) {
      setVisitedSlide2(false);
      setVisitedSlide3(false);
      setFlightProgress(0);
      setIsPlaying(false);
      setFeedback({
        mood: 'wave',
        tone: 'neutral',
        text: 'Page reset! Ready to explore Chapter 14: Maps And Locations.',
      });
    } else if (slide === 2) {
      setFeedback({
        mood: 'happy',
        tone: 'neutral',
        text: 'Read the short conversation and click Next Slide!',
      });
    } else {
      setFlightProgress(0);
      setIsPlaying(true);
      playMapSound('hop');
      setFeedback({
        mood: 'happy',
        tone: 'neutral',
        text: 'Replaying the four little chicks’ flight!',
      });
    }
  };

  const dockAction =
    slide === 1
      ? { label: 'Start Activity', onClick: () => goToSlide(2) }
      : slide === 2
      ? { label: 'Next Slide', onClick: () => goToSlide(3) }
      : { label: 'Next Page', onClick: nextTopic };

  const activeLine =
    flightProgress < 0.20
      ? 0
      : flightProgress < 0.48
      ? 1
      : flightProgress < 0.82
      ? 2
      : 3;

  return (
    <LessonStage>
      <LessonTopBar
        sectionLabel="Chapter 14"
        partLabel="Intro"
        subtitle="Maps And Locations"
        totalSlides={3}
        currentSlide={slide}
        completedSlides={completedSlides}
        onSelectSlide={goToSlide}
        onReset={handleReset}
      />

      {slide === 1 && (
        <OpenIntroCanvas
          mood={heroDance ? 'dance' : 'wave'}
          onMascotClick={() => {
            setHeroDance(true);
            playMapSound('hop');
            window.setTimeout(() => setHeroDance(false), 1200);
          }}
          kicker="NCERT Class 5 · Book p. 171"
          headline={
            <>
              Let&apos;s explore <span className="text-blue-600">Maps And Locations</span>
            </>
          }
          body="Discover how Siberian Cranes find their path from frozen Siberia to Bharatpur Bird Sanctuary in Rajasthan, read street maps, ride the Delhi Metro, and locate animals on a zoo grid."
          visual={
            <div className="flex items-center gap-4 pt-1">
              <div className="w-48 h-28 rounded-2xl overflow-hidden border border-slate-200 bg-sky-100 shrink-0">
                <img
                  src={MAP_ART.bharatpurCranes}
                  alt="Siberian cranes flying over Bharatpur Bird Sanctuary"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="w-48 h-28 rounded-2xl overflow-hidden border border-slate-200 bg-amber-100 shrink-0">
                <img
                  src={MAP_ART.delhiZooBus}
                  alt="School bus heading to the zoo"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          }
        />
      )}

      {slide === 2 && (
        <div className="flex-1 min-h-0 flex flex-col gap-3 overflow-hidden">
          <QuestionHeader>Finding Directions</QuestionHeader>

          <div className="flex-1 min-h-0 grid grid-cols-12 gap-8 items-center overflow-hidden">
            <div className="col-span-5 flex flex-col justify-center gap-3">
              <div className="w-full aspect-[4/3] rounded-2xl overflow-hidden border border-slate-200 bg-sky-50 shadow-xs">
                <img
                  src={MAP_ART.bharatpurCranes}
                  alt="Siberian Cranes at Bharatpur Bird Sanctuary in Rajasthan"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <p className="text-sm font-medium text-slate-600 text-center">
                Siberian Crane · Travels from cold Siberia to Bharatpur, Rajasthan
              </p>
            </div>

            <div className="col-span-7 flex flex-col justify-center gap-3.5 max-w-2xl">
              {CRANE_DIALOGUE.map((item, idx) => {
                const isRightSpeaker = idx === 1 || idx === 3;
                const avatarColors =
                  item.role === 'girl'
                    ? { shirt: '#65A30D', hair: '#451A03', skin: '#FDBA74' }
                    : item.role === 'boy'
                    ? { shirt: '#EA580C', hair: '#7C2D12', skin: '#FDBA74' }
                    : { shirt: '#D97706', hair: '#451A03', skin: '#F59E0B' };

                return (
                  <div
                    key={item.id}
                    className={`flex items-center gap-3.5 ${
                      isRightSpeaker ? 'flex-row-reverse pl-6' : 'pr-6'
                    }`}
                  >
                    <div className="w-12 h-12 rounded-full bg-white border border-slate-200 shrink-0 flex items-center justify-center overflow-hidden">
                      <svg width="42" height="42" viewBox="0 0 42 42" aria-hidden="true">
                        <path d="M 8 42 C 9 30 33 30 34 42 Z" fill={avatarColors.shirt} />
                        <circle cx="21" cy="18" r="9.5" fill={avatarColors.skin} />
                        <path
                          d={
                            item.role === 'girl'
                              ? 'M 11 19 C 10 8 32 8 31 19 C 28 13 14 13 11 19 Z'
                              : 'M 11.5 16 C 12 7 30 7 30.5 16 C 26 12 16 12 11.5 16 Z'
                          }
                          fill={avatarColors.hair}
                        />
                        <circle cx="17.8" cy="18.2" r="1.3" fill="#0F172A" />
                        <circle cx="24.2" cy="18.2" r="1.3" fill="#0F172A" />
                        <path
                          d="M 18 22.5 Q 21 25 24 22.5"
                          fill="none"
                          stroke="#7C2D12"
                          strokeWidth="1.3"
                          strokeLinecap="round"
                        />
                      </svg>
                    </div>

                    <div
                      className={`flex-1 rounded-2xl border px-4 py-3 text-[15px] leading-relaxed font-medium text-slate-900 ${item.bg}`}
                    >
                      {item.text}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {slide === 3 && (
        <div className="flex-1 min-h-0 flex flex-col gap-2 overflow-hidden">
          <QuestionHeader>Four Little Chicks</QuestionHeader>

          <div className="flex-1 min-h-0 grid grid-cols-12 gap-8 items-center overflow-hidden">
            {/* Left: Clean Full Textbook Poem Card (Inspired directly by NCERT Book) */}
            <div className="col-span-6 flex items-center justify-center h-full min-h-0">
              <div className="w-full max-w-lg rounded-2xl bg-[#E0E7FF]/75 border border-indigo-200 px-7 py-5 flex flex-col items-center justify-between gap-3">
                {/* 4 Little Chicks flying across top of poem card */}
                <svg width="210" height="36" viewBox="0 0 210 36" aria-hidden="true">
                  {[28, 76, 126, 176].map((cx, i) => (
                    <g key={i} transform={`translate(${cx}, 20)`}>
                      <ellipse cx="0" cy="2" rx="10" ry="7.5" fill="#FEF08A" stroke="#CA8A04" strokeWidth="1" />
                      <path d="M -5 -1 Q 1 -13 6 -1" fill="#FEF9C3" stroke="#CA8A04" strokeWidth="1" />
                      <circle cx="8" cy="-3" r="5" fill="#FDE047" stroke="#CA8A04" strokeWidth="1" />
                      <circle cx="9.5" cy="-4" r="1.1" fill="#0F172A" />
                      <polygon points="12.5,-4 17,-2.5 12.5,-1" fill="#F97316" />
                    </g>
                  ))}
                </svg>

                <h3 className="text-xl font-bold text-slate-900 text-center">
                  Four Little Chicks
                </h3>

                <div className="space-y-3 text-center text-[16px] leading-relaxed">
                  <div className="space-y-0.5">
                    <p
                      className={`m-0 transition-colors ${
                        activeLine === 0 ? 'text-slate-950 font-semibold' : 'text-slate-700'
                      }`}
                    >
                      Four Little Chicks of a bird set out to fly,
                      <br />
                      Spreading their wings they all flew high.
                    </p>
                    <p
                      className={`m-0 transition-colors ${
                        activeLine === 1 ? 'text-amber-900 font-semibold' : 'text-slate-700'
                      }`}
                    >
                      They flew away from East to West,
                    </p>
                    <p
                      className={`m-0 transition-colors ${
                        activeLine === 2 ? 'text-blue-900 font-semibold' : 'text-slate-700'
                      }`}
                    >
                      flew North to South, without any rest.
                    </p>
                  </div>

                  <div
                    className={`space-y-0.5 transition-colors ${
                      activeLine === 3 ? 'text-emerald-950 font-semibold' : 'text-slate-700'
                    }`}
                  >
                    <p className="m-0">
                      As they flew and explored the land,
                      <br />
                      finally, they returned home, hand in hand.
                      <br />
                      With their mother, they had so much to share,
                      <br />
                      “Our home is the best, beyond compare!”
                    </p>
                  </div>
                </div>

                {/* Bottom Branch with Woven Nest & Mother Bird */}
                <div className="w-full flex justify-end pt-1">
                  <svg width="210" height="44" viewBox="0 0 210 44" aria-hidden="true">
                    <path d="M 8 36 Q 90 32 195 34" fill="none" stroke="#78350F" strokeWidth="3" strokeLinecap="round" />
                    <ellipse cx="26" cy="29" rx="6" ry="2.5" fill="#4ADE80" transform="rotate(-25 26 29)" />
                    <ellipse cx="44" cy="39" rx="6" ry="2.5" fill="#22C55E" transform="rotate(20 44 39)" />
                    {/* 4 little chicks perched along branch */}
                    {[62, 82, 102, 122].map((bx, i) => (
                      <g key={i} transform={`translate(${bx}, 24)`}>
                        <ellipse cx="0" cy="4" rx="5.5" ry="7" fill="#FEF08A" stroke="#CA8A04" strokeWidth="1" />
                        <circle cx="1" cy="-3.5" r="4" fill="#FDE047" stroke="#CA8A04" strokeWidth="1" />
                        <circle cx="2.5" cy="-4.5" r="0.9" fill="#0F172A" />
                        <polygon points="4.5,-4 8,-3 4.5,-2" fill="#F97316" />
                      </g>
                    ))}
                    {/* Mother bird in nest */}
                    <g transform="translate(160, 22)">
                      <ellipse cx="0" cy="-2" rx="10" ry="12" fill="#FDE047" stroke="#A16207" strokeWidth="1.2" />
                      <circle cx="-3" cy="-13" r="6" fill="#FEF08A" stroke="#A16207" strokeWidth="1.1" />
                      <circle cx="-5" cy="-14" r="1.2" fill="#0F172A" />
                      <polygon points="-8.5,-13.5 -13,-12 -8.5,-10.5" fill="#F97316" />
                    </g>
                    <ellipse cx="160" cy="33" rx="28" ry="8" fill="#92400E" stroke="#78350F" strokeWidth="1.2" />
                  </svg>
                </div>
              </div>
            </div>

            {/* Right: Simple Uncluttered Direction Visual */}
            <div className="col-span-6 flex flex-col items-center justify-center gap-3">
              <div className="w-full max-w-lg aspect-[520/380] rounded-2xl border border-sky-200/80 bg-gradient-to-b from-sky-50 to-emerald-50/70 overflow-hidden shadow-xs">
                <svg
                  viewBox="0 0 520 380"
                  className="w-full h-full block select-none"
                  aria-label="Simple illustration showing the four little chicks flying East to West, North to South, and returning to their nest"
                >
                  {/* Simple faint + compass cross */}
                  <g stroke="#94A3B8" strokeOpacity="0.4" strokeWidth="1.5" strokeDasharray="5 5">
                    <line x1="260" y1="44" x2="260" y2="338" />
                    <line x1="68" y1="190" x2="452" y2="190" />
                  </g>

                  {/* Simple plain cardinal words */}
                  <text
                    x="260"
                    y="28"
                    textAnchor="middle"
                    fontSize="14"
                    fontWeight="700"
                    fill={activeLine === 2 ? '#1D4ED8' : '#475569'}
                  >
                    North
                  </text>
                  <text
                    x="260"
                    y="364"
                    textAnchor="middle"
                    fontSize="14"
                    fontWeight="700"
                    fill={activeLine === 2 ? '#1D4ED8' : '#475569'}
                  >
                    South
                  </text>
                  <text
                    x="36"
                    y="195"
                    textAnchor="middle"
                    fontSize="14"
                    fontWeight="700"
                    fill={activeLine === 1 ? '#B45309' : '#475569'}
                  >
                    West
                  </text>
                  <text
                    x="484"
                    y="195"
                    textAnchor="middle"
                    fontSize="14"
                    fontWeight="700"
                    fill={activeLine === 1 ? '#B45309' : '#475569'}
                  >
                    East
                  </text>

                  {/* Clean progressive path trails */}
                  {flightProgress > 0.20 && (
                    <path
                      d="M 430 190 Q 260 158 90 190"
                      fill="none"
                      stroke="#D97706"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      pathLength={100}
                      strokeDasharray={100}
                      strokeDashoffset={100 - Math.min(1, (flightProgress - 0.20) / 0.28) * 100}
                    />
                  )}
                  {flightProgress > 0.58 && (
                    <path
                      d="M 260 62 Q 282 195 260 326"
                      fill="none"
                      stroke="#2563EB"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      pathLength={100}
                      strokeDasharray={100}
                      strokeDashoffset={100 - Math.min(1, (flightProgress - 0.58) / 0.24) * 100}
                    />
                  )}
                  {flightProgress > 0.82 && (
                    <path
                      d="M 260 326 Q 155 265 260 190"
                      fill="none"
                      stroke="#059669"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      pathLength={100}
                      strokeDasharray={100}
                      strokeDashoffset={100 - Math.min(1, (flightProgress - 0.82) / 0.18) * 100}
                    />
                  )}

                  {/* Center Home Nest & Mother Bird */}
                  <g transform="translate(260, 190)">
                    <ellipse cx="0" cy="4" rx="22" ry="11" fill="#B45309" stroke="#78350F" strokeWidth="1.4" />
                    <ellipse cx="0" cy="2" rx="17" ry="7.5" fill="#FEF3C7" />
                    <circle cx="0" cy="-2" r="6" fill="#9A3412" />
                    <polygon points="5,-3 10,-1.5 5,0" fill="#F59E0B" />
                    <text x="0" y="29" textAnchor="middle" fontSize="11.5" fontWeight="600" fill="#166534">
                      Home
                    </text>
                  </g>

                  {/* Four smooth flying chicks */}
                  {(() => {
                    const dt = 0.008;
                    const pCenter = getPoemFlightPoint(flightProgress);
                    const pPrev = getPoemFlightPoint(Math.max(0, flightProgress - dt));
                    const pNext = getPoemFlightPoint(Math.min(1, flightProgress + dt));
                    const dx = pNext.x - pPrev.x;
                    const dy = pNext.y - pPrev.y;
                    const dist = Math.hypot(dx, dy) || 1;
                    const ux = dx / dist;
                    const uy = dy / dist;
                    const nx = -uy;
                    const ny = ux;
                    const headingDeg = (Math.atan2(dy, dx) * 180) / Math.PI - 90;
                    const settled = flightProgress >= 0.94;
                    const blend = settled ? Math.min(1, (flightProgress - 0.94) / 0.06) : 0;

                    const specs = [
                      { lat: -20, back: 9, hx: 243, hy: 193, phase: 0 },
                      { lat: -7, back: 0, hx: 254, hy: 197, phase: 1.3 },
                      { lat: 7, back: 0, hx: 266, hy: 197, phase: 2.5 },
                      { lat: 20, back: 9, hx: 277, hy: 193, phase: 0.7 },
                    ];

                    return specs.map((sp, i) => {
                      const env = Math.sin(flightProgress * Math.PI) * 0.55 + 0.45;
                      const fx = pCenter.x + nx * sp.lat * env - ux * sp.back * env;
                      const fy = pCenter.y + ny * sp.lat * env - uy * sp.back * env;
                      const cx = fx * (1 - blend) + sp.hx * blend;
                      const cy = fy * (1 - blend) + sp.hy * blend;
                      const rot = settled ? 0 : headingDeg;
                      const wing = settled
                        ? 0.72
                        : 0.65 + 0.35 * Math.sin(flightProgress * Math.PI * 24 + sp.phase);

                      return (
                        <g key={i} transform={`translate(${cx}, ${cy}) rotate(${rot})`}>
                          <g transform={`scale(${wing}, 1)`}>
                            <path d="M -2 2 C -9 4 -15 0 -18 -5 C -11 -5 -5 -2 -2 -1 Z" fill="#FEF08A" stroke="#CA8A04" strokeWidth="0.9" />
                            <path d="M 2 2 C 9 4 15 0 18 -5 C 11 -5 5 -2 2 -1 Z" fill="#FEF08A" stroke="#CA8A04" strokeWidth="0.9" />
                          </g>
                          <ellipse cx="0" cy="0" rx="4.5" ry="6.2" fill="#FACC15" stroke="#A16207" strokeWidth="0.9" />
                          <circle cx="0" cy="5.8" r="3.6" fill="#FDE047" stroke="#A16207" strokeWidth="0.9" />
                          <polygon points="-1.2,9 1.2,9 0,12.5" fill="#F97316" />
                        </g>
                      );
                    });
                  })()}
                </svg>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (isPlaying) {
                    setIsPlaying(false);
                  } else {
                    if (flightProgress >= 0.98) setFlightProgress(0);
                    setIsPlaying(true);
                    playMapSound('hop');
                  }
                }}
                className="min-h-[38px] px-4 py-1.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                {isPlaying ? (
                  <>
                    <Pause size={13} />
                    <span>Pause</span>
                  </>
                ) : flightProgress >= 0.98 ? (
                  <>
                    <RotateCcw size={13} />
                    <span>Fly Again</span>
                  </>
                ) : (
                  <>
                    <Play size={13} />
                    <span>Watch Flight</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      <BottomActionDock
        mood={feedback.mood}
        showMascot={slide > 1}
        tone={feedback.tone}
        message={feedback.text}
        onPrev={slide > 1 ? () => goToSlide(slide - 1) : undefined}
        actionLabel={dockAction.label}
        onAction={dockAction.onClick}
      />
    </LessonStage>
  );
};
