import React, { useState } from 'react';
import { View, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, Alert } from 'react-native';
import { TextInput, Button, Title, Text, Paragraph, IconButton } from 'react-native-paper';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabase';

const OnboardingScreen = ({ navigation }) => {
  const [fullName, setFullName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSaveProfile = async () => {
    if (!fullName || !businessName || !email) {
      return Alert.alert("Atención", "Por favor completa todos los campos");
    }

    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      // Si hay usuario (conectado a Supabase real)
      if (user) {
        const { error } = await supabase
          .from('profiles')
          .upsert([{ 
            id: user.id, 
            full_name: fullName, 
            business_name: businessName, 
            email: email 
          }]);
        if (error) throw error;
      }

      // Guardamos localmente para la simulación
      await AsyncStorage.setItem('business_name', businessName);

      // Si estamos en modo demo o terminó con éxito
      navigation.replace('BusinessType');
    } catch (error) {
      // Fallback para que no se trabe en el desarrollo si falla Supabase
      console.log("Error de Supabase:", error.message);
      navigation.replace('BusinessType');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'padding'}
      style={styles.container}
    >
      <ScrollView 
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.topBar}>
          <IconButton
            icon="arrow-left"
            iconColor="#FFFFFF"
            size={28}
            onPress={() => navigation.goBack()}
          />
        </View>

        <View style={styles.header}>
          <Title style={styles.title}>Cuéntanos más de ti</Title>
          <Paragraph style={styles.subtitle}>
            Completa tu información básica para personalizar tu experiencia de facturación.
          </Paragraph>
        </View>

        <View style={styles.form}>
          <TextInput
            label="Tu nombre completo"
            value={fullName}
            onChangeText={setFullName}
            mode="outlined"
            style={styles.input}
            textColor="#000000"
            theme={{ colors: { primary: '#2196F3', outline: '#2196F3' } }}
          />

          <TextInput
            label="Nombre de tu negocio"
            value={businessName}
            onChangeText={setBusinessName}
            mode="outlined"
            style={styles.input}
            textColor="#000000"
            theme={{ colors: { primary: '#2196F3', outline: '#2196F3' } }}
          />

          <TextInput
            label="Correo electrónico"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            mode="outlined"
            style={styles.input}
            textColor="#000000"
            theme={{ colors: { primary: '#2196F3', outline: '#2196F3' } }}
          />

          <Button
            mode="contained"
            onPress={handleSaveProfile}
            loading={loading}
            style={styles.button}
            contentStyle={styles.buttonContent}
            labelStyle={styles.buttonLabel}
          >
            Continuar
          </Button>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#001F3F',
  },
  topBar: {
    marginBottom: 20,
    marginLeft: -10, // Compensa el padding del contenedor
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 25,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 20,
  },
  header: {
    marginBottom: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: '#B0BEC5',
    lineHeight: 22,
  },
  form: {
    width: '100%',
  },
  input: {
    marginBottom: 20,
    backgroundColor: '#FFFFFF',
    height: 58,
  },
  button: {
    backgroundColor: '#2196F3',
    borderRadius: 12,
    marginTop: 10,
    elevation: 4,
  },
  buttonContent: {
    height: 58,
  },
  buttonLabel: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
});

export default OnboardingScreen;
