import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabase';

const SplashScreen = ({ navigation }) => {
  useEffect(() => {
    const checkSession = async () => {
      try {
        // Primero revisamos si es una sesión simulada (Demo)
        const isDemo = await AsyncStorage.getItem('isDemoMode');
        const localBusiness = await AsyncStorage.getItem('business_name');
        const localCategory = await AsyncStorage.getItem('category');

        if (isDemo === 'true' && localBusiness && localCategory) {
          return navigation.replace('Menu');
        }

        // 1. Verificamos si hay una sesión activa
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();

        if (sessionError || !session) {
          return navigation.replace('Login');
        }

        // 2. Si hay sesión, verificamos si ya completó el perfil
        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('business_name, category')
          .eq('id', session.user.id)
          .single();

        // Si hay error en el perfil o faltan datos, lo mandamos a completar el registro
        if (profileError || !profile || !profile.business_name || !profile.category) {
          navigation.replace('Welcome');
        } else {
          navigation.replace('Menu');
        }
      } catch (error) {
        console.log("Error en Splash:", error.message);
        // Fallback: Si algo falla (red, error de query), mandamos al Login para no bloquear al usuario
        navigation.replace('Login');
      }
    };

    const timer = setTimeout(checkSession, 4000);
    return () => clearTimeout(timer); // Limpieza del timer
  }, [navigation]);

  return (
    <View style={styles.container}>
      <Image 
        source={{ uri: 'https://cdn-icons-png.flaticon.com/512/11516/11516460.png' }} 
        style={styles.logo}
        resizeMode="contain"
      />
      <Text style={styles.logoText}>3ro b proyecto</Text>
      <Text style={styles.subtitle}>Gestión de Facturas</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#001F3F', // Azul Marino
    justifyContent: 'center',
    alignItems: 'center',
  },
  logo: {
    width: 120,
    height: 120,
    marginBottom: 20,
  },
  logoText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
  },
  subtitle: {
    color: '#fff',
    marginTop: 10,
  },
});

export default SplashScreen;
