import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { App as AntApp } from 'antd';
import ChatPage from './pages/chat/page';
import NewChatPage from './pages/chat/new/page';
import SettingsPage from './pages/settings/page';
import SettingsProvidersPage from './pages/settings/providers/page';
import SettingsRagPage from './pages/settings/rag/page';
import SettingsSpeechPage from './pages/settings/speech/page';
import SettingsProfilePage from './pages/settings/profile/page';
import InitializePage from './pages/initialize/page';
import { useInitializationStore, useUser } from './store/initialization';
import { useSettingsStore } from './store/settings';
import MainLayout from './layout/MainLayout';
import DocumentsPage from './pages/documents/page';
import DocumentsFile from './pages/documents/file/page';
import DocumentsFolder from './pages/documents/folder/page';
import DocumentsSearch from './pages/documents/search/page';
import SettingsLayout from './pages/settings/layout';

// Layout component that handles initialization state
const AppLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { initialized, checkInitializationStatus } = useInitializationStore();
  const { loadUser } = useUser();
  const { loadSettings } = useSettingsStore();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const initApp = async () => {
      try {
        // First check if the system is initialized
        const statusResult = await checkInitializationStatus();
        
        if (statusResult.success && statusResult.data && statusResult.data.initialized) {
          // If initialized, load the user data
          await loadUser();
          // Then load settings
          await loadSettings();
        }
      } catch (error) {
        console.error('Failed to load settings:', error);
        setError(error instanceof Error ? error.message : 'Unknown error');
      } finally {
        setIsLoading(false);
      }
    };
    
    initApp();
  }, [checkInitializationStatus, loadUser, loadSettings]);

  if (isLoading) {
    return <div>Loading...</div>;
  }

  // If not initialized or there's an error, show the initialization page
  if (!initialized || error) {
    return <InitializePage />;
  }

  // Otherwise, render the children (routes)
  return <>{children}</>;
};

const App: React.FC = () => {
  return (
    <AntApp>
      <Router>
        <AppLayout>
          <Routes>
            {/* Main layout with nested routes */}
            <Route element={<MainLayout />}>
              {/* All these routes will be rendered inside the MainLayout */}
              <Route path="/" element={<NewChatPage />} />
              <Route path="/chat/:id" element={<ChatPage />} />
              <Route path="/documents" >
                <Route index element={<DocumentsPage/>} /> 
                <Route path="/documents/file/:id" element={<DocumentsFile />} />
                <Route path="/documents/folder/:id" element={<DocumentsFolder />} />
                <Route path="/documents/search" element={<DocumentsSearch />} />
              </Route>
             
              
              {/* Settings routes with nested child routes */}
              <Route path="/settings" element={<SettingsLayout />}>
                <Route index element={<SettingsPage />} />
                <Route path="providers" element={<SettingsProvidersPage />} />
                <Route path="rag" element={<SettingsRagPage />} />
                <Route path="speech" element={<SettingsSpeechPage />} />
                <Route path="profile" element={<SettingsProfilePage />} />
              </Route>
            </Route>
            
            {/* Routes that don't use the main layout can be placed here */}
            {/* <Route path="/login" element={<LoginPage />} /> */}
          </Routes>
        </AppLayout>
      </Router>
    </AntApp>
  );
};

export default App; 