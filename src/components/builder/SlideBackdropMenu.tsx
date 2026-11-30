import React, { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import ReactDOM from 'react-dom';
import { Image as ImageIcon, Loader2, X } from 'lucide-react';
import { cn } from '../../lib/utils';
import {
  applySlideBackdrop,
  readImageFileAsDataUrl,
  resolveSlideBackdrop,
  type BackdropScope,
} from '../../lib/slideBackdrop';

export type SlideBackdropHandle = {
  open: () => void;
};

interface DialogProps {
  course: any;
  slideId?: string;
  onApply: (nextCourse: any) => void;
}

export const SlideBackdropDialog = forwardRef<SlideBackdropHandle, DialogProps>(
  function SlideBackdropDialog({ course, slideId, onApply }, ref) {
    const inputRef = useRef<HTMLInputElement>(null);
    const [open, setOpen] = useState(false);
    const [pendingUrl, setPendingUrl] = useState<string | null>(null);
    const [dim, setDim] = useState(true);
    const [panel, setPanel] = useState(true);
    const [lastScope, setLastScope] = useState<BackdropScope>('slide');
    const [busy, setBusy] = useState(false);

    const current = resolveSlideBackdrop(course, slideId);
    const preview = pendingUrl || current.backgroundImage || null;
    const hasBg = !!current.backgroundImage;

    const close = () => {
      setOpen(false);
      setPendingUrl(null);
      setBusy(false);
    };

    const apply = (scope: BackdropScope, url: string | null) => {
      if (!slideId || !course) return;
      onApply(applySlideBackdrop(course, {
        slideId,
        backgroundImage: url,
        backgroundDim: dim,
        backgroundPanel: panel,
        scope,
      }));
      setLastScope(scope);
      close();
    };

    const patchFlags = (nextDim: boolean, nextPanel: boolean) => {
      setDim(nextDim);
      setPanel(nextPanel);
      if (!slideId || !course || pendingUrl || !hasBg) return;
      onApply(applySlideBackdrop(course, {
        slideId,
        backgroundDim: nextDim,
        backgroundPanel: nextPanel,
        scope: lastScope,
      }));
    };

    const onFile = async (file?: File | null) => {
      if (!file) return;
      setBusy(true);
      try {
        const url = await readImageFileAsDataUrl(file);
        setPendingUrl(url);
        setDim(true);
        setPanel(true);
        setOpen(true);
      } finally {
        setBusy(false);
      }
    };

    useImperativeHandle(ref, () => ({
      open: () => {
        setPendingUrl(null);
        setDim(current.backgroundDim);
        setPanel(current.backgroundPanel);
        if (hasBg) {
          setOpen(true);
          return;
        }
        inputRef.current?.click();
      },
    }), [current.backgroundDim, current.backgroundPanel, hasBg]);

    const scopes: BackdropScope[] = current.isHub ? ['slide', 'course'] : ['slide', 'module', 'course'];

    return (
      <>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={e => {
            void onFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
        {open && ReactDOM.createPortal(
          <>
            <div className="fixed inset-0 bg-black/55 z-[200]" onClick={close} aria-hidden />
            <div className="fixed inset-0 z-[201] flex items-center justify-center p-4 pointer-events-none">
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="slide-backdrop-title"
                className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-5 space-y-4 pointer-events-auto"
                onClick={e => e.stopPropagation()}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p id="slide-backdrop-title" className="text-sm font-bold text-white">
                      Slide background
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {current.isHub
                        ? 'Photo behind the Main Menu. The menu stays on its own card.'
                        : 'Photo behind this slide. Choose how far to apply it.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={close}
                    className="w-8 h-8 rounded-full bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center"
                    aria-label="Close"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {preview && (
                  <div className="rounded-xl overflow-hidden border border-slate-700 h-28 bg-slate-950">
                    <img src={preview} alt="" className="w-full h-full object-cover" />
                  </div>
                )}

                {!current.isHub && (
                  <div className="space-y-2">
                    <label className="flex items-start gap-2 text-sm text-slate-200 cursor-pointer">
                      <input
                        type="checkbox"
                        className="mt-0.5 rounded border-slate-600 bg-slate-900 text-indigo-500"
                        checked={dim}
                        onChange={e => patchFlags(e.target.checked, panel)}
                      />
                      <span>
                        <span className="font-semibold block">Dark sheen</span>
                        <span className="text-[11px] text-slate-400">Dims the photo so content stands out</span>
                      </span>
                    </label>
                    <label className="flex items-start gap-2 text-sm text-slate-200 cursor-pointer">
                      <input
                        type="checkbox"
                        className="mt-0.5 rounded border-slate-600 bg-slate-900 text-indigo-500"
                        checked={panel}
                        onChange={e => patchFlags(dim, e.target.checked)}
                      />
                      <span>
                        <span className="font-semibold block">Content panel</span>
                        <span className="text-[11px] text-slate-400">White card behind the title and on-screen text, like Main Menu</span>
                      </span>
                    </label>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-1.5">
                  {scopes.map(scope => (
                    <button
                      key={scope}
                      type="button"
                      onClick={() => apply(scope, pendingUrl ?? current.backgroundImage ?? null)}
                      disabled={!pendingUrl && !hasBg}
                      className={cn(
                        'text-left px-3 py-2.5 rounded-lg text-sm font-semibold border transition-colors',
                        'border-slate-700 bg-slate-950 text-slate-200 hover:border-fuchsia-500/50 hover:text-white disabled:opacity-40'
                      )}
                    >
                      {scope === 'slide'
                        ? (current.isHub ? 'Apply to Main Menu' : 'Apply to this slide')
                        : scope === 'module'
                          ? 'Apply to this module'
                          : 'Apply to the whole course'}
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    className="text-xs font-bold text-slate-400 hover:text-white inline-flex items-center gap-1.5"
                    onClick={() => inputRef.current?.click()}
                    disabled={busy}
                  >
                    {busy ? <Loader2 className="w-3 h-3 animate-spin" /> : <ImageIcon className="w-3 h-3" />}
                    {hasBg || pendingUrl ? 'Replace image…' : 'Choose image…'}
                  </button>
                  {hasBg && (
                    <button
                      type="button"
                      className="text-xs font-bold text-rose-300 hover:text-rose-200"
                      onClick={() => apply('slide', null)}
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>
          </>,
          document.body,
        )}
      </>
    );
  },
);
