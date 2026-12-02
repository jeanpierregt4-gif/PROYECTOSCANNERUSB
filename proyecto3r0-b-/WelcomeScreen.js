import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Dimensions } from 'react-native';
import { Title, Text, Button, Avatar } from 'react-native-paper';

const { width, height } = Dimensions.get('window');

const WelcomeScreen = ({ navigation }) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 5,
        tension: 40,
        useNativeDriver: true,
      })
    ]).start();
  }, []);

  return (
    <View style={styles.container}>
      <Animated.View style={[
        styles.content, 
        { opacity: fadeAnim, transform: [{ translateY: slideAnim }, { scale: scaleAnim }] }
      ]}>
        <Avatar.Icon size={120} icon="rocket-launch" backgroundColor="#2196F3" color="#FFF" style={styles.icon} />
        <Title style={styles.title}>¡Bienvenido a 3ro B!</Title>
        <Text style={styles.description}>
          La herramienta definitiva para digitalizar tu negocio. Gestiona inventario, clientes y factura en segundos como todo un profesional.
        </Text>
        
        <View style={styles.features}>
          <Text style={styles.featureItem}>✅ Facturación PDF profesional</Text>
          <Text style={styles.featureItem}>✅ Control de Inventario real</Text>
          <Text style={styles.featureItem}>✅ Reportes de Ventas y Gastos</Text>
        </View>
      </Animated.View>

      <View style={styles.footer}>
        <Button 
          mode="contained" 
          onPress={() => navigation.replace('Onboarding')}
          style={styles.button}
          contentStyle={styles.btnContent}
        >
          Comenzar ahora
        </Button>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#001F3F', padding: width * 0.1, justifyContent: 'center' },
  content: { alignItems: 'center', width: '100%', paddingBottom: 100 },
  icon: { marginBottom: 30, elevation: 10 },
  title: { color: '#FFF', fontSize: width * 0.09, fontWeight: 'bold', textAlign: 'center', marginBottom: 20 },
  description: { color: '#B0BEC5', fontSize: width * 0.045, textAlign: 'center', lineHeight: 24, marginBottom: 40, paddingHorizontal: 10 },
  features: { alignSelf: 'flex-start', marginLeft: 20 },
  featureItem: { color: '#FFF', fontSize: width * 0.042, marginBottom: 12, fontWeight: '500' },
  footer: { position: 'absolute', bottom: height * 0.06, left: 30, right: 30 },
  button: { backgroundColor: '#2196F3', borderRadius: 18, elevation: 5 },
  btnContent: { height: 60 },
});

export default WelcomeScreen;