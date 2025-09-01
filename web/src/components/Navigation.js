import React from 'react';
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  Box,
  Avatar,
  Chip,
} from '@mui/material';
import {
  Chat as ChatIcon,
  Description as FormsIcon,
  Star as StarIcon,
  Gavel as GavelIcon,
} from '@mui/icons-material';
import { useNavigate, useLocation } from 'react-router-dom';

const Navigation = () => {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <AppBar position="static">
      <Toolbar>
        <Avatar sx={{ 
          mr: 2, 
          bgcolor: 'secondary.main',
          background: 'linear-gradient(135deg, #bf0a30 0%, #dc2626 100%)',
          boxShadow: '0 2px 8px rgba(191, 10, 48, 0.3)',
        }}>
          <GavelIcon />
        </Avatar>
        <Box sx={{ display: 'flex', alignItems: 'center', flexGrow: 1 }}>
          <Typography variant="h6" component="div" sx={{ 
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: 1,
          }}>
            Texas Paralegal AI
            <StarIcon sx={{ 
              color: '#ffd700', 
              fontSize: '1.2rem',
              filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.3))',
            }} />
          </Typography>
          <Chip 
            label="5-Star Service" 
            size="small" 
            sx={{ 
              ml: 2,
              backgroundColor: 'rgba(255, 215, 0, 0.9)',
              color: '#1e293b',
              fontWeight: 600,
              fontSize: '0.75rem',
              height: 24,
            }}
          />
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button
            color="inherit"
            startIcon={<ChatIcon />}
            onClick={() => navigate('/')}
            sx={{
              backgroundColor: location.pathname === '/' ? 'rgba(255,255,255,0.15)' : 'transparent',
              borderRadius: 2,
              px: 2,
              '&:hover': {
                backgroundColor: 'rgba(255,255,255,0.1)',
              },
            }}
          >
            Chat Assistant
          </Button>
          <Button
            color="inherit"
            startIcon={<FormsIcon />}
            onClick={() => navigate('/forms')}
            sx={{
              backgroundColor: location.pathname === '/forms' ? 'rgba(255,255,255,0.15)' : 'transparent',
              borderRadius: 2,
              px: 2,
              '&:hover': {
                backgroundColor: 'rgba(255,255,255,0.1)',
              },
            }}
          >
            Forms Library
          </Button>
        </Box>
      </Toolbar>
    </AppBar>
  );
};

export default Navigation; 