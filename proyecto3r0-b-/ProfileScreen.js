import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Platform, TouchableOpacity, Image, Alert } from 'react-native';
import { Title, Text, IconButton, Card, Avatar, Divider, Button, ActivityIndicator, TextInput } from 'react-native-paper';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from './supabase';

const ProfileScreen = ({ navigation }) => {
  const [profile, setProfile] = useState({
    fullName: '',
    businessName: '',
    email: '',
    category: '',
  });
  const [logo, setLogo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      setLoading(true);
      try {
        const savedLogo = await AsyncStorage.getItem('business_logo');
        if (savedLogo) setLogo(savedLogo);

        const { data: userData } = await supabase.auth.getUser();
        const user = userData?.user;
        
        let localBusiness = await AsyncStorage.getItem('business_name');
        let localCategory = await AsyncStorage.getItem('category');
        let localFullName = await AsyncStorage.getItem('full_name');
        let localEmail = await AsyncStorage.getItem('email');

        if (user) {
          const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', user.id)
            .single();

          if (data) {
            setProfile({
              fullName: data.full_name || localFullName || '',
              businessName: data.business_name || localBusiness || '',
              email: data.email || localEmail || user.email || '',
              category: data.category || localCategory || '',
            });
          }
        } else {
          // Datos por defecto si estamos en modo offline/demo
          setProfile({
            fullName: 'Usuario Pro',
            businessName: localBusiness || 'Mi Negocio',
            email: 'contacto@negocio.com',
            category: localCategory || 'General',
          });
        }
      } catch (error) {
        console.log("Error al cargar perfil:", error.message);
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, []);

  const pickLogo = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert("Permiso denegado", "Necesitas permitir el acceso a la galería para cambiar el logo.");
      return;
    }

    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: 'images',
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
    });

    if (!result.canceled) {
      const uri = result.assets[0].uri;
      setLogo(uri);
      await AsyncStorage.setItem('business_logo', uri);
    }
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      const { data: userData } = await supabase.auth.getUser();
      const user = userData?.user;
      
      if (user) {
        const { error } = await supabase
          .from('profiles')
          .upsert([{ 
            id: user.id, 
            full_name: profile.fullName, 
            business_name: profile.businessName, 
            email: profile.email,
            category: profile.category
          }]);
        if (error) throw error;
      }

      // Guardado local obligatorio para consistencia inmediata
      await AsyncStorage.setItem('business_name', profile.businessName);
      await AsyncStorage.setItem('category', profile.category);
      await AsyncStorage.setItem('full_name', profile.fullName);
      await AsyncStorage.setItem('email', profile.email);

      setIsEditing(false);
      Alert.alert("Éxito", "Perfil actualizado correctamente");
    } catch (error) {
      console.log("Error al guardar perfil:", error.message);
      Alert.alert("Error", "No se pudo guardar la información");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.navbar}>
        <IconButton icon="home" iconColor="#FFF" onPress={() => navigation.navigate('Menu')} />
        <Title style={styles.navTitle}>Configuración de Negocio</Title>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <TouchableOpacity onPress={pickLogo} style={styles.logoContainer}>
            {logo ? (
              <Image source={{ uri: logo }} style={styles.businessLogo} />
            ) : (
              <Avatar.Icon size={80} icon="camera-plus" style={styles.avatar} />
            )}
            <IconButton icon="pencil" size={16} style={styles.editIcon} iconColor="#FFF" containerColor="#2196F3" />
          </TouchableOpacity>
          <Title style={styles.nameText}>{profile.businessName || 'Mi Negocio'}</Title>
          <Text style={styles.emailText}>Gerente: {profile.fullName}</Text>
        </View>

        <Card style={styles.card}>
          <Card.Content>
            <Title style={styles.sectionTitle}>Datos del Negocio</Title>
            <Divider style={styles.divider} />
            
            <View style={styles.infoRow}>
              <Text style={styles.label}>Negocio:</Text>
              {isEditing ? (
                <TextInput 
                  value={profile.businessName} 
                  onChangeText={(v) => setProfile({...profile, businessName: v})}
                  style={styles.editInput}
                  mode="outlined"
                  dense
                />
              ) : (
                <Text style={styles.value}>{profile.businessName}</Text>
              )}
            </View>

            <View style={styles.infoRow}>
              <Text style={styles.label}>Gerente:</Text>
              {isEditing ? (
                <TextInput 
                  value={profile.fullName} 
                  onChangeText={(v) => setProfile({...profile, fullName: v})}
                  style={styles.editInput}
                  mode="outlined"
                  dense
                />
              ) : (
                <Text style={styles.value}>{profile.fullName}</Text>
              )}
            </View>

            <View style={styles.infoRow}>
              <Text style={styles.label}>Correo:</Text>
              {isEditing ? (
                <TextInput 
                  value={profile.email} 
                  onChangeText={(v) => setProfile({...profile, email: v})}
                  style={styles.editInput}
                  mode="outlined"
                  dense
                />
              ) : (
                <Text style={styles.value}>{profile.email}</Text>
              )}
            </View>

            <View style={styles.infoRow}>
              <Text style={styles.label}>Categoría:</Text>
              {isEditing ? (
                <TextInput 
                  value={profile.category} 
                  onChangeText={(v) => setProfile({...profile, category: v})}
                  style={styles.editInput}
                  mode="outlined"
                  dense
                />
              ) : (
                <Text style={styles.value}>{profile.category}</Text>
              )}
            </View>
          </Card.Content>
        </Card>

        <Button 
          mode="contained" 
          style={[styles.btnEdit, isEditing && styles.btnSave]} 
          onPress={isEditing ? handleSave : () => setIsEditing(true)}
          loading={loading}
        >
          {isEditing ? "Guardar Cambios" : "Editar Información"}
        </Button>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#001F3F' },
  navbar: { flexDirection: 'row', alignItems: 'center', paddingTop: Platform.OS === 'ios' ? 50 : 10, backgroundColor: '#002B5B', paddingBottom: 10 },
  navTitle: { color: '#FFF', marginLeft: 10 },
  content: { padding: 20 },
  header: { alignItems: 'center', marginBottom: 25 },
  logoContainer: { position: 'relative' },
  businessLogo: { width: 100, height: 100, borderRadius: 50, borderWidth: 3, borderColor: '#2196F3' },
  editIcon: { position: 'absolute', bottom: 0, right: 0, margin: 0 },
  avatar: { backgroundColor: '#2196F3' },
  nameText: { color: '#FFF', marginTop: 10, fontSize: 22, fontWeight: 'bold' },
  emailText: { color: '#B0BEC5', fontSize: 14 },
  card: { backgroundColor: '#FFF', borderRadius: 15, elevation: 4, paddingVertical: 10 },
  sectionTitle: { fontSize: 18, color: '#001F3F', marginBottom: 5 },
  divider: { marginVertical: 10 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 8 },
  label: { color: '#666', fontWeight: 'bold' },
  value: { color: '#333', fontSize: 16 },
  btnEdit: { backgroundColor: '#2196F3', marginTop: 10, borderRadius: 12 },
  btnSave: { backgroundColor: '#4CAF50' },
  editInput: { flex: 1, marginLeft: 10, height: 40, backgroundColor: '#FFF' },
});

export default ProfileScreen;