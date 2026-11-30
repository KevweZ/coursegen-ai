import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { carouselCardHex, contrastTextOn } from '../../lib/colorContrast';

export interface CarouselCard {
  id: string;
  label: string;
  description?: string;
  color?: string;
  expandedContent?: string;
  /** Optional image shown when the card is expanded */
  imageUrl?: string;
}

interface Props {
  cards: CarouselCard[];
  title?: string;
  theme?: 'light' | 'dark' | 'unified';
  onCardView?: (cardId: string) => void;
}


export default function CarouselPanel({ cards = [], title, theme = 'dark', onCardView }: Props) {
  const normalized = React.useMemo(
    () => (cards || []).map((c, i) => ({ ...c, id: (c?.id != null && String(c.id).trim()) ? String(c.id) : `card-${i}` })),
    [cards]
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const [expanded, setExpanded] = useState(false);

  React.useEffect(() => {
    if (normalized[0]?.id) onCardView?.(normalized[0].id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [normalized.map(c => c.id).join('|')]);

  if (!normalized.length) return null;

  const getPosition = (index: number) => {
    let diff = index - activeIndex;
    if (diff < -1) return -2;
    if (diff > 1) return 2;
    return diff;
  };

  const goTo = (i: number) => {
    setActiveIndex(i);
    setExpanded(false);
    const id = normalized[i]?.id;
    if (id) onCardView?.(id);
  };

  const isLight = theme === 'light';

  return (
    <div className={`w-full flex flex-col items-center gap-3 select-none py-5 px-2 rounded-2xl border shadow-xl ${
      isLight ? 'bg-white border-slate-200' : 'bg-slate-900 border-slate-800'
    }`}>
      {title && (
        <div className="w-full px-6 text-left">
          <p className={`text-lg font-bold inline-block px-4 py-2 border rounded-md ${
            isLight ? 'text-slate-900 bg-slate-50 border-slate-200' : 'text-white bg-slate-800 border-slate-700'
          }`}>
            {title}
          </p>
        </div>
      )}

      {/* Stage — expanded card grows over the dots (higher z-index) */}
      <div
        className="relative w-full flex items-start justify-center pt-6 pb-2"
        style={{ minHeight: expanded ? 520 : 280 }}
      >
        {normalized.map((card, i) => {
          const pos = getPosition(i);
          const isCenter = pos === 0;
          const cardColor = carouselCardHex(card, i);
          const ink = contrastTextOn(cardColor);
          if (pos < -1 || pos > 1) return null;

          return (
            <motion.div
              key={card.id}
              initial={false}
              animate={{
                opacity: 1,
                x: pos * 260,
                scale: isCenter ? 1 : 0.88,
                zIndex: isCenter ? (expanded ? 50 : 30) : 10,
                filter: isCenter ? 'brightness(1)' : 'brightness(0.65)',
              }}
              transition={{ duration: 0.28, ease: [0.25, 0.1, 0.25, 1] }}
              className={`absolute w-[min(440px,70%)] rounded-2xl shadow-2xl border flex flex-col ${
                isCenter ? 'cursor-default' : 'cursor-pointer'
              }`}
              style={{
                background: cardColor,
                borderColor: ink === '#ffffff' ? 'rgba(255,255,255,0.2)' : 'rgba(15,23,42,0.12)',
                minHeight: isCenter && expanded ? 380 : 180,
                boxShadow: isCenter && expanded ? '0 20px 50px rgba(0,0,0,0.45)' : undefined,
              }}
              onClick={() => {
                if (!isCenter) goTo(i);
              }}
            >
              <div className="p-6 flex-1 flex flex-col relative">
                {isCenter && expanded && (
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); setExpanded(false); }}
                    className="absolute top-3 right-3 z-20 w-8 h-8 rounded-full bg-black/40 hover:bg-black/60 text-white flex items-center justify-center transition-colors"
                    title="Close"
                    aria-label="Close expanded card"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}

                <h3
                  className={`font-bold text-xl mb-3 pr-6 ${ink === '#ffffff' ? 'drop-shadow-md' : ''}`}
                  style={{ color: ink }}
                >
                  {card.label}
                </h3>

                {card.description && (
                  <p className="text-sm flex-1 mb-4" style={{ color: ink, opacity: 0.92 }}>{card.description}</p>
                )}

                {isCenter && (card.expandedContent || card.imageUrl) && !expanded && (
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); setExpanded(true); }}
                    className="self-center font-extrabold text-xs px-6 py-2 shadow-lg transition-colors"
                    style={{
                      background: ink,
                      color: cardColor,
                    }}
                  >
                    MORE...
                  </button>
                )}

                <AnimatePresence>
                  {isCenter && expanded && (card.expandedContent || card.imageUrl) && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.22 }}
                      className="mt-2 pt-4 overflow-hidden"
                      style={{ borderTop: `1px solid ${ink}33` }}
                    >
                      {card.imageUrl && (
                        <div
                          className="mb-3 rounded-xl overflow-hidden bg-black/10 flex items-center justify-center px-2 py-2"
                          style={{ border: `1px solid ${ink}40` }}
                        >
                          <img
                            src={card.imageUrl}
                            alt=""
                            className="w-full max-h-56 object-contain object-center"
                          />
                        </div>
                      )}
                      {card.expandedContent && (
                        <>
                          <p className="font-bold mb-2" style={{ color: ink }}>Details:</p>
                          <p className="text-sm whitespace-pre-wrap leading-relaxed pb-2" style={{ color: ink, opacity: 0.92 }}>
                            {card.expandedContent}
                          </p>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); setExpanded(false); }}
                        className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-black/30 hover:bg-black/45 text-white text-xs font-bold transition-colors"
                      >
                        <X className="w-3 h-3" /> Close
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          );
        })}

        {!expanded && (
          <div className="absolute inset-x-4 top-[90px] flex items-center justify-between pointer-events-none z-40">
            {activeIndex > 0 ? (
              <button
                type="button"
                onClick={() => goTo(activeIndex - 1)}
                className="w-12 h-12 bg-black/60 rounded-full flex items-center justify-center text-white pointer-events-auto hover:bg-black/80 transition-colors shadow-2xl backdrop-blur-md"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
            ) : <div />}
            {activeIndex < normalized.length - 1 ? (
              <button
                type="button"
                onClick={() => goTo(activeIndex + 1)}
                className="w-12 h-12 bg-black/60 rounded-full flex items-center justify-center text-white pointer-events-auto hover:bg-black/80 transition-colors shadow-2xl backdrop-blur-md"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            ) : <div />}
          </div>
        )}
      </div>

      <div
        className="flex items-center gap-5 relative"
        style={{ zIndex: expanded ? 5 : 20, opacity: expanded ? 0.35 : 1, pointerEvents: expanded ? 'none' : 'auto' }}
      >
        {normalized.map((card, i) => {
          const isActive = i === activeIndex;
          const bg = carouselCardHex(card, i);
          return (
            <button
              key={card.id || i}
              type="button"
              onClick={() => goTo(i)}
              className={`w-9 h-9 rounded-full border-[3px] ${isActive ? 'scale-110' : 'border-transparent'} shadow-xl transition-transform hover:scale-105`}
              style={{
                background: isActive ? bg : '#1e293b',
                borderColor: isActive ? (contrastTextOn(bg) === '#ffffff' ? '#ffffff' : '#334155') : 'transparent',
              }}
              aria-label={`Go to ${card.label}`}
            />
          );
        })}
      </div>
    </div>
  );
}
