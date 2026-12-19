import { createContext, createElement, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react';
import { createPageFromTemplate, createSection, type PageTemplateKey } from '../data/blockCatalog';
import { createStarterProject } from '../data/starterProject';
import { THEME_PRESETS } from '../data/themePresets';
import { loadWorkspaceFromIdb, saveWorkspaceToIdb } from '../lib/projectStorage';
import { ensureUniqueSlug, createId } from '../lib/slug';
import {
  DEFAULT_FILTERS,
  createArtboardFromPage,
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
const PROJECTS_STORAGE_KEY = 'flowweb-projects-v2';
const PROJECTS_META_KEY = 'flowweb-projects-meta-v2';
const MAX_HISTORY = 30;

interface ProjectHistoryBucket {
  past: ProjectSchema[];
  pastLabels: string[];
  future: ProjectSchema[];
  futureLabels: string[];
}

export interface SavedProjectEntry {
  id: string;
  project: ProjectSchema;
}

export interface HistorySnapshot {
  project: ProjectSchema;
  label: string;
}

interface StoreState {
  activeProjectId: string;
  savedProjects: SavedProjectEntry[];
  historyByProjectId: Record<string, ProjectHistoryBucket>;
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
  | { type: 'UPDATE_SEO_META'; patch: { faviconUrl?: string; ogImageUrl?: string } }
  | { type: 'GROUP_LAYERS'; pageId: string; layerIds: string[] }
  | { type: 'UNGROUP_LAYERS'; pageId: string; layerIds: string[] }
  | { type: 'PASTE_LAYERS'; pageId: string; layers: CanvasLayer[]; offset?: number }
  | { type: 'HYDRATE_WORKSPACE'; activeProjectId: string; savedProjects: SavedProjectEntry[] }
  | { type: 'JUMP_HISTORY'; targetIndex: number }
  | { type: 'INIT_CANVAS'; pageId: string; template: ArtboardTemplateKey }
  | { type: 'SYNC_CANVAS_FROM_PAGE'; pageId: string }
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
  | { type: 'SWITCH_PROJECT'; projectId: string }
  | { type: 'CREATE_PROJECT'; name?: string; project?: ProjectSchema; starter?: 'demo' | 'blank' }
  | { type: 'DUPLICATE_PROJECT'; projectId: string }
  | { type: 'DELETE_PROJECT'; projectId: string }
  | { type: 'RENAME_SAVED_PROJECT'; projectId: string; name: string }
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

function createBlankProject(name = 'เว็บไซต์ใหม่'): ProjectSchema {
  const home = createPageFromTemplate('landing', 'หน้าแรก', 'index', { x: 80, y: 120 });
  const nav = home.sections.find((s) => s.type === 'navbar');
  const hero = home.sections.find((s) => s.type === 'hero');
  const ft = home.sections.find((s) => s.type === 'footer');
  const trimmedName = name.trim() || 'เว็บไซต์ใหม่';
  const sections: Section[] = [];
  if (nav && nav.type === 'navbar') {
    sections.push({
      ...nav,
      brand: trimmedName,
      links: [{ id: createId('lnk'), label: 'หน้าแรก', targetPageId: home.id }],
    });
  }
  if (hero && hero.type === 'hero') {
    sections.push({
      ...hero,
      eyebrow: trimmedName,
      heading: `ยินดีต้อนรับสู่ ${trimmedName}`,
      subheading: 'เริ่มปรับแต่งข้อความ รูปภาพ ปุ่มลิงก์ หรือเปิดสตูดิโออิสระเพื่อออกแบบได้ทันที',
    });
  }
  if (ft && ft.type === 'footer') {
    sections.push({
      ...ft,
      brand: trimmedName,
      copyright: `© 2026 ${trimmedName}. สงวนลิขสิทธิ์`,
      links: [{ id: createId('lnk'), label: 'หน้าแรก', targetPageId: home.id }],
    });
  }
  const page: PageData = {
    ...home,
    slug: 'index',
    isHome: true,
    sections,
  };
  return {
    version: 1,
    name: trimmedName,
    theme: { ...THEME_PRESETS[0].tokens },
    pages: [page],
    notes: [],
    updatedAt: new Date().toISOString(),
  };
}

function buildSelectedForProject(
  id: string,
  project: ProjectSchema,
  savedProjects: SavedProjectEntry[],
  historyByProjectId: Record<string, ProjectHistoryBucket> = {},
): StoreState {
  const firstPage = project.pages[0];
  const bucket = historyByProjectId[id] ?? {
    past: [],
    pastLabels: [],
    future: [],
    futureLabels: [],
  };
  return {
    activeProjectId: id,
    savedProjects,
    historyByProjectId,
    project,
    past: bucket.past,
    pastLabels: bucket.pastLabels,
    future: bucket.future,
    futureLabels: bucket.futureLabels,
    selectedPageId: firstPage?.id ?? '',
    selectedSectionId: firstPage?.sections[0]?.id ?? null,
    selectedLayerId: firstPage?.canvas?.layers[firstPage.canvas.layers.length - 1]?.id ?? null,
    selectedLayerIds: [],
  };
}

function innerReducer(state: StoreState, action: Action): StoreState {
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

    case 'UPDATE_SEO_META':
      return pushHistory(
        state,
        { ...state.project, ...action.patch },
        'แก้ไข Favicon / OG Image',
      );

    case 'GROUP_LAYERS': {
      const uniqueIds = Array.from(new Set(action.layerIds));
      if (uniqueIds.length < 2) return state;
      const gid = createId('grp');
      const idSet = new Set(uniqueIds);
      const pages = state.project.pages.map((p) => {
        if (p.id !== action.pageId || !p.canvas) return p;
        return {
          ...p,
          canvas: {
            ...p.canvas,
            layers: p.canvas.layers.map((l) => (idSet.has(l.id) ? { ...l, groupId: gid } : l)),
          },
        };
      });
      return pushHistory(state, { ...state.project, pages }, 'จัดกลุ่ม Layer');
    }

    case 'UNGROUP_LAYERS': {
      const targetPage = state.project.pages.find((p) => p.id === action.pageId);
      if (!targetPage?.canvas) return state;
      const selectedGroupIds = new Set(
        targetPage.canvas.layers
          .filter((l) => action.layerIds.includes(l.id) && l.groupId)
          .map((l) => l.groupId!),
      );
      if (selectedGroupIds.size === 0) return state;
      const pages = state.project.pages.map((p) => {
        if (p.id !== action.pageId || !p.canvas) return p;
        return {
          ...p,
          canvas: {
            ...p.canvas,
            layers: p.canvas.layers.map((l) =>
              l.groupId && selectedGroupIds.has(l.groupId) ? { ...l, groupId: undefined } : l,
            ),
          },
        };
      });
      return pushHistory(state, { ...state.project, pages }, 'ยกเลิกกลุ่ม Layer');
    }

    case 'PASTE_LAYERS': {
      if (action.layers.length === 0) return state;
      const shift = action.offset ?? 24;
      const groupRemap = new Map<string, string>();
      const clonedLayers = action.layers.map((raw) => {
        const clone = cloneLayerShallow(raw);
        let nextGroupId: string | undefined;
        if (clone.groupId) {
          if (!groupRemap.has(clone.groupId)) {
            groupRemap.set(clone.groupId, createId('grp'));
          }
          nextGroupId = groupRemap.get(clone.groupId);
        }
        return {
          ...clone,
          id: createId('lyr'),
          x: Math.round(clone.x + shift),
          y: Math.round(clone.y + shift),
          groupId: nextGroupId,
          // Keep internal link only if target page exists in destination project
          targetPageId:
            clone.targetPageId && state.project.pages.some((p) => p.id === clone.targetPageId)
              ? clone.targetPageId
              : undefined,
        };
      });
      const pages = state.project.pages.map((p) => {
        if (p.id !== action.pageId) return p;
        const current = p.canvas ?? createEmptyArtboard(state.project.theme.primary);
        return {
          ...p,
          canvas: {
            ...current,
            enabled: true,
            layers: [...current.layers, ...clonedLayers],
          },
        };
      });
      const next = pushHistory(state, { ...state.project, pages }, 'วาง Layer');
      const pastedIds = clonedLayers.map((l) => l.id);
      return {
        ...next,
        selectedLayerIds: pastedIds,
        selectedLayerId: pastedIds[pastedIds.length - 1] ?? null,
      };
    }

    case 'HYDRATE_WORKSPACE': {
      const active =
        action.savedProjects.find((e) => e.id === action.activeProjectId) ??
        action.savedProjects[0];
      if (!active) return state;
      return buildSelectedForProject(active.id, active.project, action.savedProjects);
    }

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
        ...state,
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

    case 'SYNC_CANVAS_FROM_PAGE': {
      const targetPage = state.project.pages.find((p) => p.id === action.pageId);
      if (!targetPage) return state;
      const artboard = createArtboardFromPage(targetPage, state.project.theme);
      const pages = state.project.pages.map((p) =>
        p.id === action.pageId ? { ...p, canvas: artboard } : p,
      );
      const next = pushHistory(state, { ...state.project, pages }, 'ดึงดีไซน์จากหน้าเว็บเข้าสตูดิโอ');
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
        const { id: _origId, ...cloneData } = cloneLayerShallow(orig);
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
        ...state,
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

    case 'SWITCH_PROJECT': {
      if (action.projectId === state.activeProjectId) return state;
      const flushed = state.savedProjects.map((entry) =>
        entry.id === state.activeProjectId ? { ...entry, project: state.project } : entry,
      );
      const nextHistory: Record<string, ProjectHistoryBucket> = {
        ...state.historyByProjectId,
        [state.activeProjectId]: {
          past: state.past,
          pastLabels: state.pastLabels,
          future: state.future,
          futureLabels: state.futureLabels,
        },
      };
      const target = flushed.find((entry) => entry.id === action.projectId);
      if (!target) return state;
      return buildSelectedForProject(target.id, target.project, flushed, nextHistory);
    }

    case 'CREATE_PROJECT': {
      const flushed = state.savedProjects.map((entry) =>
        entry.id === state.activeProjectId ? { ...entry, project: state.project } : entry,
      );
      const nextHistory: Record<string, ProjectHistoryBucket> = {
        ...state.historyByProjectId,
        [state.activeProjectId]: {
          past: state.past,
          pastLabels: state.pastLabels,
          future: state.future,
          futureLabels: state.futureLabels,
        },
      };
      const newProject = stamp(
        action.project
          ? action.project
          : action.starter === 'demo'
            ? {
                ...createStarterProject(),
                name: action.name?.trim() || `เว็บไซต์ตัวอย่าง #${flushed.length + 1}`,
              }
            : createBlankProject(action.name?.trim() || `เว็บไซต์ใหม่ #${flushed.length + 1}`),
      );
      const newId = createId('proj');
      const nextSaved = [{ id: newId, project: newProject }, ...flushed];
      return buildSelectedForProject(newId, newProject, nextSaved, nextHistory);
    }

    case 'DUPLICATE_PROJECT': {
      const flushed = state.savedProjects.map((entry) =>
        entry.id === state.activeProjectId ? { ...entry, project: state.project } : entry,
      );
      const nextHistory: Record<string, ProjectHistoryBucket> = {
        ...state.historyByProjectId,
        [state.activeProjectId]: {
          past: state.past,
          pastLabels: state.pastLabels,
          future: state.future,
          futureLabels: state.futureLabels,
        },
      };
      const source = flushed.find((entry) => entry.id === action.projectId);
      if (!source) return state;
      const cloned = stamp({
        ...cloneProjectKeepingMediaRefs(source.project),
        name: `${source.project.name} (สำเนา)`,
      });
      const newId = createId('proj');
      const nextSaved = [{ id: newId, project: cloned }, ...flushed];
      return buildSelectedForProject(newId, cloned, nextSaved, nextHistory);
    }

    case 'DELETE_PROJECT': {
      if (state.savedProjects.length <= 1) return state;
      const nextSaved = state.savedProjects.filter((entry) => entry.id !== action.projectId);
      if (nextSaved.length === state.savedProjects.length) return state;
      const nextHistory = { ...state.historyByProjectId };
      delete nextHistory[action.projectId];
      if (action.projectId !== state.activeProjectId) {
        return { ...state, savedProjects: nextSaved, historyByProjectId: nextHistory };
      }
      const nextActive = nextSaved[0];
      return buildSelectedForProject(nextActive.id, nextActive.project, nextSaved, nextHistory);
    }

    case 'RENAME_SAVED_PROJECT': {
      const trimmed = action.name.trim();
      if (!trimmed) return state;
      const savedProjects = state.savedProjects.map((entry) =>
        entry.id === action.projectId
          ? { ...entry, project: stamp({ ...entry.project, name: trimmed }) }
          : entry,
      );
      if (action.projectId === state.activeProjectId) {
        return {
          ...state,
          savedProjects,
          project: stamp({ ...state.project, name: trimmed }),
        };
      }
      return { ...state, savedProjects };
    }

    case 'RESET_DEMO': {
      const demo = createStarterProject();
      return {
        ...state,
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
        ...state,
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
        ...state,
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

function reducer(state: StoreState, action: Action): StoreState {
  const next = innerReducer(state, action);
  if (next === state) return state;
  if (
    action.type === 'SWITCH_PROJECT' ||
    action.type === 'CREATE_PROJECT' ||
    action.type === 'DUPLICATE_PROJECT' ||
    action.type === 'DELETE_PROJECT' ||
    action.type === 'RENAME_SAVED_PROJECT' ||
    action.type === 'HYDRATE_WORKSPACE'
  ) {
    return next;
  }
  if (next.project === state.project) return next;
  const savedProjects = next.savedProjects.map((entry) =>
    entry.id === next.activeProjectId ? { ...entry, project: next.project } : entry,
  );
  return { ...next, savedProjects };
}

export { reducer as projectStoreReducer, createBlankProject, buildSelectedForProject };
export type { StoreState, Action };

function cloneLayerShallow(layer: CanvasLayer): CanvasLayer {
  return {
    ...layer,
    filters: { ...layer.filters },
    shadow: { ...layer.shadow },
    pathPoints: layer.pathPoints.map((pt) => ({ ...pt })),
  };
}

function cloneProjectKeepingMediaRefs(project: ProjectSchema): ProjectSchema {
  return {
    ...project,
    theme: { ...project.theme },
    notes: project.notes?.map((n) => ({ ...n, position: { ...n.position } })),
    pages: project.pages.map((p) => ({
      ...p,
      position: { ...p.position },
      sections: p.sections.map((s) => JSON.parse(JSON.stringify(s)) as Section),
      canvas: p.canvas
        ? { ...p.canvas, layers: p.canvas.layers.map(cloneLayerShallow) }
        : undefined,
    })),
  };
}

function isValidProject(candidate: unknown): candidate is ProjectSchema {
  if (!candidate || typeof candidate !== 'object') return false;
  const p = candidate as ProjectSchema;
  return Boolean(Array.isArray(p.pages) && p.pages.length > 0 && p.theme);
}

function loadInitialState(): StoreState {
  try {
    const rawList = localStorage.getItem(PROJECTS_STORAGE_KEY);
    if (rawList) {
      const parsed = JSON.parse(rawList) as {
        activeProjectId?: string;
        projects?: SavedProjectEntry[];
      };
      const validList = Array.isArray(parsed?.projects)
        ? parsed.projects.filter(
            (e): e is SavedProjectEntry =>
              Boolean(e && typeof e.id === 'string' && isValidProject(e.project)),
          )
        : [];
      if (validList.length > 0) {
        const active =
          validList.find((e) => e.id === parsed.activeProjectId) ?? validList[0];
        return buildSelectedForProject(active.id, active.project, validList);
      }
    }

    // Seamless migration from single-project v1 storage
    const rawLegacy = localStorage.getItem(STORAGE_KEY);
    if (rawLegacy) {
      const parsed = JSON.parse(rawLegacy) as unknown;
      if (isValidProject(parsed)) {
        const id = createId('proj');
        return buildSelectedForProject(id, parsed, [{ id, project: parsed }]);
      }
    }
  } catch {
    // Ignore invalid localStorage content
  }

  const starter = createStarterProject();
  const id = createId('proj');
  return buildSelectedForProject(id, starter, [{ id, project: starter }]);
}

export type SaveStatus = 'saved' | 'saving' | 'error';

interface ProjectContextValue {
  activeProjectId: string;
  savedProjects: SavedProjectEntry[];
  project: ProjectSchema;
  selectedPage: PageData | undefined;
  selectedSection: Section | undefined;
  selectedLayer: CanvasLayer | undefined;
  selectedLayerIds: string[];
  copiedLayers: CanvasLayer[];
  setCopiedLayers: (layers: CanvasLayer[]) => void;
  saveStatus: SaveStatus;
  saveError: string | null;
  canUndo: boolean;
  canRedo: boolean;
  historyLabels: Array<{ index: number; label: string; isCurrent: boolean }>;
  dispatch: React.Dispatch<Action>;
}

const ProjectContext = createContext<ProjectContextValue | null>(null);

export function ProjectProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadInitialState);
  const [copiedLayers, setCopiedLayers] = useState<CanvasLayer[]>([]);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');
  const [saveError, setSaveError] = useState<string | null>(null);
  const hasMutatedRef = useRef(false);
  const isFirstSaveRef = useRef(true);

  // Hydrate larger workspace from IndexedDB on mount if present & newer than localStorage
  useEffect(() => {
    let cancelled = false;
    void loadWorkspaceFromIdb().then((stored) => {
      if (cancelled || !stored || hasMutatedRef.current) return;
      const validList = stored.projects.filter(
        (e): e is SavedProjectEntry =>
          Boolean(e && typeof e.id === 'string' && isValidProject(e.project)),
      );
      if (validList.length === 0) return;
      const rawMeta = localStorage.getItem(PROJECTS_META_KEY);
      const rawLocal = localStorage.getItem(PROJECTS_STORAGE_KEY);
      const localUpdatedAt = (() => {
        for (const raw of [rawMeta, rawLocal]) {
          if (!raw) continue;
          try {
            const parsed = JSON.parse(raw) as { updatedAt?: string };
            const ts = Date.parse(parsed.updatedAt ?? '') || 0;
            if (ts > 0) return ts;
          } catch {
            // ignore
          }
        }
        return 0;
      })();
      const idbUpdatedAt = Date.parse(stored.updatedAt ?? '') || 0;
      const latestProjectIdb = Math.max(
        0,
        ...validList.map((e) => Date.parse(e.project.updatedAt) || 0),
      );
      const latestProjectLocal = Math.max(
        0,
        ...state.savedProjects.map((e) => Date.parse(e.project.updatedAt) || 0),
      );
      const shouldHydrate =
        idbUpdatedAt > 0 && localUpdatedAt > 0
          ? idbUpdatedAt >= localUpdatedAt
          : latestProjectIdb > latestProjectLocal;
      if (shouldHydrate) {
        dispatch({
          type: 'HYDRATE_WORKSPACE',
          activeProjectId: stored.activeProjectId,
          savedProjects: validList,
        });
      }
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist to IndexedDB (primary, high quota) + localStorage fallback
  useEffect(() => {
    if (isFirstSaveRef.current) {
      isFirstSaveRef.current = false;
      return;
    }
    hasMutatedRef.current = true;
    setSaveStatus('saving');
    setSaveError(null);

    const timer = window.setTimeout(() => {
      void (async () => {
        const workspaceUpdatedAt = new Date().toISOString();
        const payload = {
          activeProjectId: state.activeProjectId,
          projects: state.savedProjects,
          updatedAt: workspaceUpdatedAt,
        };
        let savedToIdb = false;
        try {
          await saveWorkspaceToIdb(payload);
          savedToIdb = true;
        } catch {
          savedToIdb = false;
        }

        let savedToLocal = false;
        if (savedToIdb) {
          // Skip heavy multi-MB JSON.stringify into localStorage when IndexedDB succeeded
          try {
            localStorage.setItem(
              PROJECTS_META_KEY,
              JSON.stringify({
                activeProjectId: state.activeProjectId,
                updatedAt: workspaceUpdatedAt,
                count: state.savedProjects.length,
              }),
            );
          } catch {
            // ignore meta write errors
          }
        } else {
          try {
            localStorage.setItem(
              PROJECTS_STORAGE_KEY,
              JSON.stringify({
                activeProjectId: state.activeProjectId,
                projects: state.savedProjects,
                updatedAt: workspaceUpdatedAt,
              }),
            );
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state.project));
            savedToLocal = true;
          } catch {
            savedToLocal = false;
          }
        }

        if (savedToIdb || savedToLocal) {
          setSaveStatus('saved');
          setSaveError(null);
        } else {
          setSaveStatus('error');
          setSaveError('พื้นที่จัดเก็บเบราว์เซอร์เต็ม แนะนำให้ดาวน์โหลด .json สำรองไว้ครับ');
        }
      })();
    }, 300);
    return () => window.clearTimeout(timer);
  }, [state.activeProjectId, state.savedProjects, state.project]);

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
      activeProjectId: state.activeProjectId,
      savedProjects: state.savedProjects,
      project: state.project,
      selectedPage,
      selectedSection,
      selectedLayer,
      selectedLayerIds: state.selectedLayerIds,
      copiedLayers,
      setCopiedLayers,
      saveStatus,
      saveError,
      canUndo: state.past.length > 0,
      canRedo: state.future.length > 0,
      historyLabels,
      dispatch,
    };
  }, [copiedLayers, saveError, saveStatus, state]);

  return createElement(ProjectContext.Provider, { value }, children);
}

export function useProjectStore(): ProjectContextValue {
  const ctx = useContext(ProjectContext);
  if (!ctx) {
    throw new Error('useProjectStore must be used inside ProjectProvider');
  }
  return ctx;
}
