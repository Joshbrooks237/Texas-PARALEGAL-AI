import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import {
  TextInput,
  Button,
  Card,
  Title,
  Paragraph,
  Chip,
  Portal,
  Modal,
  Text,
} from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialIcons';
import axios from 'axios';
import Share from 'react-native-share';

const API_BASE_URL = 'http://localhost:5050'; // Change to your server URL

const ChatScreen = () => {
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [suggestedForm, setSuggestedForm] = useState(null);
  const [emailModal, setEmailModal] = useState(false);
  const [emailData, setEmailData] = useState({
    recipientEmail: '',
    recipientName: '',
    message: '',
  });
  const flatListRef = useRef(null);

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

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || isLoading) return;

    const userMessage = {
      id: Date.now(),
      text: inputMessage,
      sender: 'user',
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsLoading(true);

    try {
      const response = await axios.post(`${API_BASE_URL}/api/chat`, {
        message: inputMessage,
      });

      const aiMessage = {
        id: Date.now() + 1,
        text: response.data.response,
        sender: 'ai',
        timestamp: new Date(),
        suggestedForm: response.data.suggestedForm,
      };

      setMessages(prev => [...prev, aiMessage]);
      setSuggestedForm(response.data.suggestedForm);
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

  const handleDownloadForm = async (formType) => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/forms/${formType}/download`, {
        responseType: 'blob',
      });
      
      // For mobile, we'll share the form instead of downloading
      const shareOptions = {
        title: 'Texas Legal Form',
        message: 'Here is your requested legal form',
        url: `data:application/pdf;base64,${response.data}`,
        type: 'application/pdf',
      };
      
      await Share.open(shareOptions);
    } catch (error) {
      console.error('Error sharing form:', error);
      Alert.alert('Error', 'Failed to share the form');
    }
  };

  const handleEmailForm = async () => {
    try {
      await axios.post(`${API_BASE_URL}/api/email-form`, {
        formType: suggestedForm.formType,
        ...emailData,
      });
      setEmailModal(false);
      setEmailData({ recipientEmail: '', recipientName: '', message: '' });
      
      const successMessage = {
        id: Date.now(),
        text: `Great! I've sent the ${suggestedForm.name} form to ${emailData.recipientEmail}.`,
        sender: 'ai',
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, successMessage]);
    } catch (error) {
      console.error('Error sending email:', error);
      Alert.alert('Error', 'Failed to send email');
    }
  };

  const renderMessage = ({ item }) => (
    <View style={[
      styles.messageContainer,
      item.sender === 'user' ? styles.userMessage : styles.aiMessage
    ]}>
      <Card style={[
        styles.messageCard,
        item.sender === 'user' ? styles.userCard : styles.aiCard
      ]}>
        <Card.Content>
          <View style={styles.messageHeader}>
            <Icon
              name={item.sender === 'user' ? 'person' : 'smart-toy'}
              size={20}
              color={item.sender === 'user' ? '#1976d2' : '#666'}
            />
            <Text style={styles.senderText}>
              {item.sender === 'user' ? 'You' : 'Texas Paralegal AI'}
            </Text>
          </View>
          <Paragraph style={styles.messageText}>{item.text}</Paragraph>
          
          {item.suggestedForm && (
            <Card style={styles.formCard}>
              <Card.Content>
                <Title style={styles.formTitle}>{item.suggestedForm.name}</Title>
                <Paragraph style={styles.formDescription}>
                  {item.suggestedForm.description}
                </Paragraph>
                
                <View style={styles.requirementsContainer}>
                  <Text style={styles.requirementsTitle}>Requirements:</Text>
                  {item.suggestedForm.requirements.map((req, idx) => (
                    <Chip key={idx} style={styles.requirementChip} textStyle={styles.chipText}>
                      {req}
                    </Chip>
                  ))}
                </View>
                
                <View style={styles.formActions}>
                  <Button
                    mode="outlined"
                    icon="download"
                    onPress={() => handleDownloadForm(item.suggestedForm.formType)}
                    style={styles.formButton}
                  >
                    Download
                  </Button>
                  <Button
                    mode="contained"
                    icon="email"
                    onPress={() => setEmailModal(true)}
                    style={styles.formButton}
                  >
                    Email
                  </Button>
                </View>
              </Card.Content>
            </Card>
          )}
        </Card.Content>
      </Card>
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <FlatList
        ref={flatListRef}
        data={messages}
        renderItem={renderMessage}
        keyExtractor={item => item.id.toString()}
        style={styles.messagesList}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd()}
        onLayout={() => flatListRef.current?.scrollToEnd()}
      />
      
      {isLoading && (
        <View style={styles.loadingContainer}>
          <Card style={styles.loadingCard}>
            <Card.Content>
              <View style={styles.loadingContent}>
                <Icon name="hourglass-empty" size={20} color="#666" />
                <Text style={styles.loadingText}>AI is thinking...</Text>
              </View>
            </Card.Content>
          </Card>
        </View>
      )}
      
      <View style={styles.inputContainer}>
        <TextInput
          mode="outlined"
          value={inputMessage}
          onChangeText={setInputMessage}
          placeholder="Ask me about Texas legal forms, procedures, or any legal questions..."
          multiline
          style={styles.textInput}
          right={
            <TextInput.Icon
              icon="send"
              onPress={handleSendMessage}
              disabled={!inputMessage.trim() || isLoading}
            />
          }
        />
      </View>

      {/* Email Modal */}
      <Portal>
        <Modal
          visible={emailModal}
          onDismiss={() => setEmailModal(false)}
          contentContainerStyle={styles.modalContainer}
        >
          <Card>
            <Card.Content>
              <Title>Email Legal Form</Title>
              <TextInput
                mode="outlined"
                label="Recipient Name"
                value={emailData.recipientName}
                onChangeText={(text) => setEmailData(prev => ({ ...prev, recipientName: text }))}
                style={styles.modalInput}
              />
              <TextInput
                mode="outlined"
                label="Recipient Email"
                value={emailData.recipientEmail}
                onChangeText={(text) => setEmailData(prev => ({ ...prev, recipientEmail: text }))}
                keyboardType="email-address"
                style={styles.modalInput}
              />
              <TextInput
                mode="outlined"
                label="Message (optional)"
                value={emailData.message}
                onChangeText={(text) => setEmailData(prev => ({ ...prev, message: text }))}
                multiline
                numberOfLines={3}
                style={styles.modalInput}
              />
              <View style={styles.modalActions}>
                <Button onPress={() => setEmailModal(false)}>Cancel</Button>
                <Button mode="contained" onPress={handleEmailForm}>
                  Send Form
                </Button>
              </View>
            </Card.Content>
          </Card>
        </Modal>
      </Portal>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  messagesList: {
    flex: 1,
    padding: 16,
  },
  messageContainer: {
    marginBottom: 16,
  },
  userMessage: {
    alignItems: 'flex-end',
  },
  aiMessage: {
    alignItems: 'flex-start',
  },
  messageCard: {
    maxWidth: '80%',
  },
  userCard: {
    backgroundColor: '#1976d2',
  },
  aiCard: {
    backgroundColor: '#ffffff',
  },
  messageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  senderText: {
    marginLeft: 8,
    fontSize: 12,
    opacity: 0.7,
  },
  messageText: {
    color: '#000000',
  },
  formCard: {
    marginTop: 16,
    backgroundColor: '#ffffff',
  },
  formTitle: {
    fontSize: 16,
    color: '#1976d2',
  },
  formDescription: {
    marginBottom: 12,
  },
  requirementsContainer: {
    marginBottom: 16,
  },
  requirementsTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  requirementChip: {
    marginRight: 8,
    marginBottom: 4,
  },
  chipText: {
    fontSize: 12,
  },
  formActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  formButton: {
    flex: 1,
    marginHorizontal: 4,
  },
  loadingContainer: {
    padding: 16,
  },
  loadingCard: {
    backgroundColor: '#f0f0f0',
  },
  loadingContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  loadingText: {
    marginLeft: 8,
    color: '#666',
  },
  inputContainer: {
    padding: 16,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  textInput: {
    backgroundColor: '#ffffff',
  },
  modalContainer: {
    backgroundColor: 'white',
    padding: 20,
    margin: 20,
    borderRadius: 8,
  },
  modalInput: {
    marginBottom: 16,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
  },
});

export default ChatScreen; 