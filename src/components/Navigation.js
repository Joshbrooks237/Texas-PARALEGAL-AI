import React from 'react';
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  Box,
  Avatar,
} from '@mui/material';
import {
  Chat as ChatIcon,
  Description as FormsIcon,
} from '@mui/icons-material';
import { useNavigate, useLocation } from 'react-router-dom';

const Navigation = () => {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <AppBar position="static">
      <Toolbar>
        <Avatar sx={{ mr: 2, bgcolor: 'secondary.main' }}>
          <ChatIcon />
        </Avatar>
        <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
          Texas Paralegal AI
        </Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button
            color="inherit"
            startIcon={<ChatIcon />}
            onClick={() => navigate('/')}
            sx={{
              backgroundColor: location.pathname === '/' ? 'rgba(255,255,255,0.1)' : 'transparent',
            }}
          >
            Chat Assistant
          </Button>
          <Button
            color="inherit"
            startIcon={<FormsIcon />}
            onClick={() => navigate('/forms')}
            sx={{
              backgroundColor: location.pathname === '/forms' ? 'rgba(255,255,255,0.1)' : 'transparent',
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