import { BlockPalette } from './BlockPalette';
import { InspectorPanel } from './InspectorPanel';
import { SectionCanvas } from './SectionCanvas';

interface BuilderViewProps {
  onOpenStudio?: () => void;
}

export function BuilderView({ onOpenStudio }: BuilderViewProps) {
  return (
    <div className="flex min-h-0 flex-1 overflow-hidden">
      <BlockPalette />
      <SectionCanvas onOpenStudio={onOpenStudio} />
      <InspectorPanel />
    </div>
  );
}
