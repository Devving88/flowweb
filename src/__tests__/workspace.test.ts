import { describe, expect, it } from 'vitest';
import { createArtboardFromPage } from '../data/canvasCatalog';
import { createStarterProject } from '../data/starterProject';
import { computeLayerRotatedBounds } from '../lib/canvasCss';
import { extractBase64Assets, parseProjectJson } from '../lib/exportZip';
import { generatePageHtml, generateTailwindPageHtml } from '../lib/generator';
import { generateProjectFromPrompt } from '../lib/siteGenerator';
import { buildSelectedForProject, projectStoreReducer } from '../store/useProjectStore';

function makeInitialState() {
  const starter = createStarterProject();
  return buildSelectedForProject('proj-1', starter, [{ id: 'proj-1', project: starter }]);
}

describe('multi-project workspace & studio sync', () => {
  it('creates, switches, renames, duplicates, and deletes projects while keeping at least one', () => {
    let state = makeInitialState();
    expect(state.savedProjects).toHaveLength(1);

    // Guard against deleting the last remaining project
    const blocked = projectStoreReducer(state, { type: 'DELETE_PROJECT', projectId: 'proj-1' });
    expect(blocked.savedProjects).toHaveLength(1);

    // Create a second blank website
    state = projectStoreReducer(state, { type: 'CREATE_PROJECT', name: 'ร้านกาแฟ', starter: 'blank' });
    expect(state.savedProjects).toHaveLength(2);
    expect(state.project.name).toBe('ร้านกาแฟ');
    const coffeeId = state.activeProjectId;

    // Switch back to the first project
    state = projectStoreReducer(state, { type: 'SWITCH_PROJECT', projectId: 'proj-1' });
    expect(state.activeProjectId).toBe('proj-1');
    expect(state.project.name).toBe('FlowWeb Demo Site');

    // Rename the inactive coffee project
    state = projectStoreReducer(state, {
      type: 'RENAME_SAVED_PROJECT',
      projectId: coffeeId,
      name: 'Roast Coffee TH',
    });
    expect(state.savedProjects.find((p) => p.id === coffeeId)?.project.name).toBe('Roast Coffee TH');

    // Duplicate it
    state = projectStoreReducer(state, { type: 'DUPLICATE_PROJECT', projectId: coffeeId });
    expect(state.savedProjects).toHaveLength(3);
    expect(state.project.name).toBe('Roast Coffee TH (สำเนา)');

    // Delete the active duplicated project -> switches cleanly to another saved project
    const dupId = state.activeProjectId;
    state = projectStoreReducer(state, { type: 'DELETE_PROJECT', projectId: dupId });
    expect(state.savedProjects).toHaveLength(2);
    expect(state.activeProjectId).not.toBe(dupId);
  });

  it('builds a brand-matched artboard from the actual page instead of a generic purple poster', () => {
    const clinic = generateProjectFromPrompt('เว็บคลินิกทำฟัน 4 หน้า โทนเขียวสะอาด');
    const home = clinic.pages[0];
    const artboard = createArtboardFromPage(home, clinic.theme);

    const texts = artboard.layers.map((l) => l.text).join(' ');
    expect(texts).toContain('SmileCare Clinic');
    expect(texts).not.toContain('ออกแบบอิสระได้');
    expect(artboard.layers.some((l) => l.type === 'button' && l.targetPageId)).toBe(true);
  });

  it('supports grouping, ungrouping, and cross-project layer paste with link safety', () => {
    let state = makeInitialState();
    const homeId = state.selectedPageId;

    state = projectStoreReducer(state, { type: 'SYNC_CANVAS_FROM_PAGE', pageId: homeId });
    const layers = state.project.pages[0].canvas!.layers;
    expect(layers.length).toBeGreaterThanOrEqual(2);

    const pair = [layers[0].id, layers[1].id];
    state = projectStoreReducer(state, { type: 'GROUP_LAYERS', pageId: homeId, layerIds: pair });
    const grouped = state.project.pages[0].canvas!.layers.filter((l) => pair.includes(l.id));
    expect(grouped[0].groupId).toBeTruthy();
    expect(grouped[0].groupId).toBe(grouped[1].groupId);

    // Copy grouped layers + a linked button, create a new project, paste them safely
    const linkedBtn = layers.find((l) => l.type === 'button' && l.targetPageId)!;
    const toCopy = [...grouped, linkedBtn];
    state = projectStoreReducer(state, { type: 'CREATE_PROJECT', name: 'เว็บปลายทาง', starter: 'blank' });
    const destPageId = state.selectedPageId;
    state = projectStoreReducer(state, { type: 'PASTE_LAYERS', pageId: destPageId, layers: toCopy });
    const pasted = state.project.pages[0].canvas!.layers;
    expect(pasted).toHaveLength(3);
    // Group IDs are remapped cleanly and still match inside the pasted group
    expect(pasted[0].groupId).toBeTruthy();
    expect(pasted[0].groupId).not.toBe(grouped[0].groupId);
    expect(pasted[0].groupId).toBe(pasted[1].groupId);
    // Missing internal link target is cleared automatically
    expect(pasted[2].targetPageId).toBeUndefined();

    // Ungroup clears groupId
    state = projectStoreReducer(state, {
      type: 'UNGROUP_LAYERS',
      pageId: destPageId,
      layerIds: [pasted[0].id],
    });
    expect(state.project.pages[0].canvas!.layers[0].groupId).toBeUndefined();
    expect(state.project.pages[0].canvas!.layers[1].groupId).toBeUndefined();
  });

  it('respects artboard placement (replace-hero, bottom) and exports favicon / og:image', () => {
    const clinic = generateProjectFromPrompt('เว็บคลินิกทำฟัน 4 หน้า โทนเขียวสะอาด');
    clinic.faviconUrl = 'https://example.com/fav.png';
    clinic.ogImageUrl = 'https://example.com/og.png';
    const home = clinic.pages[0];

    home.canvas!.placement = 'replace-hero';
    const htmlReplaced = generatePageHtml(home, clinic, { mode: 'export' });
    expect(htmlReplaced).toContain('fw-artboard-wrap');
    expect(htmlReplaced).not.toContain('class="fw-hero');
    expect(htmlReplaced).toContain('rel="icon" href="https://example.com/fav.png"');
    expect(htmlReplaced).toContain('property="og:image" content="https://example.com/og.png"');

    home.canvas!.placement = 'bottom';
    const htmlBottom = generatePageHtml(home, clinic, { mode: 'export' });
    expect(htmlBottom.indexOf('fw-artboard-wrap')).toBeGreaterThan(htmlBottom.indexOf('class="fw-hero'));
  });

  it('extracts and deduplicates embedded base64 images into assets/ files', () => {
    const uri = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB';
    const { files, assets } = extractBase64Assets([
      { filename: 'index.html', language: 'html', content: `<img src="${uri}" /><img src="${uri}" />` },
      { filename: 'styles.css', language: 'css', content: `body { background: url(${uri}); }` },
    ]);

    expect(assets).toHaveLength(1);
    expect(assets[0].path).toBe('assets/media-1.png');
    expect(files[0].content).toBe('<img src="assets/media-1.png" /><img src="assets/media-1.png" />');
    expect(files[1].content).toContain(uri);
  });

  it('preserves notes, custom CSS/JS, favicon, and og:image when importing project JSON', () => {
    const project = createStarterProject();
    project.notes = [
      { id: 'n1', text: 'ทดสอบโน้ต', color: 'yellow', position: { x: 10, y: 20 } },
    ];
    project.customCss = '.x{color:red}';
    project.customJs = 'window.fw = true;';
    project.faviconUrl = 'https://example.com/icon.png';
    project.ogImageUrl = 'https://example.com/og.jpg';

    const loaded = parseProjectJson(JSON.stringify(project));
    expect(loaded.notes).toHaveLength(1);
    expect(loaded.notes![0].text).toBe('ทดสอบโน้ต');
    expect(loaded.customCss).toBe('.x{color:red}');
    expect(loaded.customJs).toBe('window.fw = true;');
    expect(loaded.faviconUrl).toBe('https://example.com/icon.png');
    expect(loaded.ogImageUrl).toBe('https://example.com/og.jpg');
  });

  it('matches artboard placement and SEO meta in Tailwind export mode', () => {
    const clinic = generateProjectFromPrompt('เว็บคลินิกทำฟัน 4 หน้า โทนเขียวสะอาด');
    clinic.faviconUrl = 'https://example.com/fav.png';
    clinic.ogImageUrl = 'https://example.com/og.png';
    const home = clinic.pages[0];

    home.canvas!.placement = 'replace-hero';
    const twReplaced = generateTailwindPageHtml(home, clinic);
    expect(twReplaced).toContain('fw-artboard-wrap');
    expect(twReplaced).not.toContain('class="fw-hero');
    expect(twReplaced).toContain('rel="icon" href="https://example.com/fav.png"');
    expect(twReplaced).toContain('property="og:image" content="https://example.com/og.png"');

    home.canvas!.placement = 'bottom';
    const twBottom = generateTailwindPageHtml(home, clinic);
    expect(twBottom.indexOf('class="fw-artboard-wrap"')).toBeGreaterThan(twBottom.indexOf('class="fw-hero'));
  });

  it('expands rotated layer bounds accurately for marquee selection', () => {
    const bounds = computeLayerRotatedBounds({
      x: 100,
      y: 100,
      width: 100,
      height: 100,
      rotation: 45,
    });
    expect(bounds.minX).toBeLessThan(100);
    expect(bounds.maxX).toBeGreaterThan(200);
    expect(bounds.minY).toBeLessThan(100);
    expect(bounds.maxY).toBeGreaterThan(200);
    expect(Math.round(bounds.maxX - bounds.minX)).toBe(141);
  });

  it('preserves per-project Undo/Redo history when switching between websites', () => {
    let state = makeInitialState();
    const firstId = state.activeProjectId;

    // Make an edit on project 1
    state = projectStoreReducer(state, { type: 'RENAME_PROJECT', name: 'Renamed First' });
    expect(state.project.name).toBe('Renamed First');
    expect(state.past).toHaveLength(1);

    // Create project 2 and edit it
    state = projectStoreReducer(state, { type: 'CREATE_PROJECT', name: 'Second Site', starter: 'blank' });
    const secondId = state.activeProjectId;
    expect(state.past).toHaveLength(0);
    state = projectStoreReducer(state, { type: 'RENAME_PROJECT', name: 'Second Edited' });
    expect(state.past).toHaveLength(1);

    // Switch back to project 1 -> its Undo stack is still intact!
    state = projectStoreReducer(state, { type: 'SWITCH_PROJECT', projectId: firstId });
    expect(state.project.name).toBe('Renamed First');
    expect(state.past).toHaveLength(1);
    state = projectStoreReducer(state, { type: 'UNDO' });
    expect(state.project.name).toBe('FlowWeb Demo Site');

    // Switch back to project 2 -> its Undo stack is still intact too!
    state = projectStoreReducer(state, { type: 'SWITCH_PROJECT', projectId: secondId });
    expect(state.project.name).toBe('Second Edited');
    expect(state.past).toHaveLength(1);
    state = projectStoreReducer(state, { type: 'UNDO' });
    expect(state.project.name).toBe('Second Site');
  });
});
