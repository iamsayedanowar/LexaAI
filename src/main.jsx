// Modules

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import router from './routers/routes';
import './index.css';
import SnackbarProvider from './contexts/SnackbarContext';
import ThemeProvider from './contexts/ThemeContext';
import DemoNoticeModal from './components/DemoNoticeModal';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ThemeProvider>
      <SnackbarProvider>
        <DemoNoticeModal />
        <RouterProvider router={router} />
      </SnackbarProvider>
    </ThemeProvider>
  </StrictMode>,
);