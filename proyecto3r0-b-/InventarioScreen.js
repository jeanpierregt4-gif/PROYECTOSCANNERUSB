import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Image, TouchableOpacity, Alert, Modal } from 'react-native';
import { Title, Text, TextInput, Button, Card, IconButton, Divider } from 'react-native-paper';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from './supabase';

const InventarioScreen = ({ navigation }) => {
  const [nombre, setNombre] = useState('');
  const [precio, setPrecio] = useState('');
  const [foto, setFoto] = useState(null);
  const [productos, setProductos] = useState([]);
  
  // Estados para edición
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [selectedProd, setSelectedProd] = useState(null);
  const [loading, setLoading] = useState(false);

  // Cargar inventario al iniciar
  useEffect(() => {
    const cargarInventario = async () => {
      const { data } = await supabase.from('inventario').select('*').order('created_at', { ascending: false });
      if (data) setProductos(data);
    };
    cargarInventario();
  }, []);

  const seleccionarFoto = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert("Permiso necesario", "Se requiere permiso para seleccionar fotos de productos.");
      return;
    }

    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: 'images',
      allowsEditing: true,
      quality: 0.4,
    });
    if (!result.canceled) setFoto(result.assets[0].uri);
  };

  const agregarProducto = async () => {
    if (!nombre || !precio) return Alert.alert("Error", "Nombre y precio obligatorios");
    
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return Alert.alert("Error", "Debes estar conectado");

    const { error } = await supabase.from('inventario').insert([{
      nombre,
      precio: parseFloat(precio),
      foto_url: foto,
      user_id: user.id // <-- Muy importante para RLS
    }]);

    if (error) return Alert.alert("Error", error.message);

    const { data } = await supabase.from('inventario').select('*').order('created_at', { ascending: false });
    if (data) setProductos(data);
    
    setNombre(''); setPrecio(''); setFoto(null);
  };

  const seleccionarFotoEdicion = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert("Permiso necesario", "Se requiere permiso para acceder a la galería.");
      return;
    }

    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: 'images',
      allowsEditing: true,
      quality: 0.5,
    });
    if (!result.canceled) {
      setSelectedProd({ ...selectedProd, foto_url: result.assets[0].uri });
    }
  };

  const handleUpdate = async () => {
    if (!selectedProd.nombre || !selectedProd.precio) return Alert.alert("Error", "Campos requeridos");
    setLoading(true);
    const { error } = await supabase
      .from('inventario')
      .update({ 
        nombre: selectedProd.nombre, 
        precio: parseFloat(selectedProd.precio),
        foto_url: selectedProd.foto_url
      })
      .eq('id', selectedProd.id);

    if (error) Alert.alert("Error", error.message);
    else {
      setEditModalVisible(false);
      // Recargar lista local
      setProductos(productos.map(p => p.id === selectedProd.id ? { ...p, nombre: selectedProd.nombre, precio: selectedProd.precio, foto_url: selectedProd.foto_url } : p));
    }
    setLoading(false);
  };

  return (
    <View style={styles.container}>
      <View style={styles.navbar}>
        <IconButton icon="home" iconColor="#FFF" onPress={() => navigation.navigate('Menu')} />
        <Title style={styles.navTitle}>Gestión de Inventario</Title>
      </View>

      <ScrollView style={styles.content}>
        <Card style={styles.card}>
          <Card.Content>
            <Title>Agregar Producto</Title>
            <TouchableOpacity onPress={seleccionarFoto} style={styles.fotoBtn}>
              {foto ? <Image source={{ uri: foto }} style={styles.img} /> : <Text>Añadir Foto</Text>}
            </TouchableOpacity>
            <TextInput label="Nombre del producto" value={nombre} onChangeText={setNombre} mode="outlined" style={styles.input} />
            <TextInput label="Precio de venta" value={precio} onChangeText={setPrecio} mode="outlined" keyboardType="numeric" style={styles.input} />
            <Button mode="contained" onPress={agregarProducto} style={styles.btn}>Guardar Producto</Button>
            <Divider style={{ marginVertical: 15 }} />
            <Button mode="outlined" icon="barcode-scan" onPress={() => navigation.navigate('Scanner')} style={{ borderColor: '#2196F3' }}>Escanear con Lector</Button>
          </Card.Content>
        </Card>

        <Title style={styles.listaTitle}>Mis Productos ({productos.length})</Title>
        {productos.map(item => (
          <Card key={item.id} style={styles.prodCard}>
            <View style={styles.row}>
              {item.foto_url && <Image source={{ uri: item.foto_url }} style={styles.thumb} />}
              <View style={styles.info}>
                <Text style={styles.name}>{item.nombre}</Text>
                {item.codigo_barras && <Text style={{fontSize: 10, color: '#666'}}>EAN: {item.codigo_barras}</Text>}
                <Text style={styles.price}>${item.precio}</Text>
              </View>
              <IconButton icon="pencil" iconColor="#2196F3" onPress={() => { setSelectedProd({...item}); setEditModalVisible(true); }} />
            </View>
          </Card>
        ))}
      </ScrollView>

      {/* Modal para Editar Producto */}
      <Modal visible={editModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <Card style={styles.editCard}>
            <Card.Content>
              <Title>Editar Producto</Title>
              
              <TouchableOpacity onPress={seleccionarFotoEdicion} style={styles.fotoBtnModal}>
                {selectedProd?.foto_url ? <Image source={{ uri: selectedProd.foto_url }} style={styles.imgModal} /> : <Text style={{color: '#2196F3'}}>Cambiar Foto</Text>}
              </TouchableOpacity>

              <TextInput 
                label="Nombre" 
                value={selectedProd?.nombre} 
                onChangeText={v => setSelectedProd({...selectedProd, nombre: v})} 
                mode="outlined" style={styles.input} 
              />
              <TextInput 
                label="Precio" 
                value={selectedProd?.precio?.toString()} 
                onChangeText={v => setSelectedProd({...selectedProd, precio: v})} 
                keyboardType="numeric" mode="outlined" style={styles.input} 
              />
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 15 }}>
                <Button onPress={() => setEditModalVisible(false)}>Cancelar</Button>
                <Button mode="contained" loading={loading} onPress={handleUpdate} style={{ backgroundColor: '#4CAF50' }}>Actualizar</Button>
              </View>
            </Card.Content>
          </Card>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#001F3F' },
  navbar: { flexDirection: 'row', alignItems: 'center', paddingTop: 40, backgroundColor: '#002B5B' },
  navTitle: { color: '#FFF' },
  content: { padding: 15 },
  card: { marginBottom: 20, backgroundColor: '#FFF' },
  input: { marginBottom: 10 },
  fotoBtn: { height: 80, width: 80, borderWidth: 1, borderColor: '#CCC', justifyContent: 'center', alignItems: 'center', marginBottom: 15, borderRadius: 10 },
  img: { height: 80, width: 80, borderRadius: 10 },
  btn: { backgroundColor: '#2196F3' },
  listaTitle: { color: '#FFF', marginVertical: 10 },
  prodCard: { marginBottom: 10, padding: 10 },
  row: { flexDirection: 'row', alignItems: 'center' },
  thumb: { width: 50, height: 50, borderRadius: 5, marginRight: 15 },
  info: { flex: 1 },
  name: { fontWeight: 'bold', fontSize: 16 },
  price: { color: '#4CAF50', fontWeight: 'bold' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', padding: 20 },
  editCard: { backgroundColor: '#FFF', borderRadius: 15 },
  fotoBtnModal: { alignSelf: 'center', height: 100, width: 100, borderWidth: 1, borderColor: '#2196F3', borderStyle: 'dashed', justifyContent: 'center', alignItems: 'center', marginBottom: 20, borderRadius: 15 },
  imgModal: { height: 100, width: 100, borderRadius: 15 }
});

export default InventarioScreen;
