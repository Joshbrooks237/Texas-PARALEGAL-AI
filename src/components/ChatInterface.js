import React, { useState, useEffect, useRef } from 'react';
import {
  Box,
  Paper,
  TextField,
  Button,
  Typography,
  Avatar,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  CircularProgress,
  Chip,
  Card,
  CardContent,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import {
  Send as SendIcon,
  Download as DownloadIcon,
  Email as EmailIcon,
  Person as PersonIcon,
  SmartToy as AIIcon,
} from '@mui/icons-material';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';

const ChatInterface = () => {
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [suggestedForm, setSuggestedForm] = useState(null);
  const [emailDialog, setEmailDialog] = useState(false);
  const [emailData, setEmailData] = useState({
    recipientEmail: '',
    recipientName: '',
    message: '',
  });
  const [conversationHistory, setConversationHistory] = useState([]);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    // Welcome message
    setMessages([
      {
        id: 1,
        text: "Hello! I'm your Texas Paralegal AI assistant. I'm here to help you with legal forms, procedures, and guidance. How can I assist you today?",
        sender: 'ai',
        timestamp: new Date(),
      },
    ]);
  }, []);

  const handleSendMessage = async (customMessage = null) => {
    const messageToSend = customMessage || inputMessage;
    if (!messageToSend.trim() || isLoading) return;

    const userMessage = {
      id: Date.now(),
      text: messageToSend,
      sender: 'user',
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    if (!customMessage) {
      setInputMessage('');
    }
    setIsLoading(true);

    try {
      const response = await axios.post('/api/chat', {
        message: messageToSend,
        conversationHistory: conversationHistory
      });

      const aiMessage = {
        id: Date.now() + 1,
        text: response.data.response,
        sender: 'ai',
        timestamp: new Date(),
        suggestedForm: response.data.suggestedForm,
        crisisResources: response.data.crisisResources,
        therapeuticResources: response.data.therapeuticResources,
        crisisChoiceOptions: response.data.crisisChoiceOptions,
        lawFirms: response.data.lawFirms,
      };

      setMessages(prev => [...prev, aiMessage]);
      setSuggestedForm(response.data.suggestedForm);
      
      // Update conversation history for context
      setConversationHistory(prev => [
        ...prev,
        { role: 'user', content: messageToSend },
        { role: 'assistant', content: response.data.response }
      ]);

    } catch (error) {
      console.error('Error sending message:', error);
      const errorMessage = {
        id: Date.now() + 1,
        text: "I'm sorry, I'm having trouble processing your request right now. Please try again.",
        sender: 'ai',
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCrisisChoice = (choiceType, choiceTitle) => {
    const message = `I would like ${choiceType === 'legal' ? 'legal guidance and next steps' : 'emotional support and coping strategies'}. ${choiceTitle}`;
    handleSendMessage(message);
  };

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
        formType: suggestedForm.formType,
        ...emailData,
      });
      setEmailDialog(false);
      setEmailData({ recipientEmail: '', recipientName: '', message: '' });
      // Show success message
      const successMessage = {
        id: Date.now(),
        text: `Great! I've sent the ${suggestedForm.name} form to ${emailData.recipientEmail}.`,
        sender: 'ai',
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, successMessage]);
    } catch (error) {
      console.error('Error sending email:', error);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const renderMessage = ({ item }) => (
    <motion.div
      key={item.id}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3 }}
    >
      <Box
        sx={{
          display: 'flex',
          justifyContent: item.sender === 'user' ? 'flex-end' : 'flex-start',
          mb: 2,
        }}
      >
        <Paper
          sx={{
            p: 2,
            maxWidth: '70%',
            backgroundColor: item.sender === 'user' ? 'primary.main' : 'grey.100',
            color: item.sender === 'user' ? 'white' : 'text.primary',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
            <Avatar
              sx={{
                width: 24,
                height: 24,
                mr: 1,
                bgcolor: item.sender === 'user' ? 'white' : 'primary.main',
                color: item.sender === 'user' ? 'primary.main' : 'white',
              }}
            >
              {item.sender === 'user' ? <PersonIcon /> : <AIIcon />}
            </Avatar>
            <Typography variant="caption" sx={{ opacity: 0.7 }}>
              {item.sender === 'user' ? 'You' : 'Texas Paralegal AI'}
            </Typography>
          </Box>
          
          {/* Render text with clickable form links */}
          <Box sx={{ mb: 1 }}>
            {item.text.split(/(http:\/\/localhost:5050\/api\/forms\/[^\/]+\/download)/g).map((part, index) => {
              if (part.match(/http:\/\/localhost:5050\/api\/forms\/[^\/]+\/download/)) {
                const formType = part.split('/').pop();
                return (
                  <Button
                    key={index}
                    variant="contained"
                    size="small"
                    startIcon={<DownloadIcon />}
                    onClick={() => handleDownloadForm(formType)}
                    sx={{ 
                      mx: 0.5, 
                      my: 0.5,
                      fontSize: '0.8rem',
                      textTransform: 'none',
                      backgroundColor: item.sender === 'user' ? 'white' : 'primary.main',
                      color: item.sender === 'user' ? 'primary.main' : 'white',
                      '&:hover': {
                        backgroundColor: item.sender === 'user' ? 'grey.100' : 'primary.dark',
                      }
                    }}
                  >
                    Download {formType.replace('-', ' ')} Form
                  </Button>
                );
              }
              return (
                <Typography key={index} component="span" variant="body1">
                  {part}
                </Typography>
              );
            })}
          </Box>
          
          {item.suggestedForm && (
            <Card sx={{ mt: 2, backgroundColor: 'white' }}>
              <CardContent>
                <Typography variant="h6" color="primary">
                  {item.suggestedForm.name}
                </Typography>
                <Typography variant="body2" sx={{ mb: 2 }}>
                  {item.suggestedForm.description}
                </Typography>
                
                {item.suggestedForm.filingFee && (
                  <Typography variant="body2" sx={{ mb: 2, fontWeight: 'bold', color: 'green' }}>
                    💰 Filing Fee: {item.suggestedForm.filingFee}
                  </Typography>
                )}
                
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={<DownloadIcon />}
                    onClick={() => handleDownloadForm(item.suggestedForm.formType)}
                  >
                    Download Form
                  </Button>
                  <Button
                    size="small"
                    variant="contained"
                    startIcon={<EmailIcon />}
                    onClick={() => setEmailDialog(true)}
                  >
                    Email Form
                  </Button>
                </Box>
                
                <Typography variant="body2" sx={{ mt: 2, fontStyle: 'italic', color: 'text.secondary' }}>
                  💡 Tip: The AI will ask for your county to provide specific court information and filing instructions.
                </Typography>
              </CardContent>
            </Card>
          )}
          
          {/* Crisis Resources Display */}
          {item.crisisResources && item.crisisResources.length > 0 && (
            <Card sx={{ mt: 2, backgroundColor: '#fff3e0', border: '2px solid #ff9800' }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <Typography variant="h6" color="error" sx={{ fontWeight: 'bold' }}>
                    🚨 IMMEDIATE SUPPORT RESOURCES
                  </Typography>
                </Box>
                
                {item.crisisResources.map((resource, index) => (
                  <Box key={index} sx={{ mb: 2, p: 2, backgroundColor: 'white', borderRadius: 1 }}>
                    <Typography variant="h6" color="primary" sx={{ fontWeight: 'bold', mb: 1 }}>
                      {resource.name}
                    </Typography>
                    <Typography variant="body2" sx={{ mb: 1 }}>
                      {resource.description}
                    </Typography>
                    
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                      {resource.hotline && (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Typography variant="body2" sx={{ fontWeight: 'bold', color: 'error' }}>
                            📞 Hotline:
                          </Typography>
                          <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '1.1rem' }}>
                            {resource.hotline}
                          </Typography>
                        </Box>
                      )}
                      
                      {resource.textline && (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Typography variant="body2" sx={{ fontWeight: 'bold', color: 'error' }}>
                            💬 Text:
                          </Typography>
                          <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '1.1rem' }}>
                            {resource.textline}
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
                          sx={{ alignSelf: 'flex-start', mt: 1 }}
                        >
                          Visit Website
                        </Button>
                      )}
                    </Box>
                    
                    {/* Texas-specific resources */}
                    {resource.texasSpecific && (
                      <Box sx={{ mt: 2, p: 2, backgroundColor: '#e3f2fd', borderRadius: 1 }}>
                        <Typography variant="subtitle2" color="primary" sx={{ fontWeight: 'bold', mb: 1 }}>
                          🏛️ Texas-Specific Resources:
                        </Typography>
                        <Typography variant="body2" sx={{ mb: 1 }}>
                          {resource.texasSpecific.description}
                        </Typography>
                        
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                          {resource.texasSpecific.hotline && (
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <Typography variant="body2" sx={{ fontWeight: 'bold', color: 'primary' }}>
                                📞 Texas Hotline:
                              </Typography>
                              <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '1.1rem' }}>
                                {resource.texasSpecific.hotline}
                              </Typography>
                            </Box>
                          )}
                          
                          {resource.texasSpecific.website && (
                            <Button
                              size="small"
                              variant="contained"
                              href={resource.texasSpecific.website}
                              target="_blank"
                              rel="noopener noreferrer"
                              sx={{ alignSelf: 'flex-start', mt: 1 }}
                            >
                              Visit Texas Website
                            </Button>
                          )}
                        </Box>
                      </Box>
                    )}
                  </Box>
                ))}
                
                <Typography variant="body2" sx={{ mt: 2, fontStyle: 'italic', color: 'error', fontWeight: 'bold' }}>
                  ⚠️ If you're in immediate danger, call 911 immediately.
                </Typography>
              </CardContent>
            </Card>
          )}
          
          {/* Crisis Choice Options */}
          {item.crisisChoiceOptions && (
            <Card sx={{ mt: 2, backgroundColor: '#f3e5f5', border: '2px solid #9c27b0' }}>
              <CardContent>
                <Typography variant="h6" color="primary" sx={{ fontWeight: 'bold', mb: 2, textAlign: 'center' }}>
                  🤝 How Would You Like to Proceed?
                </Typography>
                <Typography variant="body2" sx={{ mb: 3, textAlign: 'center', color: 'text.secondary' }}>
                  Now that you have immediate support resources, what would be most helpful for you?
                </Typography>
                
                <Box sx={{ display: 'flex', gap: 2, flexDirection: { xs: 'column', sm: 'row' } }}>
                  {/* Legal Guidance Option */}
                  <Card 
                    sx={{ 
                      flex: 1, 
                      cursor: 'pointer',
                      transition: 'all 0.3s ease',
                      '&:hover': {
                        transform: 'translateY(-2px)',
                        boxShadow: 3,
                        backgroundColor: '#e8f5e8'
                      }
                    }}
                    onClick={() => handleCrisisChoice('legal', item.crisisChoiceOptions.legalGuidance.title)}
                  >
                    <CardContent sx={{ textAlign: 'center' }}>
                      <Typography variant="h4" sx={{ mb: 1 }}>
                        {item.crisisChoiceOptions.legalGuidance.icon}
                      </Typography>
                      <Typography variant="h6" color="primary" sx={{ fontWeight: 'bold', mb: 1 }}>
                        {item.crisisChoiceOptions.legalGuidance.title}
                      </Typography>
                      <Typography variant="body2" sx={{ mb: 2, color: 'text.secondary' }}>
                        {item.crisisChoiceOptions.legalGuidance.description}
                      </Typography>
                      
                      <Box sx={{ textAlign: 'left' }}>
                        {item.crisisChoiceOptions.legalGuidance.includes.map((item, index) => (
                          <Typography key={index} variant="body2" sx={{ mb: 0.5, display: 'flex', alignItems: 'center' }}>
                            <span style={{ marginRight: '8px' }}>✓</span>
                            {item}
                          </Typography>
                        ))}
                      </Box>
                      
                      <Button
                        variant="contained"
                        fullWidth
                        sx={{ mt: 2 }}
                        startIcon={<span>⚖️</span>}
                      >
                        Get Legal Guidance
                      </Button>
                    </CardContent>
                  </Card>
                  
                  {/* Emotional Support Option */}
                  <Card 
                    sx={{ 
                      flex: 1, 
                      cursor: 'pointer',
                      transition: 'all 0.3s ease',
                      '&:hover': {
                        transform: 'translateY(-2px)',
                        boxShadow: 3,
                        backgroundColor: '#fff3e0'
                      }
                    }}
                    onClick={() => handleCrisisChoice('emotional', item.crisisChoiceOptions.emotionalSupport.title)}
                  >
                    <CardContent sx={{ textAlign: 'center' }}>
                      <Typography variant="h4" sx={{ mb: 1 }}>
                        {item.crisisChoiceOptions.emotionalSupport.icon}
                      </Typography>
                      <Typography variant="h6" color="primary" sx={{ fontWeight: 'bold', mb: 1 }}>
                        {item.crisisChoiceOptions.emotionalSupport.title}
                      </Typography>
                      <Typography variant="body2" sx={{ mb: 2, color: 'text.secondary' }}>
                        {item.crisisChoiceOptions.emotionalSupport.description}
                      </Typography>
                      
                      <Box sx={{ textAlign: 'left' }}>
                        {item.crisisChoiceOptions.emotionalSupport.includes.map((item, index) => (
                          <Typography key={index} variant="body2" sx={{ mb: 0.5, display: 'flex', alignItems: 'center' }}>
                            <span style={{ marginRight: '8px' }}>✓</span>
                            {item}
                          </Typography>
                        ))}
                      </Box>
                      
                      <Button
                        variant="contained"
                        fullWidth
                        sx={{ mt: 2, backgroundColor: '#4caf50' }}
                        startIcon={<span>💚</span>}
                      >
                        Get Emotional Support
                      </Button>
                    </CardContent>
                  </Card>
                </Box>
                
                <Typography variant="body2" sx={{ mt: 2, fontStyle: 'italic', color: 'text.secondary', textAlign: 'center' }}>
                  💡 You can always ask for the other option later. Both are available to help you.
                </Typography>
              </CardContent>
            </Card>
          )}
          
          {/* Therapeutic Resources Display */}
          {item.therapeuticResources && item.therapeuticResources.length > 0 && (
            <Card sx={{ mt: 2, backgroundColor: '#e8f5e8', border: '2px solid #4caf50' }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <Typography variant="h6" color="primary" sx={{ fontWeight: 'bold' }}>
                    💚 Emotional Support & Self-Care
                  </Typography>
                </Box>
                
                {item.therapeuticResources.map((resource, index) => (
                  <Box key={index} sx={{ mb: 2, p: 2, backgroundColor: 'white', borderRadius: 1 }}>
                    <Typography variant="h6" color="primary" sx={{ fontWeight: 'bold', mb: 1 }}>
                      {resource.name}
                    </Typography>
                    
                    {resource.techniques && (
                      <Box>
                        {resource.techniques.map((technique, techIndex) => (
                          <Box key={techIndex} sx={{ mb: 2 }}>
                            <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 1 }}>
                              {technique.name}
                            </Typography>
                            <Typography variant="body2" sx={{ mb: 1 }}>
                              {technique.description}
                            </Typography>
                            {technique.steps && (
                              <Box sx={{ pl: 2 }}>
                                {technique.steps.map((step, stepIndex) => (
                                  <Typography key={stepIndex} variant="body2" sx={{ mb: 0.5 }}>
                                    {stepIndex + 1}. {step}
                                  </Typography>
                                ))}
                              </Box>
                            )}
                          </Box>
                        ))}
                      </Box>
                    )}
                    
                    {resource.strategies && (
                      <Box>
                        {resource.strategies.map((strategy, stratIndex) => (
                          <Box key={stratIndex} sx={{ mb: 2 }}>
                            <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 1 }}>
                              {strategy.name}
                            </Typography>
                            <Typography variant="body2" sx={{ mb: 1 }}>
                              {strategy.description}
                            </Typography>
                            {strategy.steps && (
                              <Box sx={{ pl: 2 }}>
                                {strategy.steps.map((step, stepIndex) => (
                                  <Typography key={stepIndex} variant="body2" sx={{ mb: 0.5 }}>
                                    {stepIndex + 1}. {step}
                                  </Typography>
                                ))}
                              </Box>
                            )}
                          </Box>
                        ))}
                      </Box>
                    )}
                    
                    {resource.practices && (
                      <Box>
                        {resource.practices.map((practice, pracIndex) => (
                          <Box key={pracIndex} sx={{ mb: 2 }}>
                            <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 1 }}>
                              {practice.name}
                            </Typography>
                            <Typography variant="body2" sx={{ mb: 1 }}>
                              {practice.description}
                            </Typography>
                            {practice.activities && (
                              <Box sx={{ pl: 2 }}>
                                {practice.activities.map((activity, actIndex) => (
                                  <Typography key={actIndex} variant="body2" sx={{ mb: 0.5 }}>
                                    • {activity}
                                  </Typography>
                                ))}
                              </Box>
                            )}
                          </Box>
                        ))}
                      </Box>
                    )}
                  </Box>
                ))}
                
                <Typography variant="body2" sx={{ mt: 2, fontStyle: 'italic', color: 'primary', fontWeight: 'bold' }}>
                  💡 Remember: Taking care of your emotional well-being is just as important as handling legal matters.
                </Typography>
              </CardContent>
            </Card>
          )}
          
          {/* Law Firms Display */}
          {item.lawFirms && item.lawFirms.length > 0 && (
            <Card sx={{ mt: 2, backgroundColor: '#e3f2fd', border: '2px solid #2196f3' }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <Typography variant="h6" color="primary" sx={{ fontWeight: 'bold' }}>
                    ⚖️ Top-Rated Law Firms in Your Area
                  </Typography>
                </Box>
                
                <Typography variant="body2" sx={{ mb: 3, color: 'text.secondary', fontStyle: 'italic' }}>
                  Here are some highly-rated attorneys with excellent reviews. I recommend contacting multiple attorneys to find the best fit for your situation.
                </Typography>
                
                {item.lawFirms.map((firm, index) => (
                  <Card key={index} sx={{ mb: 2, backgroundColor: 'white' }}>
                    <CardContent>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                        <Typography variant="h6" color="primary" sx={{ fontWeight: 'bold' }}>
                          {firm.name}
                        </Typography>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Typography variant="body2" sx={{ fontWeight: 'bold', color: '#ff9800' }}>
                            ⭐ {firm.rating}
                          </Typography>
                          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                            ({firm.reviews} reviews)
                          </Typography>
                        </Box>
                      </Box>
                      
                      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, mb: 2 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Typography variant="body2" sx={{ fontWeight: 'bold', color: 'text.secondary' }}>
                            📍 Address:
                          </Typography>
                          <Typography variant="body2">
                            {firm.address}
                          </Typography>
                        </Box>
                        
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Typography variant="body2" sx={{ fontWeight: 'bold', color: 'text.secondary' }}>
                            📞 Phone:
                          </Typography>
                          <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
                            {firm.phone}
                          </Typography>
                        </Box>
                        
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Typography variant="body2" sx={{ fontWeight: 'bold', color: 'text.secondary' }}>
                            💼 Experience:
                          </Typography>
                          <Typography variant="body2">
                            {firm.experience}
                          </Typography>
                        </Box>
                        
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Typography variant="body2" sx={{ fontWeight: 'bold', color: 'text.secondary' }}>
                            🗣️ Languages:
                          </Typography>
                          <Typography variant="body2">
                            {firm.languages.join(', ')}
                          </Typography>
                        </Box>
                        
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Typography variant="body2" sx={{ fontWeight: 'bold', color: 'text.secondary' }}>
                            💬 Consultation:
                          </Typography>
                          <Typography variant="body2" sx={{ color: 'green', fontWeight: 'bold' }}>
                            {firm.consultation}
                          </Typography>
                        </Box>
                      </Box>
                      
                      <Box sx={{ mb: 2 }}>
                        <Typography variant="body2" sx={{ fontWeight: 'bold', color: 'text.secondary', mb: 1 }}>
                          🎯 Specialties:
                        </Typography>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                          {firm.specialties.map((specialty, specIndex) => (
                            <Chip
                              key={specIndex}
                              label={specialty}
                              size="small"
                              variant="outlined"
                              color="primary"
                            />
                          ))}
                        </Box>
                      </Box>
                      
                      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                        {firm.website && (
                          <Button
                            size="small"
                            variant="contained"
                            href={firm.website}
                            target="_blank"
                            rel="noopener noreferrer"
                            startIcon={<span>🌐</span>}
                          >
                            Visit Website
                          </Button>
                        )}
                        
                        <Button
                          size="small"
                          variant="outlined"
                          href={`tel:${firm.phone}`}
                          startIcon={<span>📞</span>}
                        >
                          Call Now
                        </Button>
                      </Box>
                    </CardContent>
                  </Card>
                ))}
                
                <Typography variant="body2" sx={{ mt: 2, fontStyle: 'italic', color: 'primary', fontWeight: 'bold' }}>
                  💡 Important: This information is provided for your convenience. Always verify credentials and check the State Bar of Texas website for additional attorney listings.
                </Typography>
              </CardContent>
            </Card>
          )}
        </Paper>
      </Box>
    </motion.div>
  );

  return (
    <Box sx={{ height: 'calc(100vh - 64px)', display: 'flex', flexDirection: 'column' }}>
      {/* Chat Messages */}
      <Box sx={{ flexGrow: 1, overflow: 'auto', p: 2 }}>
        <AnimatePresence>
          {messages.map((message) => (
            renderMessage({ item: message }))
          )}
        </AnimatePresence>
        
        {isLoading && (
          <Box sx={{ display: 'flex', justifyContent: 'flex-start', mb: 2 }}>
            <Paper sx={{ p: 2, backgroundColor: 'grey.100' }}>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <CircularProgress size={20} sx={{ mr: 1 }} />
                <Typography variant="body2">AI is thinking...</Typography>
              </Box>
            </Paper>
          </Box>
        )}
        
        <div ref={messagesEndRef} />
      </Box>

      {/* Input Area */}
      <Box sx={{ p: 2, borderTop: 1, borderColor: 'divider' }}>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <TextField
            fullWidth
            multiline
            maxRows={4}
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Ask me about Texas legal forms, procedures, or any legal questions..."
            variant="outlined"
            size="small"
          />
          <Button
            variant="contained"
            onClick={handleSendMessage}
            disabled={!inputMessage.trim() || isLoading}
            sx={{ minWidth: 56 }}
          >
            <SendIcon />
          </Button>
        </Box>
      </Box>

      {/* Email Dialog */}
      <Dialog open={emailDialog} onClose={() => setEmailDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Email Legal Form</DialogTitle>
        <DialogContent>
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

export default ChatInterface; 