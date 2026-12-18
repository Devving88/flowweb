import { createContext, createElement, useContext, useEffect, useMemo, useReducer, type ReactNode } from 'react';
import { createPageFromTemplate, createSection, type PageTemplateKey } from '../data/blockCatalog';
import { createStarterProject } from '../data/starterProject';
import { THEME_PRESETS } from '../data/themePresets';
import { ensureUniqueSlug } from '../lib/slug';
import {
  DEFAULT_FILTERS,
  createCanvasLayer,
  createEmptyArtboard,
  createStarterArtboard,
  type ArtboardTemplateKey,
} from '../data/canvasCatalog';
import type {
  CanvasArtboard,
  CanvasLayer,
  CanvasLayerType,
  FlowStickyNote,
  PageData,
  PagePosition,
  ProjectSchema,
  Section,
  SectionType,
  StickyNoteColor,
  ThemeTokens,
} from '../types/schema';

const STORAGE_KEY = 'flowweb-project-v1';
const MAX_HISTORY = 30;

export interface HistorySnapshot {
  project: ProjectSchema;
  label: string;
}

interface StoreState {
  project: ProjectSchema;
  past: ProjectSchema[];
  pastLabels: string[];
  future: ProjectSchema[];
  futureLabels: string[];
  selectedPageId: string;
  selectedSectionId: string | null;
  selectedLayerId: string | null;
  selectedLayerIds: string[];
}

type Action =
  | { type: 'SELECT_PAGE'; pageId: string }
  | { type: 'SELECT_SECTION'; sectionId: string | null }
  | { type: 'SELECT_LAYER'; layerId: string | null; additive?: boolean }
  | { type: 'SELECT_LAYERS'; layerIds: string[]; additive?: boolean }
  | { type: 'MOVE_LAYERS'; pageId: string; layerIds: string[]; dx: number; dy: number; recordHistory?: boolean }
  | { type: 'DELETE_LAYERS'; pageId: string; layerIds: string[] }
  | { type: 'DISTRIBUTE_LAYERS'; pageId: string; layerIds: string[]; axis: 'horizontal' | 'vertical' }
  | { type: 'SYNC_GLOBAL_NAVBAR'; sourcePageId: string; sectionId: string }
  | { type: 'SYNC_GLOBAL_FOOTER'; sourcePageId: string; sectionId: string }
  | { type: 'UPDATE_CUSTOM_CODE'; patch: { customCss?: string; customJs?: string } }
  | { type: 'JUMP_HISTORY'; targetIndex: number }
  | { type: 'INIT_CANVAS'; pageId: string; template: ArtboardTemplateKey }
  | { type: 'UPDATE_CANVAS'; pageId: string; patch: Partial<Omit<CanvasArtboard, 'layers'>> }
  | { type: 'ADD_LAYER'; pageId: string; layerType: CanvasLayerType; overrides?: Partial<CanvasLayer> }
  | { type: 'UPDATE_LAYER'; pageId: string; layerId: string; patch: Partial<CanvasLayer>; recordHistory?: boolean }
  | { type: 'DELETE_LAYER'; pageId: string; layerId: string }
  | { type: 'DUPLICATE_LAYER'; pageId: string; layerId: string }
  | { type: 'REORDER_LAYERS'; pageId: string; fromIndex: number; toIndex: number }
  | { type: 'CLEAR_CANVAS'; pageId: string }
  | { type: 'PUSH_SNAPSHOT'; snapshot: ProjectSchema }
  | { type: 'RENAME_PROJECT'; name: string }
  | { type: 'ADD_PAGE'; template: PageTemplateKey; name?: string; position?: PagePosition }
  | { type: 'DUPLICATE_PAGE'; pageId: string }
  | { type: 'AUTO_LAYOUT_PAGES' }
  | { type: 'CLEAR_PAGE_OUTGOING_LINKS'; pageId: string }
  | { type: 'ADD_NOTE'; position?: PagePosition; color?: StickyNoteColor; text?: string }
  | { type: 'UPDATE_NOTE'; noteId: string; patch: Partial<Pick<FlowStickyNote, 'text' | 'color' | 'position' | 'votes'>>; recordHistory?: boolean }
  | { type: 'DELETE_NOTE'; noteId: string }
  | { type: 'DELETE_PAGE'; pageId: string }
  | { type: 'DELETE_NOTES'; noteIds: string[] }
  | {
      type: 'MOVE_FLOW_ITEMS';
      pageMoves: Array<{ pageId: string; position: PagePosition }>;
      noteMoves: Array<{ noteId: string; position: PagePosition }>;
    }
  | { type: 'UPDATE_PAGE'; pageId: string; patch: Partial<Pick<PageData, 'name' | 'slug' | 'description'>> }
  | { type: 'SET_HOME_PAGE'; pageId: string }
  | { type: 'MOVE_PAGE'; pageId: string; position: PagePosition; recordHistory?: boolean }
  | { type: 'ADD_SECTION'; pageId: string; sectionType: SectionType; index?: number }
  | { type: 'DELETE_SECTION'; pageId: string; sectionId: string }
  | { type: 'DUPLICATE_SECTION'; pageId: string; sectionId: string }
  | { type: 'UPDATE_SECTION'; pageId: string; sectionId: string; updater: (section: Section) => Section }
  | { type: 'REORDER_SECTIONS'; pageId: string; fromIndex: number; toIndex: number }
  | { type: 'CONNECT_LINK'; sourcePageId: string; handleId: string; targetPageId: string }
  | { type: 'DISCONNECT_LINK'; sourcePageId: string; handleId: string }
  | { type: 'UPDATE_THEME'; patch: Partial<ThemeTokens> }
  | { type: 'APPLY_THEME_PRESET'; presetId: string }
  | { type: 'LOAD_PROJECT'; project: ProjectSchema }
  | { type: 'RESET_DEMO' }
  | { type: 'UNDO' }
  | { type: 'REDO' };

function stamp(project: ProjectSchema): ProjectSchema {
  return { ...project, updatedAt: new Date().toISOString() };
}

function pushHistory(state: StoreState, nextProject: ProjectSchema, label = 'แก้ไขโปรเจกต์'): StoreState {
  const past = [...state.past, state.project].slice(-MAX_HISTORY);
  const pastLabels = [...state.pastLabels, label].slice(-MAX_HISTORY);
  return {
    ...state,
    project: stamp(nextProject),
    past,
    pastLabels,
    future: [],
    futureLabels: [],
  };
}

function mutateLinkByHandle(
  section: Section,
  handleId: string,
  targetPageId: string | undefined,
): Section {
  if (handleId.startsWith('form:')) {
    const targetSectionId = handleId.slice('form:'.length);
    if (section.type === 'form' && section.id === targetSectionId) {
      return { ...section, submitTargetPageId: targetPageId };
    }
    return section;
  }

  if (!handleId.startsWith('link:')) {
    return section;
  }
  const parts = handleId.split(':');
  if (parts.length < 3) return section;
  const [, sectionId, linkId] = parts;
  if (section.id !== sectionId) return section;

  const patchLink = <T extends { id: string; targetPageId?: string }>(lnk: T): T =>
    lnk.id === linkId ? { ...lnk, targetPageId } : lnk;

  switch (section.type) {
    case 'navbar':
      return {
        ...section,
        links: section.links.map(patchLink),
        cta: section.cta ? patchLink(section.cta) : undefined,
      };
    case 'hero':
      return {
        ...section,
        primaryCta: patchLink(section.primaryCta),
        secondaryCta: section.secondaryCta ? patchLink(section.secondaryCta) : undefined,
      };
    case 'content':
      return {
        ...section,
        cta: section.cta ? patchLink(section.cta) : undefined,
      };
    case 'pricing':
      return {
        ...section,
        tiers: section.tiers.map((tier) => ({
          ...tier,
          cta: patchLink(tier.cta),
        })),
      };
    case 'cta':
      return {
        ...section,
        cta: patchLink(section.cta),
      };
    case 'footer':
      return {
        ...section,
        links: section.links.map(patchLink),
      };
    default:
      return section;
  }
}

function stripDeletedPageReferences(page: PageData, deletedPageId: string): PageData {
  const clearLink = <T extends { targetPageId?: string }>(lnk: T): T =>
    lnk.targetPageId === deletedPageId ? { ...lnk, targetPageId: undefined } : lnk;

  return {
    ...page,
    sections: page.sections.map((section): Section => {
      switch (section.type) {
        case 'navbar':
          return {
            ...section,
            links: section.links.map(clearLink),
            cta: section.cta ? clearLink(section.cta) : undefined,
          };
        case 'hero':
          return {
            ...section,
            primaryCta: clearLink(section.primaryCta),
            secondaryCta: section.secondaryCta ? clearLink(section.secondaryCta) : undefined,
          };
        case 'content':
          return {
            ...section,
            cta: section.cta ? clearLink(section.cta) : undefined,
          };
        case 'pricing':
          return {
            ...section,
            tiers: section.tiers.map((t) => ({ ...t, cta: clearLink(t.cta) })),
          };
        case 'cta':
          return { ...section, cta: clearLink(section.cta) };
        case 'form':
          return section.submitTargetPageId === deletedPageId
            ? { ...section, submitTargetPageId: undefined }
            : section;
        case 'footer':
          return { ...section, links: section.links.map(clearLink) };
        default:
          return section;
      }
    }),
    canvas: page.canvas
      ? {
          ...page.canvas,
          layers: page.canvas.layers.map((layer) =>
            layer.targetPageId === deletedPageId ? { ...layer, targetPageId: undefined } : layer,
          ),
        }
      : undefined,
  };
}

function cloneSectionWithNewIds(section: Section): Section {
  const raw = JSON.stringify(section);
  const parsed = JSON.parse(raw) as Section;
  const suffix = Math.random().toString(36).slice(2, 6);
  const remap = (obj: unknown): unknown => {
    if (Array.isArray(obj)) return obj.map(remap);
    if (obj && typeof obj === 'object') {
      const record = obj as Record<string, unknown>;
      const next: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(record)) {
        if (k === 'id' && typeof v === 'string') {
          next[k] = `${v}-copy-${suffix}`;
        } else {
          next[k] = remap(v);
        }
      }
      return next;
    }
    return obj;
  };
  return remap(parsed) as Section;
}

function reducer(state: StoreState, action: Action): StoreState {
  switch (action.type) {
    case 'SELECT_PAGE': {
      const target = state.project.pages.find((p) => p.id === action.pageId);
      if (!target) return state;
      const nextLayerId = target.canvas?.layers[target.canvas.layers.length - 1]?.id ?? null;
      return {
        ...state,
        selectedPageId: target.id,
        selectedSectionId: target.sections[0]?.id ?? null,
        selectedLayerId: nextLayerId,
        selectedLayerIds: nextLayerId ? [nextLayerId] : [],
      };
    }
    case 'SELECT_SECTION':
      return { ...state, selectedSectionId: action.sectionId };

    case 'SELECT_LAYER': {
      if (!action.layerId) {
        return { ...state, selectedLayerId: null, selectedLayerIds: [] };
      }
      if (action.additive) {
        const exists = state.selectedLayerIds.includes(action.layerId);
        const nextIds = exists
          ? state.selectedLayerIds.filter((id) => id !== action.layerId)
          : [...state.selectedLayerIds, action.layerId];
        return {
          ...state,
          selectedLayerIds: nextIds,
          selectedLayerId: nextIds[nextIds.length - 1] ?? null,
        };
      }
      return {
        ...state,
        selectedLayerId: action.layerId,
        selectedLayerIds: [action.layerId],
      };
    }

    case 'SELECT_LAYERS': {
      const uniqueIncoming = Array.from(new Set(action.layerIds));
      const nextIds = action.additive
        ? Array.from(new Set([...state.selectedLayerIds, ...uniqueIncoming]))
        : uniqueIncoming;
      return {
        ...state,
        selectedLayerIds: nextIds,
        selectedLayerId: nextIds[nextIds.length - 1] ?? null,
      };
    }

    case 'MOVE_LAYERS': {
      const idSet = new Set(action.layerIds);
      const pages = state.project.pages.map((p) => {
        if (p.id !== action.pageId || !p.canvas) return p;
        return {
          ...p,
          canvas: {
            ...p.canvas,
            layers: p.canvas.layers.map((l) =>
              idSet.has(l.id) && !l.locked ? { ...l, x: l.x + action.dx, y: l.y + action.dy } : l,
            ),
          },
        };
      });
      if (action.recordHistory === false) {
        return { ...state, project: stamp({ ...state.project, pages }) };
      }
      return pushHistory(state, { ...state.project, pages }, 'ย้ายหลาย Layer');
    }

    case 'DELETE_LAYERS': {
      const idSet = new Set(action.layerIds);
      const pages = state.project.pages.map((p) => {
        if (p.id !== action.pageId || !p.canvas) return p;
        return {
          ...p,
          canvas: {
            ...p.canvas,
            layers: p.canvas.layers.filter((l) => !idSet.has(l.id)),
          },
        };
      });
      const next = pushHistory(state, { ...state.project, pages }, `ลบ ${action.layerIds.length} Layers`);
      return { ...next, selectedLayerId: null, selectedLayerIds: [] };
    }

    case 'DISTRIBUTE_LAYERS': {
      const pages = state.project.pages.map((p) => {
        if (p.id !== action.pageId || !p.canvas) return p;
        const targets = p.canvas.layers
          .filter((l) => action.layerIds.includes(l.id) && !l.locked)
          .sort((a, b) => (action.axis === 'horizontal' ? a.x - b.x : a.y - b.y));
        if (targets.length < 3) return p;
        const first = targets[0];
        const last = targets[targets.length - 1];
        const posMap = new Map<string, number>();
        if (action.axis === 'horizontal') {
          const totalW = targets.reduce((sum, l) => sum + l.width, 0);
          const span = last.x + last.width - first.x;
          const gap = (span - totalW) / (targets.length - 1);
          let cursor = first.x;
          for (const t of targets) {
            posMap.set(t.id, Math.round(cursor));
            cursor += t.width + gap;
          }
          return {
            ...p,
            canvas: {
              ...p.canvas,
              layers: p.canvas.layers.map((l) =>
                posMap.has(l.id) ? { ...l, x: posMap.get(l.id)! } : l,
              ),
            },
          };
        } else {
          const totalH = targets.reduce((sum, l) => sum + l.height, 0);
          const span = last.y + last.height - first.y;
          const gap = (span - totalH) / (targets.length - 1);
          let cursor = first.y;
          for (const t of targets) {
            posMap.set(t.id, Math.round(cursor));
            cursor += t.height + gap;
          }
          return {
            ...p,
            canvas: {
              ...p.canvas,
              layers: p.canvas.layers.map((l) =>
                posMap.has(l.id) ? { ...l, y: posMap.get(l.id)! } : l,
              ),
            },
          };
        }
      });
      return pushHistory(
        state,
        { ...state.project, pages },
        action.axis === 'horizontal' ? 'กระจายแนวนอนเท่ากัน' : 'กระจายแนวตั้งเท่ากัน',
      );
    }

    case 'SYNC_GLOBAL_NAVBAR': {
      const sourcePage = state.project.pages.find((p) => p.id === action.sourcePageId);
      const sourceNav = sourcePage?.sections.find(
        (s) => s.id === action.sectionId && s.type === 'navbar',
      );
      if (!sourceNav) return state;
      const pages = state.project.pages.map((p) => {
        if (p.id === action.sourcePageId) return p;
        const cloned = cloneSectionWithNewIds(sourceNav);
        const idx = p.sections.findIndex((s) => s.type === 'navbar');
        const nextSections = [...p.sections];
        if (idx !== -1) nextSections[idx] = cloned;
        else nextSections.unshift(cloned);
        return { ...p, sections: nextSections };
      });
      return pushHistory(state, { ...state.project, pages }, 'ซิงค์ Navbar ทุกหน้า');
    }

    case 'SYNC_GLOBAL_FOOTER': {
      const sourcePage = state.project.pages.find((p) => p.id === action.sourcePageId);
      const sourceFt = sourcePage?.sections.find(
        (s) => s.id === action.sectionId && s.type === 'footer',
      );
      if (!sourceFt) return state;
      const pages = state.project.pages.map((p) => {
        if (p.id === action.sourcePageId) return p;
        const cloned = cloneSectionWithNewIds(sourceFt);
        const idx = p.sections.findIndex((s) => s.type === 'footer');
        const nextSections = [...p.sections];
        if (idx !== -1) nextSections[idx] = cloned;
        else nextSections.push(cloned);
        return { ...p, sections: nextSections };
      });
      return pushHistory(state, { ...state.project, pages }, 'ซิงค์ Footer ทุกหน้า');
    }

    case 'UPDATE_CUSTOM_CODE':
      return pushHistory(
        state,
        { ...state.project, ...action.patch },
        'แก้ไข Custom CSS / JS',
      );

    case 'JUMP_HISTORY': {
      // Timeline: [...past, current, ...future]
      const timeline = [...state.past, state.project, ...state.future];
      const labels = [...state.pastLabels, 'สถานะปัจจุบัน', ...state.futureLabels];
      const idx = Math.max(0, Math.min(timeline.length - 1, action.targetIndex));
      if (idx === state.past.length) return state;
      const nextProject = timeline[idx];
      const nextPast = timeline.slice(0, idx);
      const nextPastLabels = labels.slice(0, idx);
      const nextFuture = timeline.slice(idx + 1);
      const nextFutureLabels = labels.slice(idx + 1);
      const validPage =
        nextProject.pages.find((p) => p.id === state.selectedPageId) ?? nextProject.pages[0];
      return {
        project: nextProject,
        past: nextPast,
        pastLabels: nextPastLabels,
        future: nextFuture,
        futureLabels: nextFutureLabels,
        selectedPageId: validPage?.id ?? '',
        selectedSectionId:
          validPage?.sections.find((s) => s.id === state.selectedSectionId)?.id ??
          validPage?.sections[0]?.id ??
          null,
        selectedLayerId:
          validPage?.canvas?.layers.find((l) => l.id === state.selectedLayerId)?.id ?? null,
        selectedLayerIds: [],
      };
    }

    case 'INIT_CANVAS': {
      const fallbackTarget = state.project.pages.find((p) => p.id !== action.pageId)?.id;
      const artboard = createStarterArtboard(action.template, fallbackTarget);
      const pages = state.project.pages.map((p) =>
        p.id === action.pageId ? { ...p, canvas: artboard } : p,
      );
      const next = pushHistory(state, { ...state.project, pages });
      const nextLayerId = artboard.layers[artboard.layers.length - 1]?.id ?? null;
      return {
        ...next,
        selectedLayerId: nextLayerId,
        selectedLayerIds: nextLayerId ? [nextLayerId] : [],
      };
    }

    case 'UPDATE_CANVAS': {
      const pages = state.project.pages.map((p) => {
        if (p.id !== action.pageId) return p;
        const current = p.canvas ?? createEmptyArtboard(state.project.theme.primary);
        return { ...p, canvas: { ...current, ...action.patch } };
      });
      return pushHistory(state, { ...state.project, pages });
    }

    case 'ADD_LAYER': {
      const layer = createCanvasLayer(action.layerType, action.overrides);
      const pages = state.project.pages.map((p) => {
        if (p.id !== action.pageId) return p;
        const current = p.canvas ?? createEmptyArtboard(state.project.theme.primary);
        return {
          ...p,
          canvas: {
            ...current,
            enabled: true,
            layers: [...current.layers, layer],
          },
        };
      });
      const next = pushHistory(state, { ...state.project, pages });
      return { ...next, selectedLayerId: layer.id, selectedLayerIds: [layer.id] };
    }

    case 'UPDATE_LAYER': {
      const pages = state.project.pages.map((p) => {
        if (p.id !== action.pageId || !p.canvas) return p;
        return {
          ...p,
          canvas: {
            ...p.canvas,
            layers: p.canvas.layers.map((l) => {
              if (l.id !== action.layerId) return l;
              return {
                ...l,
                ...action.patch,
                filters: action.patch.filters
                  ? { ...DEFAULT_FILTERS, ...l.filters, ...action.patch.filters }
                  : l.filters,
                shadow: action.patch.shadow ? { ...l.shadow, ...action.patch.shadow } : l.shadow,
              };
            }),
          },
        };
      });
      if (action.recordHistory === false) {
        return { ...state, project: stamp({ ...state.project, pages }) };
      }
      return pushHistory(state, { ...state.project, pages });
    }

    case 'DELETE_LAYER': {
      const pages = state.project.pages.map((p) => {
        if (p.id !== action.pageId || !p.canvas) return p;
        return {
          ...p,
          canvas: {
            ...p.canvas,
            layers: p.canvas.layers.filter((l) => l.id !== action.layerId),
          },
        };
      });
      const nextPage = pages.find((p) => p.id === action.pageId);
      const next = pushHistory(state, { ...state.project, pages });
      const remaining = nextPage?.canvas?.layers ?? [];
      const nextLayerId =
        state.selectedLayerId === action.layerId
          ? (remaining[remaining.length - 1]?.id ?? null)
          : state.selectedLayerId;
      return {
        ...next,
        selectedLayerId: nextLayerId,
        selectedLayerIds: state.selectedLayerIds.filter(
          (id) => id !== action.layerId && remaining.some((l) => l.id === id),
        ),
      };
    }

    case 'DUPLICATE_LAYER': {
      let clonedId: string | null = null;
      const pages = state.project.pages.map((p) => {
        if (p.id !== action.pageId || !p.canvas) return p;
        const idx = p.canvas.layers.findIndex((l) => l.id === action.layerId);
        if (idx === -1) return p;
        const orig = p.canvas.layers[idx];
        const { id: _origId, ...cloneData } = JSON.parse(JSON.stringify(orig)) as CanvasLayer;
        void _origId;
        const cloned = createCanvasLayer(orig.type, {
          ...cloneData,
          name: `${orig.name} (Copy)`,
          x: orig.x + 20,
          y: orig.y + 20,
          locked: false,
        });
        clonedId = cloned.id;
        const nextLayers = [...p.canvas.layers];
        nextLayers.splice(idx + 1, 0, cloned);
        return { ...p, canvas: { ...p.canvas, layers: nextLayers } };
      });
      const next = pushHistory(state, { ...state.project, pages });
      const nextLayerId = clonedId ?? state.selectedLayerId;
      return {
        ...next,
        selectedLayerId: nextLayerId,
        selectedLayerIds: nextLayerId ? [nextLayerId] : [],
      };
    }

    case 'REORDER_LAYERS': {
      const pages = state.project.pages.map((p) => {
        if (p.id !== action.pageId || !p.canvas) return p;
        const list = [...p.canvas.layers];
        if (
          action.fromIndex < 0 ||
          action.fromIndex >= list.length ||
          action.toIndex < 0 ||
          action.toIndex >= list.length ||
          action.fromIndex === action.toIndex
        ) {
          return p;
        }
        const [moved] = list.splice(action.fromIndex, 1);
        list.splice(action.toIndex, 0, moved);
        return { ...p, canvas: { ...p.canvas, layers: list } };
      });
      return pushHistory(state, { ...state.project, pages });
    }

    case 'CLEAR_CANVAS': {
      const pages = state.project.pages.map((p) => {
        if (p.id !== action.pageId || !p.canvas) return p;
        return { ...p, canvas: { ...p.canvas, layers: [] } };
      });
      const next = pushHistory(state, { ...state.project, pages });
      return { ...next, selectedLayerId: null, selectedLayerIds: [] };
    }

    case 'PUSH_SNAPSHOT': {
      const past = [...state.past, action.snapshot].slice(-MAX_HISTORY);
      const pastLabels = [...state.pastLabels, 'ปรับขนาด / ย้าย Layer'].slice(-MAX_HISTORY);
      return { ...state, past, pastLabels, future: [], futureLabels: [] };
    }

    case 'RENAME_PROJECT':
      return pushHistory(state, { ...state.project, name: action.name });

    case 'ADD_PAGE': {
      const existingSlugs = state.project.pages.map((p) => p.slug);
      const count = state.project.pages.length;
      const defaultNames: Record<PageTemplateKey, [string, string]> = {
        blank: [`หน้าใหม่ ${count + 1}`, `page-${count + 1}`],
        landing: [`Landing ${count + 1}`, `landing-${count + 1}`],
        pricing: ['ราคา', 'pricing'],
        contact: ['ติดต่อเรา', 'contact'],
        thankyou: ['ขอบคุณ', 'thank-you'],
      };
      const [fallbackName, fallbackSlug] = defaultNames[action.template];
      const name = action.name?.trim() || fallbackName;
      const slug = ensureUniqueSlug(action.name ? name : fallbackSlug, existingSlugs, 'page');
      const position = action.position ?? {
        x: 120 + (count % 3) * 380,
        y: 120 + Math.floor(count / 3) * 320,
      };
      const newPage = createPageFromTemplate(action.template, name, slug, position);
      const next = pushHistory(state, {
        ...state.project,
        pages: [...state.project.pages, newPage],
      });
      const nextLayerId = newPage.canvas?.layers[newPage.canvas.layers.length - 1]?.id ?? null;
      return {
        ...next,
        selectedPageId: newPage.id,
        selectedSectionId: newPage.sections[0]?.id ?? null,
        selectedLayerId: nextLayerId,
        selectedLayerIds: nextLayerId ? [nextLayerId] : [],
      };
    }

    case 'DUPLICATE_PAGE': {
      const orig = state.project.pages.find((p) => p.id === action.pageId);
      if (!orig) return state;
      const existingSlugs = state.project.pages.map((p) => p.slug);
      const newPageId = `page-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      const cloned: PageData = {
        ...orig,
        id: newPageId,
        name: `${orig.name} (Copy)`,
        slug: ensureUniqueSlug(`${orig.slug}-copy`, existingSlugs, 'page'),
        isHome: false,
        position: { x: orig.position.x + 60, y: orig.position.y + 60 },
        sections: orig.sections.map((s) => cloneSectionWithNewIds(s)),
        canvas: orig.canvas
          ? {
              ...orig.canvas,
              layers: orig.canvas.layers.map((l) => {
                const { id: _origLayerId, ...cloneLayer } = JSON.parse(
                  JSON.stringify(l),
                ) as CanvasLayer;
                void _origLayerId;
                return createCanvasLayer(l.type, cloneLayer);
              }),
            }
          : undefined,
      };
      const next = pushHistory(state, {
        ...state.project,
        pages: [...state.project.pages, cloned],
      });
      const nextLayerId = cloned.canvas?.layers[cloned.canvas.layers.length - 1]?.id ?? null;
      return {
        ...next,
        selectedPageId: cloned.id,
        selectedSectionId: cloned.sections[0]?.id ?? null,
        selectedLayerId: nextLayerId,
        selectedLayerIds: nextLayerId ? [nextLayerId] : [],
      };
    }

    case 'AUTO_LAYOUT_PAGES': {
      const cols = Math.max(2, Math.ceil(Math.sqrt(state.project.pages.length)));
      const pages = state.project.pages.map((p, idx) => ({
        ...p,
        position: {
          x: 60 + (idx % cols) * 430,
          y: 60 + Math.floor(idx / cols) * 560,
        },
      }));
      return pushHistory(state, { ...state.project, pages });
    }

    case 'CLEAR_PAGE_OUTGOING_LINKS': {
      const clearLink = <T extends { targetPageId?: string }>(lnk: T): T => ({
        ...lnk,
        targetPageId: undefined,
      });
      const pages = state.project.pages.map((p) => {
        if (p.id !== action.pageId) return p;
        return {
          ...p,
          sections: p.sections.map((section): Section => {
            switch (section.type) {
              case 'navbar':
                return {
                  ...section,
                  links: section.links.map(clearLink),
                  cta: section.cta ? clearLink(section.cta) : undefined,
                };
              case 'hero':
                return {
                  ...section,
                  primaryCta: clearLink(section.primaryCta),
                  secondaryCta: section.secondaryCta ? clearLink(section.secondaryCta) : undefined,
                };
              case 'content':
                return { ...section, cta: section.cta ? clearLink(section.cta) : undefined };
              case 'pricing':
                return {
                  ...section,
                  tiers: section.tiers.map((t) => ({ ...t, cta: clearLink(t.cta) })),
                };
              case 'cta':
                return { ...section, cta: clearLink(section.cta) };
              case 'form':
                return { ...section, submitTargetPageId: undefined };
              case 'footer':
                return { ...section, links: section.links.map(clearLink) };
              default:
                return section;
            }
          }),
          canvas: p.canvas
            ? {
                ...p.canvas,
                layers: p.canvas.layers.map((l) => ({ ...l, targetPageId: undefined })),
              }
            : undefined,
        };
      });
      return pushHistory(state, { ...state.project, pages });
    }

    case 'ADD_NOTE': {
      const note: FlowStickyNote = {
        id: `note-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        text: action.text ?? 'จดโน้ต / ไอเดียที่นี่...',
        color: action.color ?? 'yellow',
        position: action.position ?? { x: 100, y: 520 },
      };
      return pushHistory(state, {
        ...state.project,
        notes: [...(state.project.notes ?? []), note],
      });
    }

    case 'UPDATE_NOTE': {
      const existing = state.project.notes ?? [];
      const target = existing.find((n) => n.id === action.noteId);
      if (!target) return state;
      if (
        action.recordHistory &&
        action.patch.position &&
        action.patch.text === undefined &&
        action.patch.color === undefined &&
        target.position.x === action.patch.position.x &&
        target.position.y === action.patch.position.y
      ) {
        return state;
      }
      const notes = existing.map((n) => (n.id === action.noteId ? { ...n, ...action.patch } : n));
      if (action.recordHistory === false) {
        return { ...state, project: stamp({ ...state.project, notes }) };
      }
      return pushHistory(state, { ...state.project, notes });
    }

    case 'DELETE_NOTES': {
      const idSet = new Set(action.noteIds);
      if (idSet.size === 0) return state;
      const notes = (state.project.notes ?? []).filter((n) => !idSet.has(n.id));
      if (notes.length === (state.project.notes ?? []).length) return state;
      return pushHistory(state, { ...state.project, notes });
    }

    case 'MOVE_FLOW_ITEMS': {
      const pageMap = new Map(action.pageMoves.map((m) => [m.pageId, m.position]));
      const noteMap = new Map(action.noteMoves.map((m) => [m.noteId, m.position]));
      let changed = false;

      const pages = state.project.pages.map((p) => {
        const nextPos = pageMap.get(p.id);
        if (!nextPos || (p.position.x === nextPos.x && p.position.y === nextPos.y)) return p;
        changed = true;
        return { ...p, position: nextPos };
      });
      const notes = (state.project.notes ?? []).map((n) => {
        const nextPos = noteMap.get(n.id);
        if (!nextPos || (n.position.x === nextPos.x && n.position.y === nextPos.y)) return n;
        changed = true;
        return { ...n, position: nextPos };
      });

      if (!changed) return state;
      return pushHistory(state, { ...state.project, pages, notes });
    }

    case 'DELETE_NOTE': {
      const notes = (state.project.notes ?? []).filter((n) => n.id !== action.noteId);
      return pushHistory(state, { ...state.project, notes });
    }

    case 'DELETE_PAGE': {
      if (state.project.pages.length <= 1) return state;
      const target = state.project.pages.find((p) => p.id === action.pageId);
      if (!target) return state;
      let remaining = state.project.pages
        .filter((p) => p.id !== action.pageId)
        .map((p) => stripDeletedPageReferences(p, action.pageId));
      if (target.isHome && remaining.length > 0) {
        remaining = remaining.map((p, idx) => ({ ...p, isHome: idx === 0 }));
      }
      const nextSelected =
        state.selectedPageId === action.pageId ? remaining[0].id : state.selectedPageId;
      const selectedObj = remaining.find((p) => p.id === nextSelected);
      const next = pushHistory(state, { ...state.project, pages: remaining });
      const nextLayerId =
        selectedObj?.canvas?.layers[selectedObj.canvas.layers.length - 1]?.id ?? null;
      return {
        ...next,
        selectedPageId: nextSelected,
        selectedSectionId: selectedObj?.sections[0]?.id ?? null,
        selectedLayerId: nextLayerId,
        selectedLayerIds: nextLayerId ? [nextLayerId] : [],
      };
    }

    case 'UPDATE_PAGE': {
      const otherSlugs = state.project.pages
        .filter((p) => p.id !== action.pageId)
        .map((p) => p.slug);
      const pages = state.project.pages.map((p) => {
        if (p.id !== action.pageId) return p;
        const nextSlug =
          action.patch.slug !== undefined
            ? ensureUniqueSlug(action.patch.slug, otherSlugs, 'page')
            : p.slug;
        return {
          ...p,
          ...action.patch,
          slug: nextSlug,
        };
      });
      return pushHistory(state, { ...state.project, pages });
    }

    case 'SET_HOME_PAGE': {
      const pages = state.project.pages.map((p) => ({
        ...p,
        isHome: p.id === action.pageId,
      }));
      return pushHistory(state, { ...state.project, pages });
    }

    case 'MOVE_PAGE': {
      const target = state.project.pages.find((p) => p.id === action.pageId);
      if (
        !target ||
        (target.position.x === action.position.x && target.position.y === action.position.y)
      ) {
        return state;
      }
      const pages = state.project.pages.map((p) =>
        p.id === action.pageId ? { ...p, position: action.position } : p,
      );
      if (action.recordHistory) {
        return pushHistory(state, { ...state.project, pages });
      }
      return { ...state, project: stamp({ ...state.project, pages }) };
    }

    case 'ADD_SECTION': {
      const newSection = createSection(action.sectionType);
      const pages = state.project.pages.map((p) => {
        if (p.id !== action.pageId) return p;
        const nextSections = [...p.sections];
        if (action.index !== undefined) {
          nextSections.splice(action.index, 0, newSection);
        } else if (action.sectionType === 'navbar') {
          nextSections.unshift(newSection);
        } else {
          // Insert before footer if one exists at the end
          const footerIdx = nextSections.findIndex((s) => s.type === 'footer');
          if (footerIdx !== -1 && action.sectionType !== 'footer') {
            nextSections.splice(footerIdx, 0, newSection);
          } else {
            nextSections.push(newSection);
          }
        }
        return { ...p, sections: nextSections };
      });
      const next = pushHistory(state, { ...state.project, pages });
      return { ...next, selectedSectionId: newSection.id };
    }

    case 'DELETE_SECTION': {
      const pages = state.project.pages.map((p) => {
        if (p.id !== action.pageId) return p;
        return { ...p, sections: p.sections.filter((s) => s.id !== action.sectionId) };
      });
      const nextPage = pages.find((p) => p.id === action.pageId);
      const next = pushHistory(state, { ...state.project, pages });
      return {
        ...next,
        selectedSectionId:
          state.selectedSectionId === action.sectionId
            ? (nextPage?.sections[0]?.id ?? null)
            : state.selectedSectionId,
      };
    }

    case 'DUPLICATE_SECTION': {
      let clonedId: string | null = null;
      const pages = state.project.pages.map((p) => {
        if (p.id !== action.pageId) return p;
        const idx = p.sections.findIndex((s) => s.id === action.sectionId);
        if (idx === -1) return p;
        const cloned = cloneSectionWithNewIds(p.sections[idx]);
        clonedId = cloned.id;
        const nextSections = [...p.sections];
        nextSections.splice(idx + 1, 0, cloned);
        return { ...p, sections: nextSections };
      });
      const next = pushHistory(state, { ...state.project, pages });
      return { ...next, selectedSectionId: clonedId ?? state.selectedSectionId };
    }

    case 'UPDATE_SECTION': {
      const pages = state.project.pages.map((p) => {
        if (p.id !== action.pageId) return p;
        return {
          ...p,
          sections: p.sections.map((s) => (s.id === action.sectionId ? action.updater(s) : s)),
        };
      });
      return pushHistory(state, { ...state.project, pages });
    }

    case 'REORDER_SECTIONS': {
      const pages = state.project.pages.map((p) => {
        if (p.id !== action.pageId) return p;
        const list = [...p.sections];
        if (
          action.fromIndex < 0 ||
          action.fromIndex >= list.length ||
          action.toIndex < 0 ||
          action.toIndex >= list.length ||
          action.fromIndex === action.toIndex
        ) {
          return p;
        }
        const [moved] = list.splice(action.fromIndex, 1);
        list.splice(action.toIndex, 0, moved);
        return { ...p, sections: list };
      });
      return pushHistory(state, { ...state.project, pages });
    }

    case 'CONNECT_LINK': {
      let changed = false;
      const pages = state.project.pages.map((p) => {
        if (p.id !== action.sourcePageId) return p;
        if (action.handleId.startsWith('canvas:')) {
          const layerId = action.handleId.slice('canvas:'.length);
          if (!p.canvas) return p;
          return {
            ...p,
            canvas: {
              ...p.canvas,
              layers: p.canvas.layers.map((l) => {
                if (l.id !== layerId || l.targetPageId === action.targetPageId) return l;
                changed = true;
                return { ...l, targetPageId: action.targetPageId };
              }),
            },
          };
        }
        return {
          ...p,
          sections: p.sections.map((s) => {
            const nextSec = mutateLinkByHandle(s, action.handleId, action.targetPageId);
            if (nextSec !== s && JSON.stringify(nextSec) !== JSON.stringify(s)) changed = true;
            return nextSec;
          }),
        };
      });
      if (!changed) return state;
      return pushHistory(state, { ...state.project, pages });
    }

    case 'DISCONNECT_LINK': {
      let changed = false;
      const pages = state.project.pages.map((p) => {
        if (p.id !== action.sourcePageId) return p;
        if (action.handleId.startsWith('canvas:')) {
          const layerId = action.handleId.slice('canvas:'.length);
          if (!p.canvas) return p;
          return {
            ...p,
            canvas: {
              ...p.canvas,
              layers: p.canvas.layers.map((l) => {
                if (l.id !== layerId || !l.targetPageId) return l;
                changed = true;
                return { ...l, targetPageId: undefined };
              }),
            },
          };
        }
        return {
          ...p,
          sections: p.sections.map((s) => {
            const nextSec = mutateLinkByHandle(s, action.handleId, undefined);
            if (nextSec !== s && JSON.stringify(nextSec) !== JSON.stringify(s)) changed = true;
            return nextSec;
          }),
        };
      });
      if (!changed) return state;
      return pushHistory(state, { ...state.project, pages });
    }

    case 'UPDATE_THEME':
      return pushHistory(state, {
        ...state.project,
        theme: { ...state.project.theme, ...action.patch },
      });

    case 'APPLY_THEME_PRESET': {
      const preset = THEME_PRESETS.find((t) => t.id === action.presetId);
      if (!preset) return state;
      return pushHistory(state, {
        ...state.project,
        theme: { ...preset.tokens },
      });
    }

    case 'LOAD_PROJECT': {
      const firstPage = action.project.pages[0];
      return {
        project: stamp(action.project),
        past: [...state.past, state.project].slice(-MAX_HISTORY),
        pastLabels: [...state.pastLabels, 'โหลดโปรเจกต์'].slice(-MAX_HISTORY),
        future: [],
        futureLabels: [],
        selectedPageId: firstPage?.id ?? '',
        selectedSectionId: firstPage?.sections[0]?.id ?? null,
        selectedLayerId: firstPage?.canvas?.layers[firstPage.canvas.layers.length - 1]?.id ?? null,
        selectedLayerIds: [],
      };
    }

    case 'RESET_DEMO': {
      const demo = createStarterProject();
      return {
        project: demo,
        past: [],
        pastLabels: [],
        future: [],
        futureLabels: [],
        selectedPageId: demo.pages[0].id,
        selectedSectionId: demo.pages[0].sections[0]?.id ?? null,
        selectedLayerId: null,
        selectedLayerIds: [],
      };
    }

    case 'UNDO': {
      if (state.past.length === 0) return state;
      const previous = state.past[state.past.length - 1];
      const prevLabel = state.pastLabels[state.pastLabels.length - 1] ?? 'แก้ไขก่อนหน้า';
      const nextPast = state.past.slice(0, -1);
      const nextPastLabels = state.pastLabels.slice(0, -1);
      const validPage =
        previous.pages.find((p) => p.id === state.selectedPageId) ?? previous.pages[0];
      return {
        project: previous,
        past: nextPast,
        pastLabels: nextPastLabels,
        future: [state.project, ...state.future].slice(0, MAX_HISTORY),
        futureLabels: [prevLabel, ...state.futureLabels].slice(0, MAX_HISTORY),
        selectedPageId: validPage?.id ?? '',
        selectedSectionId:
          validPage?.sections.find((s) => s.id === state.selectedSectionId)?.id ??
          validPage?.sections[0]?.id ??
          null,
        selectedLayerId:
          validPage?.canvas?.layers.find((l) => l.id === state.selectedLayerId)?.id ??
          validPage?.canvas?.layers[validPage.canvas.layers.length - 1]?.id ??
          null,
        selectedLayerIds: [],
      };
    }

    case 'REDO': {
      if (state.future.length === 0) return state;
      const nextProject = state.future[0];
      const nextLabel = state.futureLabels[0] ?? 'ทำซ้ำ';
      const nextFuture = state.future.slice(1);
      const nextFutureLabels = state.futureLabels.slice(1);
      const validPage =
        nextProject.pages.find((p) => p.id === state.selectedPageId) ?? nextProject.pages[0];
      return {
        project: nextProject,
        past: [...state.past, state.project].slice(-MAX_HISTORY),
        pastLabels: [...state.pastLabels, nextLabel].slice(-MAX_HISTORY),
        future: nextFuture,
        futureLabels: nextFutureLabels,
        selectedPageId: validPage?.id ?? '',
        selectedSectionId:
          validPage?.sections.find((s) => s.id === state.selectedSectionId)?.id ??
          validPage?.sections[0]?.id ??
          null,
        selectedLayerId:
          validPage?.canvas?.layers.find((l) => l.id === state.selectedLayerId)?.id ??
          validPage?.canvas?.layers[validPage.canvas.layers.length - 1]?.id ??
          null,
        selectedLayerIds: [],
      };
    }
  }
}

function loadInitialState(): StoreState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ProjectSchema;
      if (parsed && Array.isArray(parsed.pages) && parsed.pages.length > 0 && parsed.theme) {
        return {
          project: parsed,
          past: [],
          pastLabels: [],
          future: [],
          futureLabels: [],
          selectedPageId: parsed.pages[0].id,
          selectedSectionId: parsed.pages[0].sections[0]?.id ?? null,
          selectedLayerId: null,
          selectedLayerIds: [],
        };
      }
    }
  } catch {
    // Ignore invalid localStorage content
  }

  const starter = createStarterProject();
  return {
    project: starter,
    past: [],
    pastLabels: [],
    future: [],
    futureLabels: [],
    selectedPageId: starter.pages[0].id,
    selectedSectionId: starter.pages[0].sections[0]?.id ?? null,
    selectedLayerId: null,
    selectedLayerIds: [],
  };
}

interface ProjectContextValue {
  project: ProjectSchema;
  selectedPage: PageData | undefined;
  selectedSection: Section | undefined;
  selectedLayer: CanvasLayer | undefined;
  selectedLayerIds: string[];
  canUndo: boolean;
  canRedo: boolean;
  historyLabels: Array<{ index: number; label: string; isCurrent: boolean }>;
  dispatch: React.Dispatch<Action>;
}

const ProjectContext = createContext<ProjectContextValue | null>(null);

export function ProjectProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadInitialState);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state.project));
      } catch {
        // Ignore storage quota errors
      }
    }, 250);
    return () => window.clearTimeout(timer);
  }, [state.project]);

  const value = useMemo<ProjectContextValue>(() => {
    const selectedPage =
      state.project.pages.find((p) => p.id === state.selectedPageId) ?? state.project.pages[0];
    const selectedSection = selectedPage?.sections.find((s) => s.id === state.selectedSectionId);
    const selectedLayer = selectedPage?.canvas?.layers.find((l) => l.id === state.selectedLayerId);
    const historyLabels: Array<{ index: number; label: string; isCurrent: boolean }> = [
      ...state.pastLabels.map((label, i) => ({ index: i, label, isCurrent: false })),
      { index: state.past.length, label: 'สถานะปัจจุบัน', isCurrent: true },
      ...state.futureLabels.map((label, i) => ({
        index: state.past.length + 1 + i,
        label,
        isCurrent: false,
      })),
    ];
    return {
      project: state.project,
      selectedPage,
      selectedSection,
      selectedLayer,
      selectedLayerIds: state.selectedLayerIds,
      canUndo: state.past.length > 0,
      canRedo: state.future.length > 0,
      historyLabels,
      dispatch,
    };
  }, [state]);

  return createElement(ProjectContext.Provider, { value }, children);
}

export function useProjectStore(): ProjectContextValue {
  const ctx = useContext(ProjectContext);
  if (!ctx) {
    throw new Error('useProjectStore must be used inside ProjectProvider');
  }
  return ctx;
}
