import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Link2,
  Monitor,
  Paintbrush,
  Palette,
  Plus,
  RectangleHorizontal,
  Redo2,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Square,
  Tablet,
  Trash2,
  Type,
  Undo2,
} from 'lucide-react';
import { GOOGLE_FONTS_LINK } from '../../data/themePresets';
import { generateStylesCss, renderArtboardHtml, renderSectionHtml } from '../../lib/generator';
import { escapeHtml, getPageFilename } from '../../lib/slug';
import { useProjectStore } from '../../store/useProjectStore';
import type { SectionType } from '../../types/schema';
import { ContextMenu, type ContextMenuItem } from '../ui/ContextMenu';
import type { InspectorTab } from './InspectorPanel';

type Viewport = 'desktop' | 'tablet' | 'mobile';

const VIEWPORT_WIDTH: Record<Viewport, string> = {
  desktop: '100%',
  tablet: '768px',
  mobile: '390px',
};

const SECTION_LABELS: Record<SectionType, string> = {
  navbar: 'Navbar',
  hero: 'Hero',
  features: 'Features',
  content: 'Split Content',
  pricing: 'Pricing',
  cta: 'CTA Banner',
  form: 'Form',
  footer: 'Footer',
};

const QUICK_INSERT_SECTIONS: SectionType[] = [
  'hero',
  'features',
  'content',
  'pricing',
  'cta',
  'form',
];

interface SectionCanvasProps {
  onOpenStudio?: (pageId?: string, layerId?: string) => void;
  onSelectInspectorTab?: (tab: InspectorTab) => void;
}

export function SectionCanvas({ onOpenStudio, onSelectInspectorTab }: SectionCanvasProps) {
  const { project, selectedPage, selectedSection, canUndo, canRedo, dispatch } = useProjectStore();
  const [viewport, setViewport] = useState<Viewport>('desktop');
  const [linkMode, setLinkMode] = useState(false);
  const [linkHint, setLinkHint] = useState<{
    pageId?: string;
    pageName?: string;
    filename?: string;
    externalUrl?: string;
  } | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    items: ContextMenuItem[];
  } | null>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const latestRef = useRef({
    project,
    selectedPage,
    canUndo,
    canRedo,
    linkMode,
    onOpenStudio,
    onSelectInspectorTab,
    dispatch,
  });
  latestRef.current = {
    project,
    selectedPage,
    canUndo,
    canRedo,
    linkMode,
    onOpenStudio,
    onSelectInspectorTab,
    dispatch,
  };

  useEffect(() => {
    setLinkHint(null);
  }, [selectedPage?.id]);

  useEffect(() => {
    iframeRef.current?.contentWindow?.postMessage(
      { type: 'fw-set-link-mode', enabled: linkMode },
      '*',
    );
    if (linkMode) setLinkHint(null);
  }, [linkMode]);

  const openExternalSafe = (rawUrl: string) => {
    const trimmed = rawUrl.trim();
    if (/^https?:\/\//i.test(trimmed)) {
      window.open(trimmed, '_blank', 'noopener,noreferrer');
    }
  };

  const openCanvasMenu = (clientX: number, clientY: number) => {
    const {
      selectedPage: page,
      canUndo: undoOk,
      canRedo: redoOk,
      onOpenStudio: openStudio,
      onSelectInspectorTab: setTab,
      dispatch: disp,
    } = latestRef.current;
    if (!page) return;
    const hasArtboard = Boolean(page.canvas && page.canvas.layers.length > 0);
    const items: ContextMenuItem[] = [
      { id: 'hdr-page', header: `หน้า: ${page.name}` },
      ...QUICK_INSERT_SECTIONS.map((t) => ({
        id: `add-${t}`,
        label: `เพิ่ม ${SECTION_LABELS[t]}`,
        icon: <Plus className="h-3.5 w-3.5" />,
        onSelect: () => {
          disp({ type: 'ADD_SECTION', pageId: page.id, sectionType: t });
          setTab?.('section');
        },
      })),
      { id: 'div-studio', divider: true },
      { id: 'hdr-studio', header: 'สตูดิโออิสระ' },
      {
        id: 'open-studio',
        label: hasArtboard ? 'แก้ไข Artboard ในสตูดิโออิสระ' : 'เปิดหน้านี้ในสตูดิโออิสระ',
        icon: <Paintbrush className="h-3.5 w-3.5" />,
        onSelect: () => openStudio?.(page.id),
      },
      ...(page.canvas
        ? [
            {
              id: 'toggle-artboard',
              label: page.canvas.enabled ? 'ซ่อน Artboard จากหน้าเว็บ' : 'แสดง Artboard บนหน้าเว็บ',
              icon: page.canvas.enabled ? (
                <EyeOff className="h-3.5 w-3.5" />
              ) : (
                <Eye className="h-3.5 w-3.5" />
              ),
              onSelect: () =>
                disp({
                  type: 'UPDATE_CANVAS',
                  pageId: page.id,
                  patch: { enabled: !page.canvas?.enabled },
                }),
            },
          ]
        : [
            {
              id: 'create-artboard',
              label: 'สร้าง Artboard สำเร็จรูป (Poster)',
              icon: <Sparkles className="h-3.5 w-3.5" />,
              onSelect: () => {
                disp({ type: 'INIT_CANVAS', pageId: page.id, template: 'poster' });
                setTab?.('studio');
              },
            },
          ]),
      { id: 'div-tabs', divider: true },
      {
        id: 'tab-page',
        label: 'ตั้งค่าหน้าเว็บ / SEO',
        icon: <FileText className="h-3.5 w-3.5" />,
        onSelect: () => setTab?.('page'),
      },
      {
        id: 'tab-theme',
        label: 'ปรับแต่ง Theme & สี',
        icon: <Palette className="h-3.5 w-3.5" />,
        onSelect: () => setTab?.('theme'),
      },
      { id: 'div-vp', divider: true },
      { id: 'hdr-vp', header: 'ขนาดมุมมอง' },
      {
        id: 'vp-desktop',
        label: 'Desktop (เต็มจอ)',
        icon: <Monitor className="h-3.5 w-3.5" />,
        onSelect: () => setViewport('desktop'),
      },
      {
        id: 'vp-tablet',
        label: 'Tablet (768px)',
        icon: <Tablet className="h-3.5 w-3.5" />,
        onSelect: () => setViewport('tablet'),
      },
      {
        id: 'vp-mobile',
        label: 'Mobile (390px)',
        icon: <Smartphone className="h-3.5 w-3.5" />,
        onSelect: () => setViewport('mobile'),
      },
      { id: 'div-hist', divider: true },
      {
        id: 'undo',
        label: 'ย้อนกลับ (Undo)',
        icon: <Undo2 className="h-3.5 w-3.5" />,
        shortcut: 'Ctrl+Z',
        disabled: !undoOk,
        onSelect: () => disp({ type: 'UNDO' }),
      },
      {
        id: 'redo',
        label: 'ทำซ้ำ (Redo)',
        icon: <Redo2 className="h-3.5 w-3.5" />,
        shortcut: 'Ctrl+Y',
        disabled: !redoOk,
        onSelect: () => disp({ type: 'REDO' }),
      },
    ];
    setContextMenu({ x: clientX, y: clientY, items });
  };

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.source !== iframeRef.current?.contentWindow) return;
      const {
        project: proj,
        selectedPage: page,
        canUndo: undoOk,
        canRedo: redoOk,
        onOpenStudio: openStudio,
        onSelectInspectorTab: setTab,
        dispatch: disp,
      } = latestRef.current;
      const data = event.data;
      if (!data || typeof data !== 'object') return;

      if (data.type === 'fw-dismiss-menu') {
        setContextMenu(null);
        return;
      }

      if (data.type === 'fw-navigate' && typeof data.pageId === 'string') {
        setContextMenu(null);
        setLinkHint(null);
        const exists = proj.pages.some((p) => p.id === data.pageId);
        if (exists) {
          disp({ type: 'SELECT_PAGE', pageId: data.pageId });
        }
        return;
      }

      if (data.type === 'fw-open-external' && typeof data.url === 'string') {
        setContextMenu(null);
        setLinkHint(null);
        openExternalSafe(data.url);
        return;
      }

      if (data.type === 'fw-select-section' && typeof data.sectionId === 'string') {
        setContextMenu(null);
        disp({ type: 'SELECT_SECTION', sectionId: data.sectionId });
        setTab?.('section');
        if (typeof data.linkPageId === 'string') {
          const targetPage = proj.pages.find((p) => p.id === data.linkPageId);
          if (targetPage) {
            setLinkHint({
              pageId: targetPage.id,
              pageName: targetPage.name,
              filename: getPageFilename(targetPage),
            });
          } else {
            setLinkHint(null);
          }
        } else if (typeof data.linkUrl === 'string' && /^https?:\/\//i.test(data.linkUrl)) {
          setLinkHint({ externalUrl: data.linkUrl });
        } else {
          setLinkHint(null);
        }
        return;
      }

      if (data.type === 'fw-open-studio') {
        setContextMenu(null);
        setLinkHint(null);
        const layerId = typeof data.layerId === 'string' ? data.layerId : undefined;
        openStudio?.(page?.id, layerId);
        return;
      }

      if (data.type === 'fw-context-menu' && page) {
        const rect = iframeRef.current?.getBoundingClientRect();
        const x = (rect?.left ?? 0) + (typeof data.x === 'number' ? data.x : 0);
        const y = (rect?.top ?? 0) + (typeof data.y === 'number' ? data.y : 0);

        const linkTargetPage =
          typeof data.linkPageId === 'string'
            ? proj.pages.find((p) => p.id === data.linkPageId)
            : undefined;
        const linkExternalUrl =
          typeof data.linkUrl === 'string' && /^https?:\/\//i.test(data.linkUrl)
            ? data.linkUrl
            : undefined;

        const linkMenuItems: ContextMenuItem[] = [];
        if (linkTargetPage) {
          linkMenuItems.push(
            { id: 'hdr-link', header: `ลิงก์ไปยัง: ${linkTargetPage.name}` },
            {
              id: 'follow-link',
              label: `ไปที่หน้า "${linkTargetPage.name}" (${getPageFilename(linkTargetPage)})`,
              icon: <Link2 className="h-3.5 w-3.5" />,
              onSelect: () => {
                setLinkHint(null);
                disp({ type: 'SELECT_PAGE', pageId: linkTargetPage.id });
              },
            },
            {
              id: 'follow-link-studio',
              label: `เปิดหน้า "${linkTargetPage.name}" ในสตูดิโออิสระ`,
              icon: <Paintbrush className="h-3.5 w-3.5" />,
              onSelect: () => openStudio?.(linkTargetPage.id),
            },
            { id: 'div-link', divider: true },
          );
        } else if (linkExternalUrl) {
          linkMenuItems.push(
            { id: 'hdr-ext', header: 'ลิงก์ภายนอก' },
            {
              id: 'follow-ext',
              label: `เปิดลิงก์ในแท็บใหม่`,
              icon: <ExternalLink className="h-3.5 w-3.5" />,
              onSelect: () => openExternalSafe(linkExternalUrl),
            },
            { id: 'div-ext', divider: true },
          );
        }

        if (data.target === 'layer' && typeof data.layerId === 'string') {
          const layer = page.canvas?.layers.find((l) => l.id === data.layerId);
          const layerLabel = layer?.name || (typeof data.layerName === 'string' ? data.layerName : 'Layer');
          disp({ type: 'SELECT_LAYER', layerId: data.layerId });
          setTab?.('studio');
          setContextMenu({
            x,
            y,
            items: [
              ...linkMenuItems,
              { id: 'hdr-lyr', header: `Studio Layer: ${layerLabel}` },
              {
                id: 'edit-lyr',
                label: 'แก้ไข Layer นี้ในสตูดิโออิสระ',
                icon: <Paintbrush className="h-3.5 w-3.5" />,
                onSelect: () => openStudio?.(page.id, data.layerId),
              },
              {
                id: 'dup-lyr',
                label: 'ทำสำเนา Layer',
                icon: <Copy className="h-3.5 w-3.5" />,
                onSelect: () =>
                  disp({ type: 'DUPLICATE_LAYER', pageId: page.id, layerId: data.layerId }),
              },
              {
                id: 'hide-lyr',
                label: layer?.visible === false ? 'แสดง Layer นี้' : 'ซ่อน Layer นี้',
                icon:
                  layer?.visible === false ? (
                    <Eye className="h-3.5 w-3.5" />
                  ) : (
                    <EyeOff className="h-3.5 w-3.5" />
                  ),
                onSelect: () =>
                  disp({
                    type: 'UPDATE_LAYER',
                    pageId: page.id,
                    layerId: data.layerId,
                    patch: { visible: layer?.visible === false },
                  }),
              },
              {
                id: 'del-lyr',
                label: 'ลบ Layer นี้',
                icon: <Trash2 className="h-3.5 w-3.5" />,
                danger: true,
                onSelect: () =>
                  disp({ type: 'DELETE_LAYER', pageId: page.id, layerId: data.layerId }),
              },
              { id: 'div-board', divider: true },
              {
                id: 'open-board',
                label: 'เปิด Artboard ทั้งหน้าในสตูดิโอ',
                icon: <Sparkles className="h-3.5 w-3.5" />,
                onSelect: () => openStudio?.(page.id),
              },
              {
                id: 'hide-board',
                label: 'ซ่อน Artboard จากหน้าเว็บ',
                icon: <EyeOff className="h-3.5 w-3.5" />,
                onSelect: () =>
                  disp({ type: 'UPDATE_CANVAS', pageId: page.id, patch: { enabled: false } }),
              },
              { id: 'div-hist', divider: true },
              {
                id: 'undo',
                label: 'ย้อนกลับ (Undo)',
                icon: <Undo2 className="h-3.5 w-3.5" />,
                shortcut: 'Ctrl+Z',
                disabled: !undoOk,
                onSelect: () => disp({ type: 'UNDO' }),
              },
              {
                id: 'redo',
                label: 'ทำซ้ำ (Redo)',
                icon: <Redo2 className="h-3.5 w-3.5" />,
                shortcut: 'Ctrl+Y',
                disabled: !redoOk,
                onSelect: () => disp({ type: 'REDO' }),
              },
            ],
          });
          return;
        }

        if (data.target === 'artboard') {
          const visibleCount = page.canvas?.layers.filter((l) => l.visible).length ?? 0;
          setTab?.('studio');
          setContextMenu({
            x,
            y,
            items: [
              { id: 'hdr-board', header: `สตูดิโออิสระ (${visibleCount} Layers)` },
              {
                id: 'open-studio',
                label: 'เปิดแก้ไขในสตูดิโออิสระ',
                icon: <Paintbrush className="h-3.5 w-3.5" />,
                onSelect: () => openStudio?.(page.id),
              },
              { id: 'div-add', divider: true },
              { id: 'hdr-add', header: 'เพิ่มด่วนลง Artboard' },
              {
                id: 'add-text',
                label: 'เพิ่มข้อความ',
                icon: <Type className="h-3.5 w-3.5" />,
                onSelect: () =>
                  disp({ type: 'ADD_LAYER', pageId: page.id, layerType: 'text' }),
              },
              {
                id: 'add-rect',
                label: 'เพิ่มสี่เหลี่ยม',
                icon: <Square className="h-3.5 w-3.5" />,
                onSelect: () =>
                  disp({ type: 'ADD_LAYER', pageId: page.id, layerType: 'rect' }),
              },
              {
                id: 'add-btn',
                label: 'เพิ่มปุ่มลิงก์',
                icon: <RectangleHorizontal className="h-3.5 w-3.5" />,
                onSelect: () =>
                  disp({ type: 'ADD_LAYER', pageId: page.id, layerType: 'button' }),
              },
              {
                id: 'add-sticker',
                label: 'เพิ่มสติกเกอร์',
                icon: <Sparkles className="h-3.5 w-3.5" />,
                onSelect: () =>
                  disp({ type: 'ADD_LAYER', pageId: page.id, layerType: 'sticker' }),
              },
              { id: 'div-vis', divider: true },
              {
                id: 'hide-board',
                label: 'ซ่อน Artboard จากหน้าเว็บ',
                icon: <EyeOff className="h-3.5 w-3.5" />,
                onSelect: () =>
                  disp({ type: 'UPDATE_CANVAS', pageId: page.id, patch: { enabled: false } }),
              },
              { id: 'div-hist', divider: true },
              {
                id: 'undo',
                label: 'ย้อนกลับ (Undo)',
                icon: <Undo2 className="h-3.5 w-3.5" />,
                shortcut: 'Ctrl+Z',
                disabled: !undoOk,
                onSelect: () => disp({ type: 'UNDO' }),
              },
              {
                id: 'redo',
                label: 'ทำซ้ำ (Redo)',
                icon: <Redo2 className="h-3.5 w-3.5" />,
                shortcut: 'Ctrl+Y',
                disabled: !redoOk,
                onSelect: () => disp({ type: 'REDO' }),
              },
            ],
          });
          return;
        }

        if (data.target === 'section' && typeof data.sectionId === 'string') {
          const secIdx = page.sections.findIndex((s) => s.id === data.sectionId);
          const sec = secIdx !== -1 ? page.sections[secIdx] : undefined;
          if (!sec) {
            openCanvasMenu(x, y);
            return;
          }
          disp({ type: 'SELECT_SECTION', sectionId: sec.id });
          setTab?.('section');
          setContextMenu({
            x,
            y,
            items: [
              ...linkMenuItems,
              { id: 'hdr-sec', header: `Section: ${SECTION_LABELS[sec.type]}` },
              {
                id: 'edit-sec',
                label: 'แก้ไขรายละเอียด Section',
                icon: <SlidersHorizontal className="h-3.5 w-3.5" />,
                onSelect: () => setTab?.('section'),
              },
              {
                id: 'move-up',
                label: 'เลื่อนขึ้น',
                icon: <ArrowUp className="h-3.5 w-3.5" />,
                disabled: secIdx <= 0,
                onSelect: () =>
                  disp({
                    type: 'REORDER_SECTIONS',
                    pageId: page.id,
                    fromIndex: secIdx,
                    toIndex: secIdx - 1,
                  }),
              },
              {
                id: 'move-down',
                label: 'เลื่อนลง',
                icon: <ArrowDown className="h-3.5 w-3.5" />,
                disabled: secIdx >= page.sections.length - 1,
                onSelect: () =>
                  disp({
                    type: 'REORDER_SECTIONS',
                    pageId: page.id,
                    fromIndex: secIdx,
                    toIndex: secIdx + 1,
                  }),
              },
              {
                id: 'dup-sec',
                label: 'ทำสำเนา Section',
                icon: <Copy className="h-3.5 w-3.5" />,
                onSelect: () =>
                  disp({
                    type: 'DUPLICATE_SECTION',
                    pageId: page.id,
                    sectionId: sec.id,
                  }),
              },
              { id: 'div-ins', divider: true },
              { id: 'hdr-ins', header: 'แทรกบล็อกด้านล่าง' },
              ...QUICK_INSERT_SECTIONS.map((t) => ({
                id: `ins-${t}`,
                label: `+ ${SECTION_LABELS[t]}`,
                onSelect: () => {
                  disp({
                    type: 'ADD_SECTION',
                    pageId: page.id,
                    sectionType: t,
                    index: secIdx + 1,
                  });
                  setTab?.('section');
                },
              })),
              { id: 'div-studio', divider: true },
              {
                id: 'open-studio',
                label: 'เปิดหน้านี้ในสตูดิโออิสระ',
                icon: <Paintbrush className="h-3.5 w-3.5" />,
                onSelect: () => openStudio?.(page.id),
              },
              {
                id: 'studio-tab',
                label: 'จัดการ Artboard (แถบขวา)',
                icon: <Sparkles className="h-3.5 w-3.5" />,
                onSelect: () => setTab?.('studio'),
              },
              { id: 'div-hist', divider: true },
              {
                id: 'undo',
                label: 'ย้อนกลับ (Undo)',
                icon: <Undo2 className="h-3.5 w-3.5" />,
                shortcut: 'Ctrl+Z',
                disabled: !undoOk,
                onSelect: () => disp({ type: 'UNDO' }),
              },
              {
                id: 'redo',
                label: 'ทำซ้ำ (Redo)',
                icon: <Redo2 className="h-3.5 w-3.5" />,
                shortcut: 'Ctrl+Y',
                disabled: !redoOk,
                onSelect: () => disp({ type: 'REDO' }),
              },
              { id: 'div-del', divider: true },
              {
                id: 'del-sec',
                label: 'ลบ Section นี้',
                icon: <Trash2 className="h-3.5 w-3.5" />,
                danger: true,
                onSelect: () =>
                  disp({
                    type: 'DELETE_SECTION',
                    pageId: page.id,
                    sectionId: sec.id,
                  }),
              },
            ],
          });
          return;
        }

        openCanvasMenu(x, y);
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const srcDoc = useMemo(() => {
    if (!selectedPage) return '';
    const safeCustomCss = project.customCss?.trim()
      ? `\n/* Custom CSS */\n${project.customCss.replace(/<\/style/gi, '<\\/style')}\n`
      : '';
    const css = `${generateStylesCss(project.theme)}${safeCustomCss}`;

    const renderSlot = (section: (typeof selectedPage.sections)[number]) => {
      const isSelected = selectedSection?.id === section.id;
      const inner = renderSectionHtml(section, project.pages, { mode: 'preview' }, selectedPage.id);
      return `<div class="fw-canvas-slot${isSelected ? ' is-selected' : ''}" data-section-id="${escapeHtml(section.id)}" data-section-label="${escapeHtml(section.type.toUpperCase())}">${inner}</div>`;
    };

    const navSections = selectedPage.sections.filter((s) => s.type === 'navbar');
    const footerSections = selectedPage.sections.filter((s) => s.type === 'footer');
    const rawArtboard = renderArtboardHtml(selectedPage.canvas, project.pages, {
      mode: 'preview',
      markLayerIds: true,
    });
    const placement = selectedPage.canvas?.placement ?? 'top';
    const artboardSlot = rawArtboard
      ? `<div class="fw-artboard-slot" data-open-studio="true" data-studio-label="สตูดิโออิสระ (${selectedPage.canvas?.layers.filter((l) => l.visible).length ?? 0} Layers) — คลิกเพื่อแก้ไข / คลิกขวาเลือกคำสั่ง">${rawArtboard}</div>`
      : '';
    const mainSections = selectedPage.sections.filter(
      (s) =>
        s.type !== 'navbar' &&
        s.type !== 'footer' &&
        !(Boolean(rawArtboard) && placement === 'replace-hero' && s.type === 'hero'),
    );

    const navHtml = navSections.map(renderSlot).join('\n');
    const mainHtml = mainSections.map(renderSlot).join('\n');
    const footerHtml = footerSections.map(renderSlot).join('\n');
    const combinedHtml = (
      placement === 'bottom'
        ? [navHtml, mainHtml, artboardSlot, footerHtml]
        : [navHtml, artboardSlot, mainHtml, footerHtml]
    )
      .filter(Boolean)
      .join('\n');

    const emptyState =
      !combinedHtml
        ? `<div style="padding:120px 24px;text-align:center;color:#64748b;font-family:system-ui,sans-serif;">
            <h2 style="margin:0 0 8px;">หน้านี้ยังไม่มี Section</h2>
            <p style="margin:0;">คลิกขวาที่นี่ หรือเลือกบล็อกจากแถบด้านซ้าย และสามารถเปิดสตูดิโออิสระเพื่อเริ่มออกแบบได้เลย</p>
           </div>`
        : '';

    return `<!doctype html>
<html lang="th">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="${GOOGLE_FONTS_LINK}" rel="stylesheet" />
    <style>
      ${css}
      .fw-canvas-slot,
      .fw-artboard-slot {
        position: relative;
        cursor: pointer;
        outline: 2px solid transparent;
        outline-offset: -2px;
        transition: outline-color 0.14s ease;
      }
      .fw-canvas-slot:hover {
        outline-color: rgba(79, 70, 229, 0.45);
      }
      .fw-canvas-slot.is-selected {
        outline: 2px solid #4f46e5;
      }
      .fw-artboard-slot {
        isolation: isolate;
      }
      .fw-artboard-slot:hover {
        outline: 3px solid rgba(168, 85, 247, 0.85);
      }
      .fw-artboard-slot [data-layer-id]:hover {
        outline: 2px dashed rgba(124, 58, 237, 0.9);
        outline-offset: 2px;
      }
      body[data-fw-link-mode="true"] .fw-canvas-slot:hover,
      body[data-fw-link-mode="true"] .fw-canvas-slot.is-selected,
      body[data-fw-link-mode="true"] .fw-artboard-slot:hover {
        outline-color: transparent;
      }
      body[data-fw-link-mode="true"] .fw-canvas-slot::before,
      body[data-fw-link-mode="true"] .fw-artboard-slot::before {
        opacity: 0 !important;
      }
      body[data-fw-link-mode="true"] a[data-fw-page-id]:hover,
      body[data-fw-link-mode="true"] a[href^="http"]:hover {
        outline: 2px solid #10b981;
        outline-offset: 2px;
        cursor: pointer;
      }
      .fw-canvas-slot::before {
        content: attr(data-section-label);
        position: absolute;
        top: 6px;
        left: 8px;
        z-index: 60;
        padding: 2px 8px;
        border-radius: 6px;
        font-family: system-ui, sans-serif;
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 0.04em;
        background: #4f46e5;
        color: #fff;
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.12s ease;
      }
      .fw-artboard-slot::before {
        content: attr(data-studio-label);
        position: absolute;
        top: 10px;
        right: 12px;
        z-index: 65;
        padding: 5px 12px;
        border-radius: 999px;
        font-family: system-ui, sans-serif;
        font-size: 12px;
        font-weight: 700;
        background: rgba(15, 23, 42, 0.88);
        color: #fff;
        box-shadow: 0 6px 18px rgba(15, 23, 42, 0.28);
        opacity: 0.82;
        pointer-events: none;
        transition: opacity 0.14s ease, transform 0.14s ease;
      }
      .fw-artboard-slot:hover::before {
        opacity: 1;
        background: #7c3aed;
        transform: translateY(-1px);
      }
      .fw-canvas-slot:hover::before,
      .fw-canvas-slot.is-selected::before {
        opacity: 1;
      }
    </style>
  </head>
  <body>
    ${combinedHtml || emptyState}
    <script>
      window.__fwLinkMode = ${linkMode ? 'true' : 'false'};
      function applyLinkModeStyle() {
        document.body.setAttribute('data-fw-link-mode', window.__fwLinkMode ? 'true' : 'false');
      }
      applyLinkModeStyle();
      window.addEventListener('message', function (e) {
        if (e.data && e.data.type === 'fw-set-link-mode') {
          window.__fwLinkMode = Boolean(e.data.enabled);
          applyLinkModeStyle();
        }
      });
      function getLinkInfo(el) {
        var anchor = el && el.closest ? el.closest('a[data-fw-page-id], a[href]') : null;
        if (!anchor) return {};
        var pageId = anchor.getAttribute('data-fw-page-id') || undefined;
        var rawHref = anchor.getAttribute('href') || '';
        var linkUrl = !pageId && new RegExp('^https?://', 'i').test(rawHref) ? rawHref : undefined;
        return { linkPageId: pageId, linkUrl: linkUrl };
      }
      document.addEventListener('pointerdown', function (e) {
        if (e.button === 0) {
          window.parent.postMessage({ type: 'fw-dismiss-menu' }, '*');
        }
      }, true);
      document.addEventListener('scroll', function () {
        window.parent.postMessage({ type: 'fw-dismiss-menu' }, '*');
      }, true);
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
          window.parent.postMessage({ type: 'fw-dismiss-menu' }, '*');
        }
      }, true);
      document.addEventListener('click', function (e) {
        var info = getLinkInfo(e.target);
        var forceFollow = window.__fwLinkMode || e.ctrlKey || e.metaKey || e.altKey;
        if (forceFollow && info.linkPageId) {
          e.preventDefault();
          e.stopPropagation();
          window.parent.postMessage({ type: 'fw-navigate', pageId: info.linkPageId }, '*');
          return;
        }
        if (forceFollow && info.linkUrl) {
          e.preventDefault();
          e.stopPropagation();
          window.parent.postMessage({ type: 'fw-open-external', url: info.linkUrl }, '*');
          return;
        }
        var studio = e.target.closest('[data-open-studio]');
        if (studio) {
          e.preventDefault();
          e.stopPropagation();
          var layer = e.target.closest('[data-layer-id]');
          window.parent.postMessage({
            type: 'fw-open-studio',
            layerId: layer ? layer.getAttribute('data-layer-id') : undefined,
          }, '*');
          return;
        }
        var slot = e.target.closest('[data-section-id]');
        if (slot) {
          e.preventDefault();
          e.stopPropagation();
          window.parent.postMessage({
            type: 'fw-select-section',
            sectionId: slot.getAttribute('data-section-id'),
            linkPageId: info.linkPageId,
            linkUrl: info.linkUrl,
          }, '*');
        }
      }, true);
      document.addEventListener('contextmenu', function (e) {
        e.preventDefault();
        e.stopPropagation();
        var info = getLinkInfo(e.target);
        var layer = e.target.closest('[data-layer-id]');
        if (layer) {
          window.parent.postMessage({
            type: 'fw-context-menu',
            target: 'layer',
            x: e.clientX,
            y: e.clientY,
            layerId: layer.getAttribute('data-layer-id'),
            layerName: layer.getAttribute('data-layer-name') || '',
            linkPageId: info.linkPageId,
            linkUrl: info.linkUrl,
          }, '*');
          return;
        }
        var studio = e.target.closest('[data-open-studio]');
        if (studio) {
          window.parent.postMessage({
            type: 'fw-context-menu',
            target: 'artboard',
            x: e.clientX,
            y: e.clientY,
            linkPageId: info.linkPageId,
            linkUrl: info.linkUrl,
          }, '*');
          return;
        }
        var slot = e.target.closest('[data-section-id]');
        if (slot) {
          window.parent.postMessage({
            type: 'fw-context-menu',
            target: 'section',
            x: e.clientX,
            y: e.clientY,
            sectionId: slot.getAttribute('data-section-id'),
            linkPageId: info.linkPageId,
            linkUrl: info.linkUrl,
          }, '*');
          return;
        }
        window.parent.postMessage({
          type: 'fw-context-menu',
          target: 'canvas',
          x: e.clientX,
          y: e.clientY,
        }, '*');
      }, true);
      document.addEventListener('submit', function (e) {
        e.preventDefault();
        if (window.__fwLinkMode) {
          var form = e.target.closest('form');
          var targetId = form && form.getAttribute('data-fw-submit-page-id');
          if (targetId) {
            window.parent.postMessage({ type: 'fw-navigate', pageId: targetId }, '*');
          }
        }
      }, true);
    </script>
  </body>
</html>`;
  }, [project.theme, project.pages, project.customCss, selectedPage, selectedSection?.id]);

  if (!selectedPage) return null;

  const selectedIndex = selectedSection
    ? selectedPage.sections.findIndex((s) => s.id === selectedSection.id)
    : -1;

  return (
    <main className="flex min-w-0 flex-1 flex-col bg-slate-100">
      {/* Canvas Toolbar */}
      <div className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4">
        <div className="flex min-w-0 items-center gap-2 text-sm">
          <span className="truncate font-bold text-slate-950">{selectedPage.name}</span>
          <span className="rounded bg-slate-200 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
            {getPageFilename(selectedPage)}
          </span>
        </div>

        {/* Viewport Toggle + Link Mode */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-0.5 rounded-lg border border-slate-200 bg-slate-50 p-0.5">
            {(
              [
                { id: 'desktop', icon: Monitor, label: 'Desktop' },
                { id: 'tablet', icon: Tablet, label: 'Tablet' },
                { id: 'mobile', icon: Smartphone, label: 'Mobile' },
              ] as const
            ).map((vp) => (
              <button
                key={vp.id}
                type="button"
                title={vp.label}
                onClick={() => setViewport(vp.id)}
                className={`rounded-md p-1.5 transition ${
                  viewport === vp.id
                    ? 'bg-white text-indigo-600 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <vp.icon className="h-3.5 w-3.5" />
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setLinkMode((v) => !v)}
            title={
              linkMode
                ? 'กำลังอยู่ในโหมดกดลิงก์ได้จริง (คลิกเพื่อกลับไปโหมดแก้ไข)'
                : 'เปิดโหมดกดลิงก์ทดสอบข้ามหน้า (หรือใช้ Ctrl+คลิก)'
            }
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
              linkMode
                ? 'border-emerald-500 bg-emerald-500 text-white shadow-xs hover:bg-emerald-600'
                : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-700'
            }`}
          >
            <Link2 className="h-3.5 w-3.5" />
            <span className="hidden whitespace-nowrap sm:inline">
              {linkMode ? 'กดลิงก์ได้อยู่' : 'ทดสอบลิงก์'}
            </span>
          </button>
        </div>

        {/* Selected Section Quick Actions */}
        <div className="flex items-center gap-1.5">
          {onOpenStudio && (
            <button
              type="button"
              onClick={() => onOpenStudio(selectedPage.id)}
              title="เปิดหน้านี้ในสตูดิโออิสระเพื่อแต่งกราฟิก/3D/อนิเมชัน"
              className="mr-1 inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-gradient-to-r from-violet-600 to-indigo-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition hover:from-violet-500 hover:to-indigo-500"
            >
              <Paintbrush className="h-3.5 w-3.5 shrink-0" />
              <span className="whitespace-nowrap">สตูดิโออิสระ</span>
              {selectedPage.canvas?.enabled &&
                selectedPage.canvas.layers.some((l) => l.visible) && (
                  <span className="rounded bg-white/20 px-1 font-mono text-[10px]">
                    {selectedPage.canvas.layers.filter((l) => l.visible).length}
                  </span>
                )}
            </button>
          )}
          {selectedSection && selectedIndex !== -1 ? (
            <>
              <span className="mr-1 hidden rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700 uppercase lg:inline">
                {selectedSection.type}
              </span>
              <button
                type="button"
                title="เลื่อนขึ้น"
                disabled={selectedIndex <= 0}
                onClick={() =>
                  dispatch({
                    type: 'REORDER_SECTIONS',
                    pageId: selectedPage.id,
                    fromIndex: selectedIndex,
                    toIndex: selectedIndex - 1,
                  })
                }
                className="rounded-md border border-slate-200 p-1 text-slate-600 hover:bg-slate-50 disabled:opacity-35"
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                title="เลื่อนลง"
                disabled={selectedIndex >= selectedPage.sections.length - 1}
                onClick={() =>
                  dispatch({
                    type: 'REORDER_SECTIONS',
                    pageId: selectedPage.id,
                    fromIndex: selectedIndex,
                    toIndex: selectedIndex + 1,
                  })
                }
                className="rounded-md border border-slate-200 p-1 text-slate-600 hover:bg-slate-50 disabled:opacity-35"
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                title="ทำสำเนา Section"
                onClick={() =>
                  dispatch({
                    type: 'DUPLICATE_SECTION',
                    pageId: selectedPage.id,
                    sectionId: selectedSection.id,
                  })
                }
                className="rounded-md border border-slate-200 p-1 text-slate-600 hover:bg-slate-50"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                title="ลบ Section"
                onClick={() =>
                  dispatch({
                    type: 'DELETE_SECTION',
                    pageId: selectedPage.id,
                    sectionId: selectedSection.id,
                  })
                }
                className="rounded-md border border-slate-200 p-1 text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </>
          ) : (
            <span className="text-[11px] text-slate-400">คลิก Section หรือคลิกขวาเพื่อแก้ไข</span>
          )}
        </div>
      </div>

      {/* Live Preview Frame (synced 1:1 with Studio Artboard & Exported HTML) */}
      <div
        className="relative flex flex-1 justify-center overflow-auto p-4"
        onContextMenu={(e) => {
          e.preventDefault();
          openCanvasMenu(e.clientX, e.clientY);
        }}
      >
        <div
          className="h-full min-h-[520px] overflow-hidden rounded-xl border border-slate-300/80 bg-white shadow-lg transition-all duration-200"
          style={{ width: VIEWPORT_WIDTH[viewport], maxWidth: '100%' }}
        >
          <iframe
            ref={iframeRef}
            title={`Preview ${selectedPage.name}`}
            srcDoc={srcDoc}
            sandbox="allow-scripts"
            className="h-full w-full border-0 bg-white"
          />
        </div>

        {linkHint && (
          <div className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border border-slate-700 bg-slate-900/95 px-4 py-2 text-xs font-medium text-white shadow-2xl backdrop-blur-sm">
            {linkHint.pageId ? (
              <>
                <Link2 className="h-3.5 w-3.5 text-emerald-400" />
                <span>
                  ลิงก์ไปหน้า <strong>{linkHint.pageName}</strong> ({linkHint.filename})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    dispatch({ type: 'SELECT_PAGE', pageId: linkHint.pageId! });
                    setLinkHint(null);
                  }}
                  className="rounded-full bg-emerald-500 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-400"
                >
                  ไปที่หน้านั้น →
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLinkMode(true);
                    setLinkHint(null);
                  }}
                  className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-slate-100 hover:bg-white/25"
                >
                  เปิดโหมดกดลิงก์
                </button>
              </>
            ) : linkHint.externalUrl ? (
              <>
                <ExternalLink className="h-3.5 w-3.5 text-cyan-400" />
                <span className="max-w-56 truncate">{linkHint.externalUrl}</span>
                <button
                  type="button"
                  onClick={() => {
                    openExternalSafe(linkHint.externalUrl!);
                    setLinkHint(null);
                  }}
                  className="rounded-full bg-cyan-500 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-cyan-400"
                >
                  เปิดแท็บใหม่ →
                </button>
              </>
            ) : null}
            <button
              type="button"
              onClick={() => setLinkHint(null)}
              className="ml-1 rounded-full px-1.5 text-slate-400 hover:text-white"
              title="ปิด"
            >
              ×
            </button>
          </div>
        )}
      </div>

      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          items={contextMenu.items}
          onClose={() => setContextMenu(null)}
        />
      )}
    </main>
  );
}
