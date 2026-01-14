'use client'
import { useEffect, useState, useRef, useCallback } from 'react';
import { App, Card, Typography, Layout, Space, Button, Divider, Tooltip } from 'antd';
import { 
  CloseOutlined, 
  FileTextOutlined, 
  InfoCircleOutlined, 
  FullscreenOutlined, 
  ReloadOutlined
} from '@ant-design/icons';
import GraphViewer from "./components/graph-viewer"
import styles from "./page.module.css"
import { getChunkAndDoc, getGraphData } from '@/app/actions/graph';
import classNames from 'classnames';
import Link from 'next/link';
import FileTypeIcon from '@/app/documents/components/FileTypeIcon';
import { DocumentData, ChunkAndDoc, GraphData, NodeObject } from './types/graph';

const { Title, Paragraph, Text } = Typography;
const { Header, Content } = Layout;

interface GraphLink {
  source: string | NodeObject;
  target: string | NodeObject;
  type?: string;
  [key: string]: any;
}

export default function DocumentList() {
  const { message, modal } = App.useApp();
  const [selectedDataList, setSelectedDataList] = useState<ChunkAndDoc[]>([]);
  const [isDocPanelVisible, setIsDocPanelVisible] = useState(true);
  const [graphData, setGraphData] = useState<GraphData | null>(null);
  const [selectedNode, setSelectedNode] = useState<NodeObject | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerDimensions, setContainerDimensions] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const updateDimensions = () => {
      if (containerRef.current) {
        const { offsetWidth, offsetHeight } = containerRef.current;
        setContainerDimensions({
          width: offsetWidth,
          height: offsetHeight
        });
      }
    };

    updateDimensions();
    const resizeObserver = new ResizeObserver(updateDimensions);
    if (containerRef.current) {
      resizeObserver.observe(containerRef.current);
    }

    return () => {
      if (containerRef.current) {
        resizeObserver.unobserve(containerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    // Load initial graph data
    const preprocessNode = (node: any) => {
      const cleanString = (str: string) => {
        if (typeof str !== 'string') return str;
        // Remove escaped quotes and handle <SEP> separator
        return str.replace(/\\"/g, '')
                 .replace(/^"/, '')
                 .replace(/"$/, '')

      };

      return {
        ...node,
        label: cleanString(node.id),
        description: cleanString(node.description),
        entity_type: cleanString(node.entity_type),
        x: 0,
        y: 0,
        z: 0
      };
    };

    const loadInitialData = async () => {
      try {
        const response = await getGraphData();
        if (response.success && response.data) {
          const formattedData: GraphData = {
            nodes: response.data.nodes.map((node: any) => preprocessNode(node)),
            links: response.data.links.map((edge: any) => ({
              source: edge.source,
              target: edge.target,
              ...edge
            }))
          };
          setGraphData(formattedData);
        }
      } catch (error) {
        console.error('Failed to load initial graph data:', error);
      }
    };

    loadInitialData();
  }, []);

  const handleNodeSelect = useCallback(async (node: any) => {
    if (!node) {
      setSelectedDataList([]);
      setIsDocPanelVisible(false);
      setSelectedNode(null);
      return;
    }

    try {
      setSelectedNode(node);
      if (node.source_id) {
        const chunkIds = node.source_id.split('<SEP>');
        const dataPromises = chunkIds.map((id: string) => getChunkAndDoc(id));
        const results = await Promise.all(dataPromises);
        const filteredResults = results.filter(data => data.success && data.data !== null);
        setSelectedDataList(filteredResults);
        setIsDocPanelVisible(true);
      }
    } catch (error) {
      message.error('Failed to load chunk and document data');
    }
  }, []);

  return (
    <Layout style={{ height: '100vh', background: '#f5f8fa' }}>
      <Header className={styles.header}>
        <Space className={styles.headerLeft}>
          <Title level={3} className={styles.headerTitle}>Knowledge Graph Explorer</Title>
          <Tooltip title="Visualize and explore your knowledge connections">
            <InfoCircleOutlined style={{ color: '#8c8c8c' }} />
          </Tooltip>
        </Space>
        <Space size="middle">
          <Button 
            type="text" 
            icon={<ReloadOutlined />}
            onClick={() => window.location.reload()}
          >
            Refresh
          </Button>
          <Button 
            type="text" 
            icon={<FullscreenOutlined />}
            onClick={() => {
              document.documentElement.requestFullscreen();
            }}
          >
            Fullscreen
          </Button>
        </Space>
      </Header>
      <Content className={styles.mainLayout}>
        <div className={styles.content}>
          <div ref={containerRef} className={styles.graph_container}>
            <GraphViewer
              mode="2d"
              onNodeSelect={handleNodeSelect}
              width={containerDimensions.width}
              height={containerDimensions.height}
              data={graphData}
            />
          </div>

          <div className={classNames(styles.docPanel, {
            [styles.collapsed]: !isDocPanelVisible
          })}>
            <div className={styles.docPanelHeader}>
              <div className={styles.docPanelTitle}>
                <FileTextOutlined />
                <span>Related Documents ({selectedDataList.length})</span>
              </div>
              <Button
                type="text"
                icon={<CloseOutlined />}
                onClick={() => setIsDocPanelVisible(false)}
              />
            </div>
            <div className={styles.docPanelContent}>
              <Card className={styles.statsCard} size="small">
                <Space direction="vertical" style={{ width: '100%' }} size="small">
                  <div className={styles.statItem}>
                    <Text type="secondary">Total Nodes</Text>
                    <Text strong>{graphData?.nodes.length || 0}</Text>
                  </div>
                  <div className={styles.statItem}>
                    <Text type="secondary">Total Relationships</Text>
                    <Text strong>{graphData?.links.length || 0}</Text>
                  </div>
                  {selectedNode && (
                    <>
                      <Divider style={{ margin: '12px 0' }} />
                      <div className={styles.selectedNodeInfo}>
                        <Text strong className={styles.sectionTitle}>Selected Node Details</Text>
                        <div className={styles.nodeDetail}>
                          <Text type="secondary">Label</Text>
                          <Text>{selectedNode.label || 'N/A'}</Text>
                        </div>
                        <div className={styles.nodeDetail}>
                          <Text type="secondary">Type</Text>
                          <Text>{selectedNode.type || selectedNode.entity_type || 'N/A'}</Text>
                        </div>
                        <div className={styles.nodeDetail}>
                          <Text type="secondary">Description</Text>
                          <Paragraph ellipsis={{ rows: 2 }}>{selectedNode.description || 'N/A'}</Paragraph>
                        </div>
                      </div>
                    </>
                  )}
                </Space>
              </Card>
              <div className={styles.cardGrid}>
                {selectedDataList?.map((selectedData, index) => (
                  selectedData.data && (
                    <Card key={index} className={styles.docCard} size="small" hoverable>
                      <div className={styles.docCardHeader}>
                        <FileTypeIcon fileType={selectedData.data.fileType} />
                        <Text className={styles.docCardTitle}>{selectedData.data.title}</Text>
                      </div>
                      <div className={styles.docCardContent}>
                        {selectedData.data.tags && (
                          <div className={styles.docCardTags}>
                            <Text type="secondary">Tags: </Text>
                            <Text>{selectedData.data.tags}</Text>
                          </div>
                        )}
                        <div className={styles.docCardMeta}>
                          <Text type="secondary">Created: </Text>
                          <Text>{new Date(selectedData.data.createdAt).toLocaleString()}</Text>
                        </div>
                        <Link href={`/documents/${selectedData.data.id}`} className={styles.docCardLink}>
                          <div className={styles.buttonWrapper}>
                            <Button type="primary" size="small">View Details</Button>
                          </div>
                        </Link>
                      </div>
                    </Card>
                  )
                ))}
              </div>
            </div>
          </div>
        </div>
      </Content>
    </Layout>
  );
} 