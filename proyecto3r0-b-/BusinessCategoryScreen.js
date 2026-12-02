import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView, Alert, Platform } from 'react-native';
import { Title, Text, Button, Card, Avatar, IconButton } from 'react-native-paper';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabase';

const BusinessCategoryScreen = ({ navigation, route }) => {
  const { businessType } = route.params;
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(false);

  const categoryMap = {
    product: [
      { id: 'clothing', title: 'Ropa y Accesorios', desc: 'Vestuario, calzado y complementos.' },
      { id: 'tech', title: 'Tecnología', desc: 'Celulares, computación y electrónica.' },
      { id: 'grocery', title: 'Supermercado', desc: 'Víveres, abarrotes y productos básicos.' },
      { id: 'hardware', title: 'Ferretería', desc: 'Herramientas y materiales de construcción.' },
    ],
    service: [
      { id: 'beauty', title: 'Salud y Belleza', desc: 'Peluquería, spa y estética.' },
      { id: 'education', title: 'Educación', desc: 'Cursos, tutorías y capacitaciones.' },
      { id: 'maint', title: 'Reparaciones', desc: 'Mantenimiento técnico y del hogar.' },
      { id: 'consulting', title: 'Consultoría', desc: 'Asesorías profesionales y técnicas.' },
    ],
    food: [
      { id: 'restaurant', title: 'Restaurante', desc: 'Platos preparados y comida a la mesa.' },
      { id: 'cafe', title: 'Café y Panadería', desc: 'Snacks, postres y pan fresco.' },
      { id: 'bar', title: 'Bar y Licorería', desc: 'Bebidas, coctelería y snacks.' },
      { id: 'fastfood', title: 'Comida Rápida', desc: 'Hamburguesas, pizzas y snacks.' },
    ],
    none: [
      { id: 'other', title: 'Otro', desc: 'Cualquier otro tipo de negocio.' },
    ]
  };

  const options = categoryMap[businessType] || categoryMap['none'];

  const handleFinalize = async () => {
    if (!selected) return Alert.alert("Atención", "Por favor selecciona una categoría");
    
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (user) {
        const { error } = await supabase
          .from('profiles')
          .update({ category: selected })
          .eq('id', user.id);

        if (error) throw error;
      }

      // Guardamos la categoría localmente
      await AsyncStorage.setItem('category', selected);

      navigation.replace('Menu');
    } catch (error) {
      console.log("Error en Categoría:", error.message);
      await AsyncStorage.setItem('category', selected);
      // Fallback para seguir probando el flujo
      navigation.replace('Menu');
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
        <Title style={styles.whiteText}>¿Cuál es tu categoría?</Title>
        <Text style={styles.subtitle}>Selecciona la opción que mejor describa lo que haces.</Text>

        {options.map((item) => (
          <TouchableOpacity
            key={item.id}
            onPress={() => setSelected(item.id)}
            activeOpacity={0.8}
          >
            <Card style={[styles.card, selected === item.id && styles.cardSelected]}>
              <Card.Content style={styles.cardContent}>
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
          onPress={handleFinalize}
          loading={loading}
          style={styles.button}
          labelStyle={{ color: '#fff', fontWeight: 'bold' }}
        >
          Finalizar registro
        </Button>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#001F3F', paddingHorizontal: 20 },
  topBar: {
    paddingTop: Platform.OS === 'ios' ? 40 : 10,
    marginBottom: 0,
    marginLeft: -10,
  },
  scroll: { paddingTop: 10, paddingBottom: 100 },
  whiteText: { color: '#FFFFFF', fontSize: 24, fontWeight: 'bold', marginBottom: 10 },
  subtitle: { color: '#B0BEC5', marginBottom: 30 },
  card: {
    backgroundColor: '#002B5B',
    marginBottom: 15,
    borderWidth: 2,
    borderColor: '#003366',
  },
  cardSelected: {
    borderColor: '#2196F3',
    backgroundColor: '#1565C0',
  },
  cardContent: { flexDirection: 'row', alignItems: 'center' },
  cardTitle: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 18 },
  whiteTextBold: { color: '#FFFFFF', fontWeight: '900' },
  cardDesc: { color: '#CFD8DC', fontSize: 14, marginTop: 4 },
  footer: { position: 'absolute', bottom: 20, left: 20, right: 20 },
  button: { backgroundColor: '#2196F3', paddingVertical: 5 },
});

export default BusinessCategoryScreen;
