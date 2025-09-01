import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { Box } from '@mui/material';
import ChatInterface from './components/ChatInterface';
import FormsLibrary from './components/FormsLibrary';
import Navigation from './components/Navigation';

const theme = createTheme({
  palette: {
    primary: {
      main: '#002868', // Deep Texas blue (from Texas flag)
      light: '#1e3a8a',
      dark: '#001f3f',
    },
    secondary: {
      main: '#bf0a30', // Texas red (from Texas flag)
      light: '#dc2626',
      dark: '#991b1b',
    },
    background: {
      default: '#f8fafc', // Subtle light blue-gray
      paper: '#ffffff',
    },
    text: {
      primary: '#1e293b', // Deep charcoal
      secondary: '#475569',
    },
  },
  typography: {
    fontFamily: '"Segoe UI", "Roboto", "Helvetica Neue", Arial, sans-serif',
    h1: {
      fontWeight: 600,
      color: '#002868',
    },
    h2: {
      fontWeight: 600,
      color: '#002868',
    },
    h3: {
      fontWeight: 500,
      color: '#1e3a8a',
    },
    h4: {
      fontWeight: 500,
      color: '#1e3a8a',
    },
    h5: {
      fontWeight: 500,
      color: '#1e3a8a',
    },
    h6: {
      fontWeight: 500,
      color: '#1e3a8a',
    },
  },
  components: {
    MuiAppBar: {
      styleOverrides: {
        root: {
          background: 'linear-gradient(135deg, #002868 0%, #1e3a8a 100%)',
          boxShadow: '0 2px 8px rgba(0, 40, 104, 0.15)',
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          textTransform: 'none',
          fontWeight: 500,
          boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
          '&:hover': {
            boxShadow: '0 4px 8px rgba(0, 0, 0, 0.15)',
          },
        },
        contained: {
          background: 'linear-gradient(135deg, #002868 0%, #1e3a8a 100%)',
          '&:hover': {
            background: 'linear-gradient(135deg, #1e3a8a 0%, #002868 100%)',
          },
        },
        outlined: {
          borderColor: '#002868',
          color: '#002868',
          '&:hover': {
            backgroundColor: 'rgba(0, 40, 104, 0.04)',
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.08)',
          border: '1px solid rgba(0, 40, 104, 0.08)',
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          borderRadius: 8,
        },
      },
    },
  },
});

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Router>
        <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
          <Navigation />
          <Box component="main" sx={{ flexGrow: 1 }}>
            <Routes>
              <Route path="/" element={<ChatInterface />} />
              <Route path="/forms" element={<FormsLibrary />} />
            </Routes>
          </Box>
        </Box>
      </Router>
    </ThemeProvider>
  );
}

export default App; 