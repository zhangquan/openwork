'use client'

import { useRef, useCallback, useEffect } from 'react'
import dynamic from 'next/dynamic'
import * as d3 from 'd3'

const ForceGraph2D = dynamic(() => import('react-force-graph-2d'), { ssr: false })

const ENTITY_COLORS = {
  person: '#FF6B6B',
  organization: '#4ECDC4',
  location: '#45B7D1',
  event: '#96CEB4',
  product: '#FFEEAD',
  concept: '#D4A5A5',
  time: '#9FA4C4',
  default: '#1f77b4'
} as const

interface NodeObject {
  id: string
  label?: string
  type?: string
  entity_type?: string
  x: number
  y: number
  color?: string
  [key: string]: any
}

interface GraphData {
  nodes: NodeObject[]
  links: any[]
}

interface Graph2DProps {
  graphData: GraphData
  width: number
  height: number
  selectedNode: NodeObject | null
  onNodeClick: (node: any, event: MouseEvent) => void
}

const N = 300;
const gData = {
  nodes: [...Array(N).keys()].map(i => ({ id: i })),
  links: [...Array(N).keys()]
    .filter(id => id)
    .map(id => ({
      source: id,
      target: Math.round(Math.random() * (id - 1))
    }))
};

export default function Graph2D({
  graphData,
  width,
  height,
  selectedNode,
  onNodeClick
}: Graph2DProps) {
  const graph2DRef = useRef<any>(null)

  const getNodeColor = (node: NodeObject) => {
    if (node === selectedNode) return '#ff5722'
    if (node.color) return node.color
    return ENTITY_COLORS[node.entity_type as keyof typeof ENTITY_COLORS] || ENTITY_COLORS.default
  }

  const handleNodeClick = useCallback((node: NodeObject, event: MouseEvent) => {
    const distance = 200

    if (graph2DRef.current) {
      const fg = graph2DRef.current
      // Center and zoom on the clicked node
      fg.centerAt(node.x, node.y, 1000)
      fg.zoom(8, 1000)
    }

    // Call the original onNodeClick handler
    onNodeClick(node, event)
  }, [onNodeClick])

  useEffect(() => {
    setTimeout(() => {
      if (graph2DRef.current) {
        const fg = graph2DRef.current
          
        // 减小排斥力，让节点可以更靠近
        fg.d3Force('charge').strength(-50);
        
        // 增加向心力，让节点更靠近中心
        fg.d3Force('center').strength(1);
        
        // 减小连接距离，让相连节点更近
        fg.d3Force('link').distance(30);
        
        // 可以添加碰撞力来防止节点重叠
        fg.d3Force('collide', d3.forceCollide(20));
        
        fg.d3ReheatSimulation();
      }
    }, 500)

  }, [graph2DRef.current]);


  const FIXED_NODE_SIZE = 20
  return (
    <ForceGraph2D
      ref={graph2DRef}
      graphData={graphData}

      nodeLabel={(node: any) => `${node.id}: ${node.label || ''}`}
      linkLabel={(link: any) => link.type || ''}
      nodeAutoColorBy="entity_type"
      linkAutoColorBy="type"
      nodeRelSize={FIXED_NODE_SIZE}
      linkWidth={1.5}
      width={width}
      height={height}
      onNodeClick={handleNodeClick}

      nodeCanvasObject={(node: any, ctx: CanvasRenderingContext2D, globalScale: number) => {
        const typedNode = node as NodeObject
        const label = typedNode.label || typedNode.id
        // Truncate label if too long
        const truncatedLabel = label.length > 10 ? `${label.slice(0, 10)}...` : label


        // Draw node
        ctx.beginPath()
        ctx.arc(typedNode.x, typedNode.y, FIXED_NODE_SIZE, 0, 2 * Math.PI)
        ctx.fillStyle = getNodeColor(typedNode)
        ctx.fill()

        // Add border for selected node
        if (typedNode === selectedNode) {
          ctx.strokeStyle = '#ffffff'
          ctx.lineWidth = 2
          ctx.stroke()
        }

        // Draw text with better scaling
        const fontSize = 6
        //  Math.min(FIXED_NODE_SIZE * 0.7, Math.max(8 / globalScale, 1))
        ctx.font = `${fontSize}px Arial`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillStyle = '#FFFFFF'
        ctx.fillText(truncatedLabel, typedNode.x, typedNode.y)
      }}
    />
  )
}