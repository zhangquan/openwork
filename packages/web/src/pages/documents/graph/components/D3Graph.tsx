'use client'

import { useEffect, useRef, useCallback } from 'react'
import * as d3 from 'd3'
import { NodeObject, LinkObject, GraphData, ENTITY_COLORS } from '../types/graph'

// 预定义一组美观的颜色
const PREDEFINED_COLORS = [
  '#E63946', // 深红
  '#1D3557', // 深蓝
  '#2A9D8F', // 深青
  '#264653', // 深灰蓝
  '#4A4E69', // 深紫灰
  '#6B705C', // 深橄榄
  '#7B2CBF', // 深紫
  '#3D405B', // 深靛蓝
  '#5F0F40', // 深酒红
  '#1B4332', // 深森绿
  '#540B0E', // 深褐红
  '#354F52', // 深青灰
  '#4A4A48', // 深灰
  '#2B2D42', // 深藏青
  '#283618'  // 深绿
];

// 为每个 entity_type 分配固定的颜色
const entityColorMap = new Map<string, string>();
let colorIndex = 0;

const getColorForEntity = (entityType: string) => {
  if (!entityType) return ENTITY_COLORS.default;
  
  // 如果已经有这个类型的颜色，直接返回
  if (entityColorMap.has(entityType)) {
    return entityColorMap.get(entityType)!;
  }
  
  // 如果在预定义的 ENTITY_COLORS 中存在，使用预定义颜色
  const predefinedColor = ENTITY_COLORS[entityType as keyof typeof ENTITY_COLORS];
  if (predefinedColor) {
    entityColorMap.set(entityType, predefinedColor);
    return predefinedColor;
  }
  
  // 从预定义颜色数组中循环选择颜色
  const color = PREDEFINED_COLORS[colorIndex % PREDEFINED_COLORS.length];
  colorIndex++;
  entityColorMap.set(entityType, color);
  return color;
}

interface D3GraphProps {
  graphData: GraphData
  width: number
  height: number
  onNodeClick?: (node: NodeObject, event: MouseEvent) => void
  onZoomChange?: (scale: number) => void
}

export default function D3Graph({
  graphData,
  width,
  height,
  onNodeClick,
  onZoomChange
}: D3GraphProps) {
  console.log('render D3Graph')
  const svgRef = useRef<SVGSVGElement>(null)
  const zoomRef = useRef<any>(null)
  const dragModeRef = useRef<boolean>(false)
  const NODE_RADIUS = 20

  // 添加重置视图函数
  const resetView = useCallback(() => {
    if (!svgRef.current || !zoomRef.current) return
    
    const svg = d3.select(svgRef.current)
    svg.transition()
      .duration(750)
      .call(
        zoomRef.current.transform,
        d3.zoomIdentity
          .translate(width / 2, height / 2)
          .scale(1)
      );
    onZoomChange?.(1);
  }, [width, height, onZoomChange])

  // 添加缩放函数
  const handleZoom = useCallback((scale: number) => {
    if (!svgRef.current || !zoomRef.current) return
    
    const svg = d3.select(svgRef.current)
    const transform = d3.zoomTransform(svg.node()!);
    const newScale = transform.k * scale;
    
    svg.transition()
      .duration(750)
      .call(
        zoomRef.current.transform,
        transform.scale(scale)
      );
    onZoomChange?.(newScale);
  }, [onZoomChange])

  // 添加拖动模式切换函数
  const toggleDragMode = useCallback((enabled: boolean) => {
    if (!svgRef.current) return
    dragModeRef.current = enabled;
    
    const svg = d3.select(svgRef.current);
    if (enabled) {
      // 在拖动模式下禁用节点拖动，启用画布拖动
      svg.selectAll('g')
        .style('pointer-events', 'none');
      svg.style('cursor', 'grab');
    } else {
      // 恢复正常模式
      svg.selectAll('g')
        .style('pointer-events', 'auto');
      svg.style('cursor', 'default');
    }
  }, []);

  // 暴露方法给外部
  useEffect(() => {
    const graphApi = {
      resetView,
      zoomIn: () => handleZoom(1.2),
      zoomOut: () => handleZoom(0.8),
      toggleDragMode
    };

    // @ts-ignore
    window._graphApi = graphApi;
    
    return () => {
      // @ts-ignore
      delete window._graphApi;
    };
  }, [resetView, handleZoom, toggleDragMode]);

  // Memoize centerNode function
  const centerNode = useCallback((node: NodeObject) => {
    if (!svgRef.current || !zoomRef.current) return
    
    const svg = d3.select(svgRef.current)
    const targetScale = 1.5  // 设置放大倍数
    const x = -node.x * targetScale + width / 2;
    const y = -node.y * targetScale + height / 2;
    
    svg.transition()
      .duration(750)
      .call(
        zoomRef.current.transform,
        d3.zoomIdentity
          .translate(x, y)
          .scale(targetScale)
      );
  }, [width, height])

  // Update node styles
  const updateNodeStyles = useCallback((node: NodeObject | null) => {
    if (!svgRef.current) return
    

    // Update selected node style
    if (node) {
      d3.select(svgRef.current)
        .selectAll('circle')
        .filter((d: any) => d.id === node.id)
        .attr("stroke", "#ffffff")
        .attr("stroke-width", 3)
        .attr("stroke-opacity", 1)
    }
  }, [])

  // Memoize node click handler
  const handleNodeClick = useCallback((event: MouseEvent, d: NodeObject) => {
    event.stopPropagation()
    centerNode(d)
    updateNodeStyles(d)
    onNodeClick&&onNodeClick(d, event)
  }, [centerNode, updateNodeStyles, onNodeClick])

  useEffect(() => {
    console.log('graphData', graphData)
    if (!svgRef.current || !graphData) return

    // Clear previous content
    d3.select(svgRef.current).selectAll("*").remove()

    // Create SVG
    const svg = d3.select(svgRef.current)
      .attr("viewBox", [0, 0, width, height])

    // Add tooltip div
    const tooltip = d3.select("body").append("div")
      .attr("class", "graph-tooltip")
      .style("position", "absolute")
      .style("visibility", "hidden")
      .style("background-color", "rgba(0, 0, 0, 0.8)")
      .style("color", "white")
      .style("padding", "8px 12px")
      .style("border-radius", "4px")
      .style("font-size", "12px")
      .style("pointer-events", "none")
      .style("z-index", "1000")
      .style("max-width", "200px")
      .style("word-wrap", "break-word");

    // Add zoom behavior
    const g = svg.append("g")
    zoomRef.current = d3.zoom()
      .scaleExtent([0.2, 2])
      .on("zoom", (event) => {
        g.attr("transform", event.transform)
      })
    svg.call(zoomRef.current as any)

    // Create force simulation
    const simulation = d3.forceSimulation(graphData.nodes as any)
      .force("link", d3.forceLink(graphData.links)
        .id((d: any) => d.id)
        .distance(150))

      .force("center", d3.forceCenter(width / 2, height / 2))

      .force("charge", d3.forceManyBody()
        .strength(-2000)
        .distanceMin(100)
        .distanceMax(800))

      .force("collision", d3.forceCollide()
        .radius(NODE_RADIUS * 2)
        .strength(1))

      .force("x", d3.forceX(width / 2).strength(0.05))
      .force("y", d3.forceY(height / 2).strength(0.05))

      .alpha(0.3)
      .alphaDecay(0.02)
      .alphaMin(0.001)
      .velocityDecay(0.2)

    // Remove any existing transform
    g.attr("transform", null)

    // Draw links with hover effect
    const links = g.append("g")
      .selectAll("line")
      .data(graphData.links)
      .join("line")
      .attr("stroke", "#999")
      .attr("stroke-opacity", 0.6)
      .attr("stroke-width", 1.5)
      .style("cursor", "pointer")
      .on("mouseover", (event, d: LinkObject) => {
        // 加粗链接线
        d3.select(event.target)
          .attr("stroke-width", 3)
          .attr("stroke-opacity", 1);

        // 显示 tooltip
        const description = d.description || d.type || "关系";
        tooltip
          .style("visibility", "visible")
          .html(description)
          .style("left", (event.pageX + 10) + "px")
          .style("top", (event.pageY - 10) + "px");
      })
      .on("mousemove", (event) => {
        tooltip
          .style("left", (event.pageX + 10) + "px")
          .style("top", (event.pageY - 10) + "px");
      })
      .on("mouseout", (event) => {
        // 恢复链接线样式
        d3.select(event.target)
          .attr("stroke-width", 1.5)
          .attr("stroke-opacity", 0.6);
          
        // 隐藏 tooltip
        tooltip.style("visibility", "hidden");
      });

    // Create node group
    const nodes = g.append("g")
      .selectAll("g")
      .data(graphData.nodes)
      .join("g")
      .call(d3.drag<any, any>()
        .on("start", dragstarted)
        .on("drag", dragged)
        .on("end", dragended))
      .on("click", handleNodeClick)

    // Add circles to nodes with solid colors
    nodes.append("circle")
      .attr("r", NODE_RADIUS)
      .attr("fill", (d: NodeObject) => {
        if (d.color) return d.color;
        return getColorForEntity(d.entity_type || 'default');
      })
      .attr("stroke", "#ffffff")
      .attr("stroke-width", 2)
      .attr("stroke-opacity", 0.8)
      .style("filter", "drop-shadow(0px 2px 3px rgba(0,0,0,0.2))")

    // Add labels to nodes
    nodes.append("text")
      .text((d: NodeObject) => {
        const label = d.label || d.id
        return label.length > 10 ? `${label.slice(0, 10)}...` : label
      })
      .attr("text-anchor", "middle")
      .attr("dy", NODE_RADIUS + 15)
      .attr("fill", "#333333")
      .style("font-size", "12px")
      .style("font-weight", "500")
      .style("pointer-events", "none")
      .style("text-shadow", "0px 1px 2px rgba(255,255,255,0.8)")

    // Update positions on each tick
    simulation.on("tick", () => {
      links
        .attr("x1", (d: any) => d.source.x)
        .attr("y1", (d: any) => d.source.y)
        .attr("x2", (d: any) => d.target.x)
        .attr("y2", (d: any) => d.target.y)

      nodes.attr("transform", (d: any) => `translate(${d.x},${d.y})`)
    })

    // Drag functions
    function dragstarted(event: any, d: any) {
      if (!event.active) simulation.alphaTarget(0.3).restart()
      d.fx = d.x
      d.fy = d.y
    }

    function dragged(event: any, d: any) {
      d.fx = event.x
      d.fy = event.y
    }

    function dragended(event: any, d: any) {
      if (!event.active) simulation.alphaTarget(0)
      d.fx = null
      d.fy = null
    }

    // Initial style update for selected node
   
    // Cleanup
    return () => {
      simulation.stop()
      tooltip.remove()
    }
  }, [graphData, width, height])

  return (
    <svg
      ref={svgRef}
      width={width}
      height={height}
      style={{ display: 'block' }}
    />
  )
} 