import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  Alert,
} from 'react-native';
import {
  Card,
  Title,
  Paragraph,
  Button,
  Chip,
  Searchbar,
  Portal,
  Modal,
  TextInput,
  Text,
} from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialIcons';
import axios from 'axios';
import Share from 'react-native-share';

const API_BASE_URL = 'http://localhost:3001'; // Change to your server URL

const FormsScreen = () => {
  const [forms, setForms] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [emailModal, setEmailModal] = useState(false);
  const [selectedForm, setSelectedForm] = useState(null);
  const [emailData, setEmailData] = useState({
    recipientEmail: '',
    recipientName: '',
    message: '',
  });

  useEffect(() => {
    fetchForms();
  }, []);

  const fetchForms = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/forms`);
      setForms(Object.entries(response.data).map(([key, form]) => ({
        ...form,
        key,
      })));
    } catch (error) {
      console.error('Error fetching forms:', error);
      Alert.alert('Error', 'Failed to load forms');
    }
  };

  const handleDownloadForm = async (formKey) => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/forms/${formKey}/download`, {
        responseType: 'blob',
      });
      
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
        formType: selectedForm.key,
        ...emailData,
      });
      setEmailModal(false);
      setEmailData({ recipientEmail: '', recipientName: '', message: '' });
      setSelectedForm(null);
      Alert.alert('Success', 'Form sent successfully!');
    } catch (error) {
      console.error('Error sending email:', error);
      Alert.alert('Error', 'Failed to send email');
    }
  };

  const filteredForms = forms.filter(form =>
    form.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    form.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const renderForm = ({ item }) => (
    <Card style={styles.formCard}>
      <Card.Content>
        <View style={styles.formHeader}>
          <Icon name="description" size={24} color="#1976d2" />
          <Title style={styles.formTitle}>{item.name}</Title>
        </View>
        
        <Paragraph style={styles.formDescription}>
          {item.description}
        </Paragraph>
        
        <View style={styles.requirementsContainer}>
          <Text style={styles.requirementsTitle}>Requirements:</Text>
          <View style={styles.chipsContainer}>
            {item.requirements.map((req, idx) => (
              <Chip
                key={idx}
                style={styles.requirementChip}
                textStyle={styles.chipText}
                icon="check-circle"
              >
                {req}
              </Chip>
            ))}
          </View>
        </View>
        
        <View style={styles.formActions}>
          <Button
            mode="outlined"
            icon="download"
            onPress={() => handleDownloadForm(item.key)}
            style={styles.formButton}
          >
            Download
          </Button>
          <Button
            mode="contained"
            icon="email"
            onPress={() => {
              setSelectedForm(item);
              setEmailModal(true);
            }}
            style={styles.formButton}
          >
            Email
          </Button>
        </View>
      </Card.Content>
    </Card>
  );

  return (
    <View style={styles.container}>
      <Searchbar
        placeholder="Search forms by name or description..."
        onChangeText={setSearchQuery}
        value={searchQuery}
        style={styles.searchbar}
      />
      
      <FlatList
        data={filteredForms}
        renderItem={renderForm}
        keyExtractor={item => item.key}
        contentContainerStyle={styles.formsList}
        showsVerticalScrollIndicator={false}
      />

      {/* Email Modal */}
      <Portal>
        <Modal
          visible={emailModal}
          onDismiss={() => setEmailModal(false)}
          contentContainerStyle={styles.modalContainer}
        >
          <Card>
            <Card.Content>
              <Title>Email {selectedForm?.name}</Title>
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
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  searchbar: {
    margin: 16,
    elevation: 2,
  },
  formsList: {
    padding: 16,
  },
  formCard: {
    marginBottom: 16,
    elevation: 2,
  },
  formHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  formTitle: {
    marginLeft: 8,
    fontSize: 18,
    color: '#1976d2',
  },
  formDescription: {
    marginBottom: 16,
    color: '#666',
  },
  requirementsContainer: {
    marginBottom: 16,
  },
  requirementsTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#333',
  },
  chipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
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

export default FormsScreen; 