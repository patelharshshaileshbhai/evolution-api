import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ChatPage } from './pages/Chat';
import { ConfigProvider } from './context/ConfigContext';
import { SocketProvider } from './context/SocketContext';
import { Toaster } from 'react-hot-toast';

import { ThemeProvider } from './context/ThemeContext';

function App() {
  return (
    <ThemeProvider defaultTheme="dark" storageKey="vite-ui-theme">
      <ConfigProvider>
        <SocketProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<ChatPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
          <Toaster
            position="bottom-right"
            toastOptions={{
              className: 'dark:bg-gray-800 dark:text-white bg-white text-gray-900 border dark:border-gray-700 border-gray-200',
              style: {},
              success: {
                iconTheme: {
                  primary: '#10b981',
                  secondary: '#fff',
                },
              },
            }}
          />
        </SocketProvider>
      </ConfigProvider>
    </ThemeProvider>
  );
}

export default App;
