'use client'

import { useEffect, useState, memo } from 'react'
import D3Graph from './D3Graph'
import { Empty, Button, Tooltip } from 'antd'
import { NodeObject, LinkObject, GraphData } from '../types/graph'
import { RedoOutlined, ZoomInOutlined, ZoomOutOutlined, DragOutlined } from '@ant-design/icons'
// import Graph3D from './Graph3D'

const MemoizedD3Graph = memo(D3Graph)

interface GraphViewerProps {
  mode?: '2d' | '3d'
  width: number
  height: number
  onNodeSelect?: (node: NodeObject | null) => void
  data: GraphData | null
}

export default function GraphViewer({ 
  mode = '2d', 
  width,
  height,
  onNodeSelect,
  data 
}: GraphViewerProps) {
  const [currentScale, setCurrentScale] = useState(1);
  const [isDragMode, setIsDragMode] = useState(false);

  if (!data) {
    return (
      <div style={{ width, height, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        Loading graph data...
      </div>
    );
  }

  if (!data.nodes || data.nodes.length === 0) {
    return (
      <div style={{ width, height, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description="No nodes found in the knowledge graph"
        />
      </div>
    );
  }

  const handleZoomChange = (scale: number) => {
    setCurrentScale(scale);
  };

  const handleControl = (action: 'reset' | 'zoomIn' | 'zoomOut' | 'drag') => {
    // @ts-ignore
    const api = window._graphApi;
    if (!api) return;

    switch (action) {
      case 'reset':
        api.resetView();
        break;
      case 'zoomIn':
        api.zoomIn();
        break;
      case 'zoomOut':
        api.zoomOut();
        break;
      case 'drag':
        const newDragMode = !isDragMode;
        setIsDragMode(newDragMode);
        api.toggleDragMode(newDragMode);
        break;
    }
  };

  return (
    <div style={{ width, height, position: 'relative' }}>
      {mode === '2d' ? (
        <>
          <MemoizedD3Graph
            graphData={data}
            width={width}
            height={height}
            onNodeClick={onNodeSelect}
            onZoomChange={handleZoomChange}
          />
          <div style={{
            position: 'absolute',
            left: '20px',
            bottom: '20px',
            display: 'flex',
            gap: '8px',
            background: 'rgba(255, 255, 255, 0.9)',
            padding: '4px',
            borderRadius: '4px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
          }}>
            <Tooltip title="重置视图">
              <Button
                icon={<RedoOutlined />}
                onClick={() => handleControl('reset')}
                size="small"
              />
            </Tooltip>
            <Tooltip title="放大">
              <Button
                icon={<ZoomInOutlined />}
                onClick={() => handleControl('zoomIn')}
                size="small"
                disabled={currentScale >= 2}
              />
            </Tooltip>
            <Tooltip title="缩小">
              <Button
                icon={<ZoomOutOutlined />}
                onClick={() => handleControl('zoomOut')}
                size="small"
                disabled={currentScale <= 0.2}
              />
            </Tooltip>
            <Tooltip title={isDragMode ? "退出拖动模式" : "进入拖动模式"}>
              <Button
                icon={<DragOutlined />}
                onClick={() => handleControl('drag')}
                size="small"
                type={isDragMode ? "primary" : "default"}
              />
            </Tooltip>
          </div>
        </>
      ) : (
        <></>
      )}
    </div>
  );
}