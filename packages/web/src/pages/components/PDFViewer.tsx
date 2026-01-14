'use client';

import { useEffect, useRef, useState } from 'react';
import * as pdfjs from "pdfjs-dist";
import { Alert, Button, Space } from 'antd';
import { ReloadOutlined } from '@ant-design/icons';
import styles from './PDFViewer.module.css';

interface PDFViewerProps {
    base64Content?: string;
    url?: string;
    onError?: (error: Error) => void;
}

export default function PDFViewer({ base64Content, url, onError }: PDFViewerProps) {
    pdfjs.GlobalWorkerOptions.workerSrc = window.location.origin + "/pdf.worker.min.js";

    const [pdfDocument, setPdfDocument] = useState<any>(null);
    const [numPages, setNumPages] = useState(0);
    const [pages, setPages] = useState<any[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [retryCount, setRetryCount] = useState(0);
    const canvasRefs = useRef<(HTMLCanvasElement | null)[]>([]);
    const MAX_RETRIES = 3;

    const loadPDF = async (shouldRetry = true) => {
        try {
            setError(null);
            setLoading(true);
            let pdfData;
            
            if (url) {
                pdfData = { url };
            } else {
                throw new Error('Either url or base64Content must be provided');
            }

            // Add custom parameters to handle corrupt or invalid PDFs
            const loadingTask = pdfjs.getDocument({
                ...pdfData,
                verbosity: 0, // Reduce console noise
                stopAtErrors: false, // Try to continue even if there are errors
                rangeChunkSize: 65536, // Increase chunk size for better performance
            });

            const pdf = await loadingTask.promise;
            setPdfDocument(pdf);
            setNumPages(pdf.numPages);

            // Load all pages
            const pagesPromises = [];
            for (let i = 1; i <= pdf.numPages; i++) {
                pagesPromises.push(pdf.getPage(i));
            }
            const loadedPages = await Promise.all(pagesPromises);
            setPages(loadedPages);
            setLoading(false);
            setRetryCount(0); // Reset retry count on success
        } catch (error) {
            console.error('Error loading PDF:', error);
            const isInvalidPDF = error instanceof Error && 
                (error.name === 'InvalidPDFException' || error.message.includes('Invalid PDF'));
            
            if (isInvalidPDF && shouldRetry && retryCount < MAX_RETRIES) {
                setRetryCount(prev => prev + 1);
                // Add a small delay before retrying
                setTimeout(() => loadPDF(true), 1000);
                return;
            }

            const errorMessage = isInvalidPDF 
                ? '无法加载此 PDF 文件，文件可能已损坏或格式无效。' 
                : (error instanceof Error ? error.message : 'PDF 加载失败');
            
            setError(errorMessage);
            setLoading(false);
            onError?.(error instanceof Error ? error : new Error(errorMessage));
        }
    };

    useEffect(() => {
        if (url) {
            loadPDF();
        }
    }, [url]);

    useEffect(() => {
        const renderPages = async () => {
            if (!pages.length) return;

            pages.forEach(async (page, index) => {
                const canvas = canvasRefs.current[index];
                if (!canvas) return;

                const viewport = page.getViewport({ scale: 1.5 });
                const context = canvas.getContext('2d');
                canvas.height = viewport.height;
                canvas.width = viewport.width;

                const renderContext = {
                    canvasContext: context,
                    viewport: viewport
                };

                try {
                    await page.render(renderContext).promise;
                } catch (error) {
                    console.error(`Error rendering page ${index + 1}:`, error);
                    const errorMessage = `无法渲染第 ${index + 1} 页`;
                    setError(errorMessage);
                    onError?.(error instanceof Error ? error : new Error(errorMessage));
                }
            });
        };

        renderPages();
    }, [pages]);

    if (error) {
        return (
            <div className={styles.pdfContainer}>
                <Space direction="vertical" size="middle" style={{ width: '100%' }}>
                    <Alert
                        message="PDF 加载错误"
                        description={
                            <Space direction="vertical">
                                <span>{error}</span>
                                <Button 
                                    type="primary" 
                                    icon={<ReloadOutlined />}
                                    onClick={() => loadPDF(true)}
                                    loading={loading}
                                >
                                    重试加载
                                </Button>
                            </Space>
                        }
                        type="error"
                        showIcon
                    />
                </Space>
            </div>
        );
    }

    if (loading && retryCount > 0) {
        return (
            <div className={styles.pdfContainer}>
                <Alert
                    message="正在尝试加载 PDF"
                    description={`正在进行第 ${retryCount}/${MAX_RETRIES} 次重试...`}
                    type="info"
                    showIcon
                />
            </div>
        );
    }

    return (
        <div className={styles.pdfContainer}>
            {Array.from(new Array(numPages), (el, index) => (
                <canvas
                    key={`page_${index + 1}`}
                    ref={(el: HTMLCanvasElement | null) => {
                        canvasRefs.current[index] = el;
                    }}
                    className={styles.pdfPage}
                />
            ))}
        </div>
    );
} 
