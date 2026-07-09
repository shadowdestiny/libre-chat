import { memo } from 'react';
import { useDefaultLayout } from 'react-resizable-panels';
import {
  ResizablePanel,
  ResizablePanelGroup,
  ResizableHandleAlt,
  useMediaQuery,
} from '@librechat/client';

const PANEL_IDS_SPLIT = ['messages-view', 'artifacts-panel'];

interface SidePanelProps {
  artifacts?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Split view rendered only while artifacts are open. Panels use
 * `flex-grow` fractions internally, so a lone panel inside the group
 * would not fill the container — hence the conditional mount.
 */
function SplitView({ artifacts, children }: { artifacts: React.ReactNode; children: React.ReactNode }) {
  const { defaultLayout, onLayoutChanged } = useDefaultLayout({
    id: 'side-panel-layout',
    panelIds: PANEL_IDS_SPLIT,
    storage: localStorage,
  });

  return (
    <ResizablePanelGroup
      orientation="horizontal"
      defaultLayout={defaultLayout}
      onLayoutChanged={onLayoutChanged}
      className="relative flex h-full min-h-0 w-full flex-1 bg-presentation"
    >
      <ResizablePanel defaultSize="50" minSize="15" id="messages-view">
        {children}
      </ResizablePanel>
      <ResizableHandleAlt withHandle className="bg-border-medium text-text-primary" />
      <ResizablePanel
        defaultSize="50"
        maxSize="70"
        minSize="15"
        collapsedSize="0"
        collapsible={true}
        id="artifacts-panel"
      >
        <div className="h-full min-w-[400px] overflow-hidden">{artifacts}</div>
      </ResizablePanel>
    </ResizablePanelGroup>
  );
}

const SidePanelGroup = memo(({ artifacts, children }: SidePanelProps) => {
  const isSmallScreen = useMediaQuery('(max-width: 767px)');

  if (artifacts != null && !isSmallScreen) {
    return <SplitView artifacts={artifacts}>{children}</SplitView>;
  }

  return (
    <div className="relative flex h-full min-h-0 w-full min-w-0 flex-1 flex-col bg-presentation">
      {children}
      {artifacts != null && isSmallScreen && (
        <div className="fixed inset-0 z-[100]">{artifacts}</div>
      )}
    </div>
  );
});

SidePanelGroup.displayName = 'SidePanelGroup';

export default SidePanelGroup;
