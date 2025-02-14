'use client'

import { useRef } from 'react'
import dynamic from 'next/dynamic'
import * as THREE from 'three'
import { NodeObject, GraphData, ENTITY_COLORS } from '../types/graph'

const ForceGraph3D = dynamic(() => import('react-force-graph-3d'), { ssr: false })

interface Graph3DProps {
  graphData: GraphData
  width: number
  height: number
  selectedNode: NodeObject | null
  onNodeClick: (node: any, event: MouseEvent) => void
}

export default function Graph3D({ 
  graphData, 
  width, 
  height,
  selectedNode,
  onNodeClick 
}: Graph3DProps) {
  const graph3DRef = useRef<any>(null)

  const getNodeColor = (node: NodeObject) => {
    if (node === selectedNode) return '#ff5722'
    if (node.color) return node.color
    return ENTITY_COLORS[node.entity_type as keyof typeof ENTITY_COLORS] || ENTITY_COLORS.default
  }

  return (
    <ForceGraph3D
      ref={graph3DRef}
      graphData={graphData}
      nodeLabel={(node: any) => `${node.id}: ${node.label || ''}`}
      linkLabel={(link: any) => link.type || ''}
      nodeAutoColorBy="entity_type"
      linkAutoColorBy="type"
      nodeRelSize={6}
      linkWidth={1.5}
      width={width}
      height={height}
      onNodeClick={onNodeClick}
      linkDirectionalParticles={2}
      linkDirectionalParticleSpeed={0.005}
      enableNodeDrag={true}
      enableNavigationControls={true}
      nodeThreeObject={(node: any) => {
        const typedNode = node as NodeObject
        const group = new THREE.Group()
        const label = typedNode.label || typedNode.id

        // Create temporary canvas to measure text size
        const measureCanvas = document.createElement('canvas')
        const measureContext = measureCanvas.getContext('2d')!
        measureContext.font = '2px Sans-Serif'
        const textMetrics = measureContext.measureText(label)
        const textWidth = textMetrics.width
        const textHeight = 48
        const padding = 24

        // Calculate sphere size to wrap text
        const sphereSize = Math.max(textWidth, textHeight) / 16

        // Create sphere
        const geometry = new THREE.SphereGeometry(sphereSize)
        const material = new THREE.MeshLambertMaterial({
          color: getNodeColor(typedNode)
        })
        const sphere = new THREE.Mesh(geometry, material)
        group.add(sphere)

        // Create text sprite
        const canvas = document.createElement('canvas')
        const context = canvas.getContext('2d')!
        canvas.width = textWidth + padding * 2
        canvas.height = textHeight + padding * 2

        context.font = '10px Sans-Serif'
        context.textAlign = 'center'
        context.textBaseline = 'middle'
        context.fillStyle = '#FFFFFF'
        context.fillText(label, canvas.width / 2, canvas.height / 2)

        const texture = new THREE.CanvasTexture(canvas)
        const spriteMaterial = new THREE.SpriteMaterial({ 
          map: texture,
          sizeAttenuation: false
        })
        const sprite = new THREE.Sprite(spriteMaterial)
        
        const spriteScale = sphereSize * 1.5
        sprite.scale.set(spriteScale, spriteScale / 4, 1)
        sprite.position.set(0, 0, 0)
        group.add(sprite)

        return group
      }}
    />
  )
}