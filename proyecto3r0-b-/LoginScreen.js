import React, { useState, useRef } from 'react';
import { View, StyleSheet, Alert, KeyboardAvoidingView, Platform, TextInput as RNTextInput } from 'react-native';
import { TextInput, Button, Text, Title, Paragraph } from 'react-native-paper';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabase';

const LoginScreen = ({ navigation }) => {
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState(['', '', '', '']); // Estado para 4 dígitos
  const [sent, setSent] = useState(false); // Para saber si ya enviamos el SMS
  const [loading, setLoading] = useState(false);

  const inputRefs = useRef([]); // Referencias para saltar entre cuadritos

  // Enviar código SMS
  const handleSendOTP = async () => {
    if (phone.length < 7) return Alert.alert("Error", "Ingresa un número válido");
    
    setLoading(true);
    // Simulamos latencia de red
    setTimeout(() => {
      setLoading(false);
      setSent(true);
      Alert.alert("Demo Mode", "Código enviado. Usa: 5678");
    }, 1500);
  };

  // Verificar código (Simulado)
  const handleVerifyOTP = async () => {
    const code = otp.join('');
    if (code.length < 4) return Alert.alert("Error", "Completa el código");

    setLoading(true);
    try {
      if (code === '5678') {
        // Intentamos el inicio de sesión anónimo
        const { error } = await supabase.auth.signInAnonymously();
        
        if (error) {
          return Alert.alert("Error de Supabase", error.message + "\n\nTip: Verifica si activaste 'Anonymous Sign-ins' en el Dashboard de Supabase.");
        }

        await AsyncStorage.setItem('isDemoMode', 'true');
        navigation.replace('Welcome');
      } else {
        Alert.alert("Error", "Código incorrecto. Intenta con 5678");
      }
    } catch (error) {
      Alert.alert("Error de Conexión", error.message);
    } finally {
      setLoading(false);
    }
  };

  // Manejar el cambio en cada cuadrito
  const handleOtpChange = (value, index) => {
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    // Si escribe algo, pasa al siguiente cuadrito
    if (value && index < 3) {
      inputRefs.current[index + 1].focus();
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <View style={styles.content}>
        <View style={styles.header}>
          <Title style={styles.title}>
            {sent ? 'Verifica tu número' : 'Ingresa tu número'}
          </Title>
          <Paragraph style={styles.subtitle}>
            {sent
              ? `Introduce el código de 4 dígitos que enviamos al +57 ${phone}`
              : 'Te enviaremos un código de confirmación por SMS para validar tu cuenta.'}
          </Paragraph>
        </View>

        {!sent ? (
          <View style={styles.form}>
            <TextInput
              label="Número de celular"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              mode="outlined"
              style={styles.input}
              placeholder="Ej: 300 123 4567"
              textColor="#000000"
              theme={{ colors: { primary: '#2196F3', outline: '#2196F3' } }}
            />
            <Button
              mode="contained"
              onPress={handleSendOTP}
              loading={loading}
              style={styles.button}
              contentStyle={styles.buttonContent}
              labelStyle={styles.buttonLabel}
            >
              Enviar código
            </Button>
          </View>
        ) : (
          <View style={styles.form}>
            <View style={styles.otpContainer}>
              {otp.map((digit, index) => (
                <RNTextInput
                  key={index}
                  ref={(el) => (inputRefs.current[index] = el)}
                  style={styles.otpInput}
                  maxLength={1}
                  keyboardType="number-pad"
                  value={digit}
                  onChangeText={(value) => handleOtpChange(value, index)}
                  onKeyPress={({ nativeEvent }) => {
                    // Si borra, regresa al anterior
                    if (nativeEvent.key === 'Backspace' && !otp[index] && index > 0) {
                      inputRefs.current[index - 1].focus();
                    }
                  }}
                />
              ))}
            </View>

            <Button
              mode="contained"
              onPress={handleVerifyOTP}
              loading={loading}
              style={styles.button}
              contentStyle={styles.buttonContent}
              labelStyle={styles.buttonLabel}
            >
              Ingresar
            </Button>
            <Button
              mode="text"
              onPress={() => setSent(false)}
              textColor="#B0BEC5"
              style={{ marginTop: 15 }}
            >
              Cambiar número de celular
            </Button>
          </View>
        )}
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#001F3F',
  },
  content: {
    flex: 1,
    paddingHorizontal: 30,
    justifyContent: 'center',
  },
  header: {
    marginBottom: 50,
  },
  title: {
    fontSize: 30,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 12,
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
    marginBottom: 30,
    backgroundColor: '#FFFFFF',
    height: 58,
  },
  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 40,
  },
  otpInput: {
    width: '22%',
    height: 65,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#000000',
    borderWidth: 2,
    borderColor: '#2196F3',
  },
  button: {
    backgroundColor: '#2196F3',
    borderRadius: 12,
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

export default LoginScreen;
