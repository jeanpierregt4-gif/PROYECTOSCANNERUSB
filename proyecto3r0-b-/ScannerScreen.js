import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Alert, Dimensions, Modal, Image, TouchableOpacity } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Title, Text, Button, IconButton, ActivityIndicator, TextInput, Card, Avatar, Badge } from 'react-native-paper';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from './supabase';

const { width } = Dimensions.get('window');

const ScannerScreen = ({ navigation }) => {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [loading, setLoading] = useState(false);
  const [cart, setCart] = useState([]);
  const [feedback, setFeedback] = useState(null);
  
  // Estados para el nuevo producto
  const [modalVisible, setModalVisible] = useState(false);
  const [codigoScanned, setCodigoScanned] = useState('');
  const [nombre, setNombre] = useState('');
  const [precio, setPrecio] = useState('');
  const [foto, setFoto] = useState(null);

  const seleccionarFoto = async () => {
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
    if (!result.canceled) setFoto(result.assets[0].uri);
  };

  if (!permission) {
    return <View style={styles.container}><ActivityIndicator color="#2196F3" /></View>;
  }

  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <Avatar.Icon size={80} icon="camera-lock" backgroundColor="#1a1a1a" color="#2196F3" style={{ alignSelf: 'center', marginBottom: 20 }} />
        <Title style={[styles.text, { fontSize: 22 }]}>Acceso a Cámara</Title>
        <Text style={[styles.text, { color: '#B0BEC5', paddingHorizontal: 40, marginBottom: 30 }]}>Para escanear tus productos, necesitamos permiso para utilizar la cámara del dispositivo.</Text>
        <Button mode="contained" onPress={requestPermission} style={styles.btn} contentStyle={{ height: 50 }}>Activar Cámara</Button>
      </View>
    );
  }

  const handleBarCodeScanned = async ({ data }) => {
    if (scanned || loading) return;
    setScanned(true);
    setLoading(true);

    try {
      // Consultar si el código ya existe
      const { data: producto, error: searchError } = await supabase
        .from('inventario')
        .select('*')
        .eq('codigo_barras', data)
        .maybeSingle();

      if (searchError) throw searchError;

      if (producto) {
        // Añadir al carrito temporal de la sesión de escaneo
        const newItem = {
          descripcion: producto.nombre,
          cantidad: "1",
          precioUnitario: producto.precio.toString(),
          gravadoIva: true
        };

        setCart(prev => {
          const existing = prev.findIndex(i => i.descripcion === newItem.descripcion);
          if (existing > -1) {
            const newCart = [...prev];
            newCart[existing].cantidad = (parseInt(newCart[existing].cantidad) + 1).toString();
            return newCart;
          }
          return [...prev, newItem];
        });

        setFeedback(producto);
        setTimeout(() => setFeedback(null), 2500);
        setTimeout(() => setScanned(false), 2500); // Pausa para apreciar el escaneo y evitar duplicados rápidos
      } else {
        // En lugar de registrar solo, abrimos el formulario
        setCodigoScanned(data);
        setModalVisible(true);
        setLoading(false); // Detener carga para que el modal sea interactivo
        return; // Salimos para que el finally no resetee cosas antes de tiempo
      }
    } catch (error) {
      Alert.alert("Error", "Hubo un problema al procesar el código: " + error.message);
      setScanned(false);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveNewProduct = async () => {
    if (loading) return;
    if (!nombre || !precio) return Alert.alert("Campos incompletos", "Por favor ingresa nombre y precio.");
    
    setLoading(true);
    try {
      const { data: userData, error: authError } = await supabase.auth.getUser();
      if (authError || !userData?.user) throw new Error("No se detectó una sesión activa. Por favor reingresa.");

      const user = userData?.user;
      
      const { error } = await supabase.from('inventario').insert({
        nombre,
        precio: parseFloat(precio),
        codigo_barras: codigoScanned,
        user_id: user?.id,
        foto_url: foto || "https://cdn-icons-png.flaticon.com/512/679/679821.png" 
      });

      if (error) {
        // Error 23505 es el código de PostgreSQL para "Unique Violation"
        if (error.code === '23505') {
          throw new Error("Este código de barras ya está registrado en tu inventario.");
        }
        throw error;
      }

      Alert.alert("Éxito", "Producto registrado correctamente.");
      setModalVisible(false);
      setNombre(''); setPrecio(''); setFoto(null);
    } catch (e) {
      Alert.alert("Atención", e.message);
    } finally {
      setLoading(false);
      setScanned(false);
    }
  };

  return (
    <View style={styles.container}>
      <CameraView
        style={StyleSheet.absoluteFillObject}
        onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
        barcodeScannerSettings={{
          barcodeTypes: ["ean13", "ean8", "qr", "upc_a", "upc_e", "code128", "code39", "itf14", "codabar"],
        }}
      />
      
      {/* Overlay movido fuera del CameraView para evitar el Warning */}
      {feedback && (
        <View style={styles.feedbackContainer}>
          <Card style={styles.feedbackCard}>
            <View style={styles.feedbackRow}>
              <Avatar.Icon size={40} icon="check-circle" backgroundColor="#4CAF50" />
              <View style={{ marginLeft: 12, flex: 1 }}>
                <Text style={styles.feedbackName}>{feedback.nombre}</Text>
                <Text style={styles.feedbackPrice}>
                  Detectado - ${feedback.precio.toFixed(2)}
                </Text>
              </View>
              <Badge style={{ backgroundColor: '#2196F3', alignSelf: 'center' }}>+1</Badge>
            </View>
          </Card>
        </View>
      )}

      <View style={styles.overlay}>
        <View style={styles.unfocusedContainer}></View>
        <View style={styles.middleContainer}>
          <View style={styles.unfocusedContainer}></View>
          <View style={styles.focusedContainer}>
              {/* Marco de Escaneo */}
              <View style={[styles.corner, styles.topRight]} />
              <View style={[styles.corner, styles.topLeft]} />
              <View style={[styles.corner, styles.bottomRight]} />
              <View style={[styles.corner, styles.bottomLeft]} />
              {loading && <ActivityIndicator size="large" color="#2196F3" />}
          </View>
          <View style={styles.unfocusedContainer}></View>
        </View>
        <View style={styles.unfocusedContainer}>
          <Text style={styles.instructionText}>Apunta hacia código de barras</Text>

          {cart.length > 0 && (
            <Button 
              mode="contained" 
              icon="file-document"
              onPress={() => navigation.navigate('Facturacion', { scannedItems: cart })}
              style={styles.facturaBtn}
              labelStyle={{ fontWeight: 'bold' }}
            >
              Ir a Factura ({cart.reduce((acc, curr) => acc + parseInt(curr.cantidad), 0)})
            </Button>
          )}

          <IconButton 
            icon="close-circle" 
            iconColor="#FFF" 
            size={40} 
            onPress={() => navigation.goBack()} 
            style={styles.closeBtn}
          />
        </View>
      </View>

      {/* Modal de Registro de Producto Nuevo */}
      <Modal visible={modalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalBg}>
          <Card style={styles.modalCard}>
            <Card.Content>
              <Title style={{ color: '#001F3F', marginBottom: 5 }}>Nuevo Producto</Title>
              <Text style={{ color: '#666', marginBottom: 20 }}>Código: {codigoScanned}</Text>
              
              <TouchableOpacity onPress={seleccionarFoto} style={styles.fotoBtnModal}>
                {foto ? <Image source={{ uri: foto }} style={styles.imgModal} /> : <Text style={{color: '#2196F3'}}>Añadir Foto</Text>}
              </TouchableOpacity>

              <TextInput 
                label="Nombre del producto" 
                value={nombre} 
                onChangeText={setNombre} 
                mode="outlined" 
                style={styles.inputModal}
                textColor="#000"
              />
              <TextInput 
                label="Precio" 
                value={precio} 
                onChangeText={setPrecio} 
                mode="outlined" 
                keyboardType="numeric" 
                style={styles.inputModal}
                textColor="#000"
              />
              
              <View style={styles.modalButtons}>
                <Button 
                  onPress={() => { setModalVisible(false); setScanned(false); setFoto(null); }} 
                  textColor="#666"
                >Cancelar</Button>
                <Button 
                  mode="contained" 
                  onPress={handleSaveNewProduct} 
                  loading={loading}
                  style={{ backgroundColor: '#2196F3' }}
                >Guardar</Button>
              </View>
            </Card.Content>
          </Card>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000', justifyContent: 'center' },
  text: { color: '#FFF', textAlign: 'center', marginBottom: 20 },
  btn: { marginHorizontal: 50, borderRadius: 12, backgroundColor: '#2196F3' },
  overlay: { 
    ...StyleSheet.absoluteFillObject, // Asegura que cubra toda la pantalla
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'center',
    zIndex: 1, // Lo pone por encima de la cámara
  },
  unfocusedContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  middleContainer: { flexDirection: 'row', height: 250 },
  focusedContainer: {
    width: width * 0.7,
    height: 250,
    borderWidth: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  instructionText: {
    color: 'rgb(4, 235, 42)',
    fontSize: 16,
    fontWeight: 'bold',
    backgroundColor: 'rgba(0,0,0,0.6)',
    padding: 10,
    borderRadius: 10,
    marginTop: 20
  },
  closeBtn: { marginTop: 30 },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', padding: 20 },
  modalCard: { borderRadius: 20, backgroundColor: '#FFF' },
  inputModal: { marginBottom: 15, backgroundColor: '#FFF' },
  modalButtons: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  fotoBtnModal: { alignSelf: 'center', height: 100, width: 100, borderWidth: 1, borderColor: '#2196F3', borderStyle: 'dashed', justifyContent: 'center', alignItems: 'center', marginBottom: 20, borderRadius: 15 },
  imgModal: { height: 100, width: 100, borderRadius: 15 },
  // Estilos para las esquinas del marco
  corner: {
    position: 'absolute',
    width: 40,
    height: 40,
    borderColor: '#2196F3',
    borderWidth: 5,
  },
  topLeft: { top: 0, left: 0, borderRightWidth: 0, borderBottomWidth: 0 },
  topRight: { top: 0, right: 0, borderLeftWidth: 0, borderBottomWidth: 0 },
  bottomLeft: { bottom: 0, left: 0, borderRightWidth: 0, borderTopWidth: 0 },
  bottomRight: { bottom: 0, right: 0, borderLeftWidth: 0, borderTopWidth: 0 },
  feedbackContainer: {
    position: 'absolute',
    top: 50,
    left: 20,
    right: 20,
    zIndex: 10,
  },
  feedbackCard: {
    backgroundColor: '#FFF',
    borderRadius: 15,
    elevation: 12,
    padding: 10,
    borderLeftWidth: 6,
    borderLeftColor: '#4CAF50',
  },
  feedbackRow: { flexDirection: 'row', alignItems: 'center' },
  feedbackName: { fontWeight: 'bold', color: '#001F3F', fontSize: 16 },
  feedbackPrice: { color: '#666', fontSize: 12 },
  facturaBtn: {
    backgroundColor: '#4CAF50',
    borderRadius: 25,
    marginTop: 20,
    paddingHorizontal: 20,
    elevation: 5,
  },
});

export default ScannerScreen;