import React, { useId } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { cn } from '../../lib/utils';
import { readImageFileAsDataUrl } from '../../lib/slideBackdrop';
import { EnlargeableImage, type InFlowPromoteInfo } from './EnlargeableImage';

type Props = {
  /** Authoring: filling the well writes this data URL. Omit in the learner / SCORM player. */
  onFile?: (dataUrl: string) => void;
  compact?: boolean;
  className?: string;
};

/** Empty PPT-style image well. Reserves layout until an upload replaces it. */
export function VisualPlaceholderWell({ onFile, compact, className }: Props) {
  const inputId = useId();
  const authoring = typeof onFile === 'function';

  const box = (
    <div
      className={cn(
        'w-full rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-2 text-center px-4',
        compact ? 'min-h-[8rem] py-5' : 'min-h-[14rem] py-10',
        authoring
          ? 'cursor-pointer border-slate-300 bg-slate-50 text-slate-400 hover:border-indigo-400 hover:bg-indigo-50/60 hover:text-indigo-500'
          : 'border-slate-200 bg-slate-50/80 text-slate-300',
        className,
      )}
    >
      <ImageIcon className={cn(compact ? 'w-6 h-6' : 'w-8 h-8', 'opacity-70')} />
      {authoring ? (
        <span className="text-[11px] font-bold uppercase tracking-wide">Add image</span>
      ) : (
        <span className="text-[11px] font-bold uppercase tracking-wide opacity-70">Image</span>
      )}
    </div>
  );

  if (!authoring) return box;

  return (
    <label htmlFor={inputId} className="block w-full">
      <input
        id={inputId}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (!file || !String(file.type || '').startsWith('image/')) return;
          const url = await readImageFileAsDataUrl(file);
          onFile(url);
        }}
      />
      {box}
    </label>
  );
}

/** Filled in-flow image, or the reserved empty well when placeholders are on. */
export function InFlowOrPlaceholder(props: {
  src?: string | null;
  showPlaceholder?: boolean;
  onFile?: (dataUrl: string) => void;
  compact?: boolean;
  className?: string;
  wrapperClassName?: string;
  imgClassName?: string;
  onLoad?: () => void;
  onRemove?: () => void;
  onCrop?: (dataUrl: string) => void;
  onPromoteToFloat?: (info: InFlowPromoteInfo) => void;
}) {
  if (props.src) {
    return (
      <EnlargeableImage
        src={props.src}
        className={props.imgClassName}
        wrapperClassName={props.wrapperClassName}
        onLoad={props.onLoad}
        onRemove={props.onRemove}
        onCrop={props.onCrop}
        onPromoteToFloat={props.onPromoteToFloat}
      />
    );
  }
  if (!props.showPlaceholder) return null;
  return (
    <VisualPlaceholderWell
      onFile={props.onFile}
      compact={props.compact}
      className={props.className}
    />
  );
}
