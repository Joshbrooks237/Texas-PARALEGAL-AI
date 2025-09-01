import React, { useState, useEffect } from 'react';
import {
  Box,
  Grid,
  Card,
  CardContent,
  CardActions,
  Typography,
  Button,
  Chip,
  TextField,
  InputAdornment,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Alert,
  Divider,
  Accordion,
  AccordionSummary,
  AccordionDetails,
} from '@mui/material';
import {
  Search as SearchIcon,
  Download as DownloadIcon,
  Email as EmailIcon,
  CheckCircle as CheckIcon,
  Description as FormIcon,
  ExpandMore as ExpandMoreIcon,
  Phone as PhoneIcon,
  Language as WebsiteIcon,
  Warning as WarningIcon,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import axios from 'axios';

const FormsLibrary = () => {
  const [forms, setForms] = useState({});
  const [supportResources, setSupportResources] = useState({});
  const [searchTerm, setSearchTerm] = useState('');
  const [emailDialog, setEmailDialog] = useState(false);
  const [selectedForm, setSelectedForm] = useState(null);
  const [emailData, setEmailData] = useState({
    recipientEmail: '',
    recipientName: '',
    message: '',
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [formsResponse, resourcesResponse] = await Promise.all([
          axios.get('/api/forms'),
          axios.get('/api/support-resources')
        ]);
        setForms(formsResponse.data);
        setSupportResources(resourcesResponse.data);
      } catch (error) {
        console.error('Error fetching data:', error);
      }
    };
    fetchData();
  }, []);

  const handleDownloadForm = async (formType) => {
    try {
      const response = await axios.get(`/api/forms/${formType}/download`, {
        responseType: 'blob',
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${formType}-form.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('Error downloading form:', error);
    }
  };

  const handleEmailForm = async () => {
    try {
      await axios.post('/api/email-form', {
        formType: selectedForm.formType,
        ...emailData,
      });
      setEmailDialog(false);
      setEmailData({ recipientEmail: '', recipientName: '', message: '' });
      setSelectedForm(null);
    } catch (error) {
      console.error('Error sending email:', error);
    }
  };

  const filteredForms = Object.entries(forms).filter(([formType, form]) =>
    form.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    form.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom sx={{ color: 'primary.main', fontWeight: 'bold' }}>
        📋 Texas Legal Forms Library
      </Typography>
      
      <Typography variant="body1" sx={{ mb: 4, color: 'text.secondary' }}>
        Access official Texas legal forms and get step-by-step guidance for your legal needs.
      </Typography>

      {/* Crisis Resources Section */}
      <Card sx={{ mb: 4, backgroundColor: '#fff3e0', border: '2px solid #ff9800' }}>
        <CardContent>
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
            <WarningIcon sx={{ color: 'error.main', mr: 1, fontSize: 28 }} />
            <Typography variant="h5" color="error" sx={{ fontWeight: 'bold' }}>
              🚨 Crisis Support & Emergency Resources
            </Typography>
          </Box>
          
          <Typography variant="body2" sx={{ mb: 3 }}>
            If you're experiencing abuse, violence, or a crisis situation, help is available 24/7.
          </Typography>

          <Accordion>
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                Emergency Hotlines & Support Resources
              </Typography>
            </AccordionSummary>
            <AccordionDetails>
              <Grid container spacing={2}>
                {Object.entries(supportResources).map(([resourceType, resource]) => (
                  <Grid item xs={12} md={6} key={resourceType}>
                    <Card sx={{ backgroundColor: 'white' }}>
                      <CardContent>
                        <Typography variant="h6" color="primary" sx={{ fontWeight: 'bold', mb: 1 }}>
                          {resource.name}
                        </Typography>
                        <Typography variant="body2" sx={{ mb: 2 }}>
                          {resource.description}
                        </Typography>
                        
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                          {resource.hotline && (
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <PhoneIcon color="error" />
                              <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '1.1rem', fontWeight: 'bold' }}>
                                {resource.hotline}
                              </Typography>
                            </Box>
                          )}
                          
                          {resource.textline && (
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <Typography variant="body2" sx={{ fontWeight: 'bold', color: 'error' }}>
                                Text: {resource.textline}
                              </Typography>
                            </Box>
                          )}
                          
                          {resource.website && (
                            <Button
                              size="small"
                              variant="outlined"
                              href={resource.website}
                              target="_blank"
                              rel="noopener noreferrer"
                              startIcon={<WebsiteIcon />}
                            >
                              Visit Website
                            </Button>
                          )}
                        </Box>
                        
                        {resource.texasSpecific && (
                          <Box sx={{ mt: 2, p: 2, backgroundColor: '#e3f2fd', borderRadius: 1 }}>
                            <Typography variant="subtitle2" color="primary" sx={{ fontWeight: 'bold', mb: 1 }}>
                              🏛️ Texas-Specific:
                            </Typography>
                            <Typography variant="body2" sx={{ mb: 1 }}>
                              {resource.texasSpecific.description}
                            </Typography>
                            {resource.texasSpecific.hotline && (
                              <Typography variant="body2" sx={{ fontFamily: 'monospace', fontWeight: 'bold' }}>
                                {resource.texasSpecific.hotline}
                              </Typography>
                            )}
                          </Box>
                        )}
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
              
              <Alert severity="error" sx={{ mt: 2 }}>
                <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                  ⚠️ If you're in immediate danger, call 911 immediately.
                </Typography>
              </Alert>
            </AccordionDetails>
          </Accordion>
        </CardContent>
      </Card>

      <Divider sx={{ my: 3 }} />

      {/* Legal Forms Section */}
      <Typography variant="h5" gutterBottom sx={{ color: 'primary.main', fontWeight: 'bold' }}>
        📄 Available Legal Forms
      </Typography>

      {/* Search Bar */}
      <TextField
        fullWidth
        variant="outlined"
        placeholder="Search forms by name or description..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon />
            </InputAdornment>
          ),
        }}
        sx={{ mb: 3 }}
      />

      <Grid container spacing={3}>
        {filteredForms.map(([formType, form], index) => (
          <Grid item xs={12} sm={6} md={4} key={formType}>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: index * 0.1 }}
            >
              <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                <CardContent sx={{ flexGrow: 1 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                    <FormIcon color="primary" sx={{ mr: 1 }} />
                    <Typography variant="h6" component="h2">
                      {form.name}
                    </Typography>
                  </Box>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    {form.description}
                  </Typography>
                  
                  <Typography variant="subtitle2" gutterBottom>
                    Requirements:
                  </Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mb: 2 }}>
                    {form.requirements.map((req, idx) => (
                      <Chip
                        key={idx}
                        label={req}
                        size="small"
                        variant="outlined"
                        icon={<CheckIcon />}
                      />
                    ))}
                  </Box>
                </CardContent>
                <CardActions sx={{ justifyContent: 'space-between', p: 2 }}>
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={<DownloadIcon />}
                    onClick={() => handleDownloadForm(formType)}
                  >
                    Download
                  </Button>
                  <Button
                    size="small"
                    variant="contained"
                    startIcon={<EmailIcon />}
                    onClick={() => {
                      setSelectedForm({ formType, ...form });
                      setEmailDialog(true);
                    }}
                  >
                    Email
                  </Button>
                </CardActions>
              </Card>
            </motion.div>
          </Grid>
        ))}
      </Grid>

      {/* Email Dialog */}
      <Dialog open={emailDialog} onClose={() => setEmailDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Email Legal Form</DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ mb: 2 }}>
            Sending: <strong>{selectedForm?.name}</strong>
          </Typography>
          <TextField
            fullWidth
            label="Recipient Name"
            value={emailData.recipientName}
            onChange={(e) => setEmailData(prev => ({ ...prev, recipientName: e.target.value }))}
            margin="normal"
          />
          <TextField
            fullWidth
            label="Recipient Email"
            type="email"
            value={emailData.recipientEmail}
            onChange={(e) => setEmailData(prev => ({ ...prev, recipientEmail: e.target.value }))}
            margin="normal"
          />
          <TextField
            fullWidth
            label="Message (optional)"
            multiline
            rows={3}
            value={emailData.message}
            onChange={(e) => setEmailData(prev => ({ ...prev, message: e.target.value }))}
            margin="normal"
            placeholder="Add a personal message to accompany the form..."
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEmailDialog(false)}>Cancel</Button>
          <Button onClick={handleEmailForm} variant="contained">
            Send Form
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default FormsLibrary; 