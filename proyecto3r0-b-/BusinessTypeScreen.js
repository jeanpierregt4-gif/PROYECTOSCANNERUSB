import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView, Alert, Platform } from 'react-native';
import { Title, Text, Button, Card, Avatar, IconButton } from 'react-native-paper';
import { supabase } from './supabase';

const BusinessTypeScreen = ({ navigation }) => {
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(false);

  const options = [
    { id: 'product', title: 'Productos', desc: 'Venta de artículos, ropa, tecnología, etc.', icon: 'package-variant-closed' },
    { id: 'service', title: 'Servicios', desc: 'Consultorías, reparaciones, limpieza, etc.', icon: 'hammer-wrench' },
    { id: 'food', title: 'Comida o preparación', desc: 'Restaurantes, panaderías, catering.', icon: 'food' },
    { id: 'none', title: 'Ninguno / Otro', desc: 'Mi negocio no entra en estas categorías.', icon: 'help-circle' },
  ];

  const handleContinue = async () => {
    if (!selected) return Alert.alert("Atención", "Por favor selecciona una opción");
    
    setLoading(true);
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      
      if (userError || !user) throw new Error("No se pudo obtener el usuario");

      const { error } = await supabase
        .from('profiles')
        .update({ business_type: selected })
        .eq('id', user.id);

      if (error) throw error;

      navigation.navigate('BusinessCategory', { businessType: selected });
    } catch (error) {
      // Fallback para que no se trabe en el desarrollo si falla Supabase
      console.log("Error de Supabase al actualizar business_type:", error.message);
      navigation.navigate('BusinessCategory', { businessType: selected }); // Navega de todas formas para probar el flujo
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <IconButton
          icon="arrow-left"
          iconColor="#FFFFFF"
          size={28}
          onPress={() => navigation.goBack()}
        />
      </View>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Title style={styles.whiteText}>¿A qué se dedica tu negocio?</Title>
        <Text style={styles.subtitle}>Esto nos ayudará a personalizar tu experiencia.</Text>

        {options.map((item) => (
          <TouchableOpacity
            key={item.id}
            onPress={() => setSelected(item.id)}
            activeOpacity={0.8}
          >
            <Card
              style={[
                styles.card,
                selected === item.id && styles.cardSelected
              ]}
            >
              <Card.Content style={styles.cardContent}>
                <Avatar.Icon 
                  size={40} 
                  icon={item.icon} 
                  color={selected === item.id ? "#FFFFFF" : "#2196F3"}
                  style={{ backgroundColor: selected === item.id ? '#1E88E5' : '#E3F2FD', marginRight: 15 }}
                />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.cardTitle, selected === item.id && styles.whiteTextBold]}>
                    {item.title}
                  </Text>
                  <Text style={styles.cardDesc}>{item.desc}</Text>
                </View>
                <Avatar.Icon 
                  size={30} 
                  icon={selected === item.id ? "check-circle" : "circle-outline"} 
                  color={selected === item.id ? "#FFFFFF" : "#455A64"}
                  style={{ backgroundColor: 'transparent' }}
                />
              </Card.Content>
            </Card>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.footer}>
        <Button
          mode="contained"
          onPress={handleContinue}
          loading={loading}
          style={styles.button}
          contentStyle={styles.buttonContent}
          labelStyle={{ color: '#fff', fontWeight: 'bold', fontSize: 18 }}
        >
          Continuar
        </Button>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#001F3F', // Azul Marino
    padding: 20,
  },
  topBar: {
    paddingTop: Platform.OS === 'ios' ? 40 : 10,
    marginBottom: 0,
    marginLeft: -10,
  },
  scroll: {
    paddingTop: 10,
    paddingBottom: 100,
  },
  whiteText: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  subtitle: {
    color: '#B0BEC5',
    marginBottom: 30,
  },
  card: {
    backgroundColor: '#002B5B', // Tono de azul para tarjetas
    marginBottom: 15,
    borderWidth: 2,
    borderColor: '#003366',
  },
  cardSelected: {
    borderColor: '#2196F3', // Azul brillante al seleccionar
    backgroundColor: '#1565C0', // Azul más intenso al estar seleccionado
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardTitle: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 18,
  },
  whiteTextBold: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
  cardDesc: {
    color: '#CFD8DC',
    fontSize: 14,
    marginTop: 4,
  },
  footer: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
  },
  button: {
    backgroundColor: '#2196F3',
    borderRadius: 12,
    elevation: 4,
  },
  buttonContent: {
    height: 58,
  },
});

export default BusinessTypeScreen;
