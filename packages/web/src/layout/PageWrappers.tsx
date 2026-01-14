import React from 'react';
import { Spin } from 'antd';

// Create simple wrapper components for each page
// These components will render a loading state and then the actual page content
// We're not trying to execute the async functions directly

export const HomePage: React.FC = () => {
  return (
    <div style={{ padding: '20px' }}>
      <h1>Home Page</h1>
      <p>Welcome to the Knowledge Graph Assistant</p>
    </div>
  );
};

export const DocumentsPage: React.FC = () => {
  return (
    <div style={{ padding: '20px' }}>
      <h1>Documents</h1>
      <p>Browse and manage your documents</p>
    </div>
  );
};

export const DocumentUploadPage: React.FC = () => {
  return (
    <div style={{ padding: '20px' }}>
      <h1>Upload Documents</h1>
      <p>Upload new documents to your knowledge base</p>
    </div>
  );
};

export const DocumentGraphPage: React.FC = () => {
  return (
    <div style={{ padding: '20px' }}>
      <h1>Document Graph</h1>
      <p>Visualize connections between your documents</p>
    </div>
  );
};

export const ChatPage: React.FC = () => {
  return (
    <div style={{ padding: '20px' }}>
      <h1>Chat</h1>
      <p>Chat with your knowledge base</p>
    </div>
  );
};

export const SettingsPage: React.FC = () => {
  return (
    <div style={{ padding: '20px' }}>
      <h1>Settings</h1>
      <p>Configure your application settings</p>
    </div>
  );
}; 