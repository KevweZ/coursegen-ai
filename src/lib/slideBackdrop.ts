import { HUB_SLIDE_ID, isHubMenuSlide } from './interactionGate';
import { applyHubMediaPatch } from './promoteSlideImages';

export type BackdropScope = 'slide' | 'module' | 'course';

export function readImageFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error || new Error('Could not read image'));
    reader.readAsDataURL(file);
  });
}

function findSlide(course: any, slideId: string): any | null {
  for (const mod of course?.modules || []) {
    const hit = (mod.slides || []).find((s: any) => String(s.id) === slideId);
    if (hit) return hit;
  }
  return null;
}

export function resolveSlideBackdrop(course: any, slideId?: string): {
  isHub: boolean;
  backgroundImage?: string;
  backgroundDim: boolean;
  backgroundPanel: boolean;
} {
  const id = String(slideId || '');
  const isHub = isHubMenuSlide({ id }) || id === HUB_SLIDE_ID;
  if (isHub) {
    const url = String(course?.hubImage || '').trim();
    return {
      isHub: true,
      backgroundImage: url || undefined,
      backgroundDim: true,
      backgroundPanel: true,
    };
  }
  const slide = findSlide(course, id);
  const url = String(slide?.backgroundImage || '').trim();
  return {
    isHub: false,
    backgroundImage: url || undefined,
    backgroundDim: slide?.backgroundDim !== false,
    backgroundPanel: slide?.backgroundPanel !== false,
  };
}

export function applySlideBackdrop(
  course: any,
  opts: {
    slideId: string;
    backgroundImage?: string | null;
    backgroundDim?: boolean;
    backgroundPanel?: boolean;
    scope: BackdropScope;
  },
): any {
  if (!course?.modules) return course;
  const slideId = String(opts.slideId || '');
  const isHub = isHubMenuSlide({ id: slideId }) || slideId === HUB_SLIDE_ID;

  const patchHub = (src: any) => {
    if (opts.backgroundImage === null) {
      return applyHubMediaPatch(src, { hubImage: undefined, hubPanelHidden: true });
    }
    if (typeof opts.backgroundImage === 'string') {
      return applyHubMediaPatch(src, { hubImage: opts.backgroundImage, hubPanelHidden: false });
    }
    return src;
  };

  if (isHub && opts.scope !== 'course') {
    return patchHub(course);
  }

  let moduleId: string | null = null;
  for (const mod of course.modules) {
    if ((mod.slides || []).some((s: any) => String(s.id) === slideId)) {
      moduleId = String(mod.id);
      break;
    }
  }

  const patch = (slide: any) => {
    const next = { ...slide };
    if (opts.backgroundImage === null) {
      delete next.backgroundImage;
    } else if (typeof opts.backgroundImage === 'string') {
      next.backgroundImage = opts.backgroundImage;
    }
    if (typeof opts.backgroundDim === 'boolean') {
      next.backgroundDim = opts.backgroundDim;
    }
    if (typeof opts.backgroundPanel === 'boolean') {
      next.backgroundPanel = opts.backgroundPanel;
    }
    return next;
  };

  let next = {
    ...course,
    modules: course.modules.map((mod: any) => {
      const inModule = String(mod.id) === moduleId;
      return {
        ...mod,
        slides: (mod.slides || []).map((slide: any) => {
          if (opts.scope === 'course') return patch(slide);
          if (opts.scope === 'module' && inModule) return patch(slide);
          if (opts.scope === 'slide' && String(slide.id) === slideId) return patch(slide);
          return slide;
        }),
      };
    }),
  };

  if (opts.scope === 'course') {
    next = patchHub(next);
  }

  return next;
}
