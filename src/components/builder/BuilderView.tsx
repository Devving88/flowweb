import { BlockPalette } from './BlockPalette';
import { InspectorPanel } from './InspectorPanel';
import { SectionCanvas } from './SectionCanvas';

export function BuilderView() {
  return (
    <div className="flex min-h-0 flex-1 overflow-hidden">
      <BlockPalette />
      <SectionCanvas />
      <InspectorPanel />
    </div>
  );
}
