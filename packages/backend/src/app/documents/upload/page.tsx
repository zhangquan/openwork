'use client';

import { useState } from 'react';
import { Tabs } from 'antd';
import styles from './page.module.css';
import ManualDocumentForm from '@/app/components/ManualDocumentForm';
import DocumentUploader from '@/app/components/DocumentUploader';

export default function NewDocument() {
  const [activeTab, setActiveTab] = useState('manual');

  return (
    <div className={styles.container}>
      <h1>上传文档</h1>
      <DocumentUploader />

    </div>
  );
} 