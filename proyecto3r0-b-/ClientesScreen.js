import React, { useState, useCallback } from 'react';
import { View, StyleSheet, ScrollView, Modal, Alert } from 'react-native';
import { Title, Text, IconButton, Card, Avatar, Button, TextInput, FAB, ActivityIndicator } from 'react-native-paper';
import { useFocusEffect } from '@react-navigation/native'; 
import { supabase } from './supabase';

const ClientesScreen = ({ navigation }) => {
  const [clientes, setClientes] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ nombre: '', rucCi: '', direccion: '', telefono: '', email: '' });

  const loadClientes = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('clientes')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (data) setClientes(data);
    setLoading(false);
  };

  useFocusEffect(useCallback(() => { loadClientes(); }, []));

  const handleSaveCliente = async () => {
    if (!form.nombre || !form.rucCi) return Alert.alert("Error", "Nombre y RUC/CI son obligatorios");
    if (loading) return; // Evita duplicados por doble click
    setLoading(true);
    // 1. Obtener el usuario actual
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      setLoading(false);
      return Alert.alert("Error", "No hay sesión activa. Por favor, reingresa a la app.");
    }

    // 2. Insertar con el user_id para cumplir con las políticas RLS
    const { error } = await supabase.from('clientes').insert([{
      nombre: form.nombre,
      ruc_ci: form.rucCi,
      direccion: form.direccion,
      telefono: form.telefono,
      email: form.email,
      user_id: user.id
    }]);

    if (error) {
      setLoading(false);
      return Alert.alert("Error", error.message);
    }

    loadClientes();
    setForm({ nombre: '', rucCi: '', direccion: '', telefono: '', email: '' });
    setModalVisible(false);
  };

  const deleteCliente = (id) => {
    Alert.alert("Eliminar", "¿Estás seguro de eliminar este cliente?", [
      { text: "Cancelar" },
      { text: "Eliminar", onPress: async () => {
        await supabase.from('clientes').delete().eq('id', id);
        loadClientes();
      }, style: 'destructive' }
    ]);
  };

  return (
    <View style={styles.container}>
      <View style={styles.navbar}>
        <IconButton icon="home" iconColor="#FFF" onPress={() => navigation.navigate('Menu')} />
        <Title style={styles.navTitle}>Directorio de Clientes</Title>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {loading && <ActivityIndicator animating={true} color="#2196F3" style={{ marginBottom: 20 }} />}
        {clientes.length === 0 ? (
          <View style={styles.empty}>
            <Avatar.Icon size={80} icon="account-group" backgroundColor="#002B5B" color="#2196F3" />
            <Text style={styles.emptyText}>No tienes clientes registrados.</Text>
          </View>
        ) : (
          clientes.map(item => (
            <Card key={item.id} style={styles.clientCard}>
              <Card.Content style={styles.cardContent}>
                <Avatar.Text size={50} label={item.nombre.substring(0, 2).toUpperCase()} backgroundColor="#2196F3" />
                <View style={styles.info}>
                  <Text style={styles.name}>{item.nombre}</Text>
                  <Text style={styles.subInfo}>ID: {item.ruc_ci}</Text>
                  <Text style={styles.subInfo}>{item.direccion}</Text>
                </View>
                <IconButton icon="delete-outline" iconColor="#F44336" onPress={() => deleteCliente(item.id)} />
              </Card.Content>
            </Card>
          ))
        )}
      </ScrollView>

      <FAB
        icon="plus"
        style={styles.fab}
        onPress={() => setModalVisible(true)}
        label="Nuevo Cliente"
        color="#FFF"
      />

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalBg}>
          <View style={styles.modalForm}>
            <Title style={styles.modalTitle}>Registro Pro de Cliente</Title>
            <TextInput label="Nombre completo / Razón Social" value={form.nombre} onChangeText={v => setForm({...form, nombre: v})} mode="outlined" style={styles.input} textColor="#000" />
            <TextInput label="RUC / Cédula" value={form.rucCi} onChangeText={v => setForm({...form, rucCi: v})} mode="outlined" style={styles.input} keyboardType="numeric" textColor="#000" />
            <TextInput label="Dirección" value={form.direccion} onChangeText={v => setForm({...form, direccion: v})} mode="outlined" style={styles.input} textColor="#000" />
            <TextInput label="Teléfono" value={form.telefono} onChangeText={v => setForm({...form, telefono: v})} mode="outlined" style={styles.input} keyboardType="phone-pad" textColor="#000" />
            <TextInput label="Correo Electrónico" value={form.email} onChangeText={v => setForm({...form, email: v})} mode="outlined" style={styles.input} keyboardType="email-address" textColor="#000" />
            
            <View style={styles.modalButtons}>
              <Button onPress={() => setModalVisible(false)} textColor="#666">Cancelar</Button>
              <Button mode="contained" onPress={handleSaveCliente} style={styles.saveBtn}>Guardar Cliente</Button>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#001F3F' },
  navbar: { flexDirection: 'row', alignItems: 'center', paddingTop: 40, backgroundColor: '#002B5B', paddingBottom: 10 },
  navTitle: { color: '#FFF', marginLeft: 10 },
  content: { padding: 20, paddingBottom: 100 },
  clientCard: { backgroundColor: '#FFF', marginBottom: 15, borderRadius: 15, elevation: 4 },
  cardContent: { flexDirection: 'row', alignItems: 'center' },
  info: { flex: 1, marginLeft: 15 },
  name: { fontWeight: 'bold', fontSize: 18, color: '#001F3F' },
  subInfo: { color: '#666', fontSize: 13 },
  empty: { alignItems: 'center', marginTop: 80 },
  emptyText: { color: '#B0BEC5', marginTop: 15, fontSize: 16 },
  fab: { position: 'absolute', margin: 16, right: 0, bottom: 0, backgroundColor: '#2196F3' },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', padding: 20 },
  modalForm: { backgroundColor: '#FFF', padding: 25, borderRadius: 20 },
  modalTitle: { color: '#001F3F', marginBottom: 20, textAlign: 'center' },
  input: { marginBottom: 12 },
  modalButtons: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  saveBtn: { backgroundColor: '#4CAF50' }
});

export default ClientesScreen;