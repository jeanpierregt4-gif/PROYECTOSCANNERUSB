import React, { useState, useCallback } from 'react';
import { View, StyleSheet, ScrollView, Modal, Alert, ActivityIndicator } from 'react-native';
import { Title, Text, IconButton, Card, Avatar, Button, TextInput } from 'react-native-paper';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as DocumentPicker from 'expo-document-picker';
import { useFocusEffect } from '@react-navigation/native';
import { supabase } from './supabase';

const GastosScreen = ({ navigation }) => {
  const [gastos, setGastos] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [inventario, setInventario] = useState([]);
  const [form, setForm] = useState({ desc: '', monto: '', adjunto: null });

  const loadData = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('transacciones')
      .select('*')
      .eq('tipo', 'gasto')
      .order('created_at', { ascending: false });
    
    if (data) setGastos(data);
    
    const storedInv = await AsyncStorage.getItem('inventario');
    if (storedInv) setInventario(JSON.parse(storedInv));
    setLoading(false);
  };

  useFocusEffect(useCallback(() => { loadData(); }, []));

  const pickDocument = async () => {
    let result = await DocumentPicker.getDocumentAsync({ type: 'application/pdf' });
    if (!result.canceled) setForm({ ...form, adjunto: result.assets[0].name });
  };

  const handleSaveGasto = async () => {
    if (!form.desc || !form.monto) return Alert.alert("Error", "Completa descripción y monto");
    
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return Alert.alert("Error", "Sesión expirada");

    setLoading(true);
    const { error } = await supabase.from('transacciones').insert([{
      user_id: user.id,
      tipo: 'gasto',
      monto: parseFloat(form.monto),
      descripcion: form.desc,
    }]);

    if (error) Alert.alert("Error", error.message);
    
    setForm({ desc: '', monto: '', adjunto: null });
    setModalVisible(false);
    loadData();
  };

  return (
    <View style={styles.container}>
      <View style={styles.navbar}>
        <IconButton icon="home" iconColor="#FFF" onPress={() => navigation.navigate('Menu')} />
        <Title style={styles.navTitle}>Mis Gastos</Title>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Button mode="contained" icon="minus" onPress={() => setModalVisible(true)} style={styles.addBtn}>
          Registrar Nuevo Gasto
        </Button>

        {loading && <ActivityIndicator color="#F44336" style={{ marginBottom: 20 }} />}

        {gastos.map(item => (
          <Card key={item.id} style={styles.proCard}>
            <Card.Content style={styles.proCardContent}>
              <Avatar.Icon size={50} icon="minus-circle" backgroundColor="#F44336" color="#FFF" />
              <View style={styles.info}>
                <Text style={styles.proDesc}>{item.descripcion}</Text>
                <Text style={styles.fecha}>{new Date(item.created_at).toLocaleDateString()}</Text>
                {item.adjunto && <Text style={styles.adjText}>📎 {item.adjunto}</Text>}
              </View>
              <Text style={styles.proMonto}>-${item.monto.toFixed(2)}</Text>
            </Card.Content>
          </Card>
        ))}
      </ScrollView>

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalBg}>
          <View style={styles.modalForm}>
            <Title style={{color: '#001F3F', marginBottom: 20}}>Agregar Gasto</Title>
            <TextInput label="Descripción o Proveedor" value={form.desc} onChangeText={v => setForm({...form, desc: v})} mode="outlined" style={styles.input} />
            
            <Text style={styles.label}>O elige desde Inventario:</Text>
            <ScrollView horizontal style={{maxHeight: 50, marginBottom: 15}}>
              {inventario.map(prod => (
                <Button key={prod.id} mode="outlined" onPress={() => setForm({...form, desc: `Compra: ${prod.nombre}`, monto: prod.precio.toString()})} style={{marginRight: 10}}>
                  {prod.nombre}
                </Button>
              ))}
            </ScrollView>

            <TextInput label="Monto total ($)" value={form.monto} onChangeText={v => setForm({...form, monto: v})} keyboardType="numeric" mode="outlined" style={styles.input} />
            
            <Button icon="file-upload" mode="text" onPress={pickDocument}>
              {form.adjunto ? `PDF: ${form.adjunto}` : "Subir Factura PDF"}
            </Button>

            <View style={styles.modalButtons}>
              <Button onPress={() => setModalVisible(false)} textColor="#666">Cancelar</Button>
              <Button mode="contained" onPress={handleSaveGasto} style={{backgroundColor: '#F44336'}}>Guardar Gasto</Button>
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
  content: { padding: 20 },
  addBtn: { marginBottom: 25, backgroundColor: '#F44336', paddingVertical: 8, borderRadius: 15 },
  proCard: { backgroundColor: '#FFF', marginBottom: 15, borderRadius: 20, elevation: 6, borderRightWidth: 8, borderRightColor: '#F44336' },
  proCardContent: { flexDirection: 'row', alignItems: 'center', paddingVertical: 15 },
  info: { flex: 1, marginLeft: 18 },
  proDesc: { fontWeight: 'bold', color: '#001F3F', fontSize: 18 },
  fecha: { fontSize: 11, color: '#999' },
  adjText: { fontSize: 10, color: '#2196F3', marginTop: 3 },
  proMonto: { fontWeight: '900', color: '#F44336', fontSize: 20 },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', padding: 20 },
  modalForm: { backgroundColor: '#FFF', padding: 25, borderRadius: 20 },
  input: { marginBottom: 15, backgroundColor: '#FFF' },
  label: { fontSize: 12, color: '#666', marginBottom: 8 },
  modalButtons: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 20 }
});

export default GastosScreen;