import { useState } from 'react';
import { BlockPalette } from './BlockPalette';
import { InspectorPanel, type InspectorTab } from './InspectorPanel';
import { SectionCanvas } from './SectionCanvas';

interface BuilderViewProps {
  onOpenStudio?: (pageId?: string, layerId?: string) => void;
}

export function BuilderView({ onOpenStudio }: BuilderViewProps) {
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('section');

  return (
    <div className="flex min-h-0 flex-1 overflow-hidden">
      <BlockPalette
        onOpenStudio={onOpenStudio}
        onSelectSection={() => setInspectorTab('section')}
      />
      <SectionCanvas
        onOpenStudio={onOpenStudio}
        onSelectInspectorTab={setInspectorTab}
      />
      <InspectorPanel
        activeTab={inspectorTab}
        onTabChange={setInspectorTab}
        onOpenStudio={onOpenStudio}
      />
    </div>
  );
}
