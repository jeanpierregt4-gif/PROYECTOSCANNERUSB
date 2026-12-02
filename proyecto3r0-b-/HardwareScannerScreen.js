import React, { useState, useRef, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Alert, Keyboard, Linking, Platform, Modal, Image, TouchableOpacity, Vibration } from 'react-native';
import { Title, Text, Card, Avatar, IconButton, TextInput, Button, ActivityIndicator, Badge, Divider } from 'react-native-paper';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from './supabase';

const HardwareScannerScreen = ({ navigation }) => {
  const [scannedText, setScannedText] = useState('');
  const [loading, setLoading] = useState(false);
  const [cart, setCart] = useState([]);
  const [lastScanned, setLastScanned] = useState(null);
  
  // Estados para nuevo producto
  const [modalVisible, setModalVisible] = useState(false);
  const [codigoScanned, setCodigoScanned] = useState('');
  const [nombre, setNombre] = useState('');
  const [precio, setPrecio] = useState('');
  const [foto, setFoto] = useState(null);

  const inputRef = useRef(null);

  // Mantiene el foco en el input para recibir el disparo del láser
  useEffect(() => {
    const focusInput = () => inputRef.current?.focus();
    const interval = setInterval(focusInput, 800); // Más frecuente para asegurar captura
    focusInput();
    return () => clearInterval(interval);
  }, []);

  // AUTO-BÚSQUEDA: Procesa el código automáticamente si el usuario deja de escribir (600ms)
  useEffect(() => {
    if (scannedText.trim().length >= 4 && !modalVisible) {
      const timeoutId = setTimeout(() => {
        handleScan();
      }, 600);
      return () => clearTimeout(timeoutId);
    }
  }, [scannedText]);

  // Abre los ajustes de Bluetooth del sistema para vincular la máquina
  const openBluetoothSettings = () => {
    if (Platform.OS === 'ios') Linking.openURL('App-Prefs:Bluetooth');
    else Linking.sendIntent('android.settings.BLUETOOTH_SETTINGS');
  };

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

  const handleScan = async () => {
    const code = scannedText.trim();
    setScannedText(''); // Limpiamos inmediatamente para el próximo escaneo
    
    if (!code || modalVisible) return;

    setLoading(true);

    try {
      const { data: producto, error } = await supabase
        .from('inventario')
        .select('*')
        .eq('codigo_barras', code)
        .maybeSingle();

      if (error) throw error;

      if (producto) {
        Vibration.vibrate(100);
        setLastScanned(producto);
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
      } else {
        // Si no existe, abrir modal de registro
        setCodigoScanned(code);
        setModalVisible(true);
      }
    } catch (e) {
      console.log("Error al buscar producto:", e.message);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleSaveNewProduct = async () => {
    if (!nombre || !precio) return Alert.alert("Incompleto", "Ingresa nombre y precio.");
    
    setLoading(true);
    try {
      const { data: userData } = await supabase.auth.getUser();
      const user = userData?.user;
      if (!user) throw new Error("Sesión no encontrada");

      const { error } = await supabase.from('inventario').insert({
        nombre,
        precio: parseFloat(precio),
        codigo_barras: codigoScanned,
        user_id: user.id,
        foto_url: foto || "https://cdn-icons-png.flaticon.com/512/679/679821.png" 
      });

      if (error) throw error;

      // Añadir al carrito automáticamente después de registrar
      const newlyCreated = {
        descripcion: nombre,
        cantidad: "1",
        precioUnitario: precio,
        gravadoIva: true
      };
      
      setCart(prev => {
        const existing = prev.findIndex(i => i.descripcion === newlyCreated.descripcion);
        if (existing > -1) {
          const newCart = [...prev];
          newCart[existing].cantidad = (parseInt(newCart[existing].cantidad) + 1).toString();
          return newCart;
        }
        return [...prev, newlyCreated];
      });
      setLastScanned({ nombre, precio: parseFloat(precio), foto_url: foto });
      Vibration.vibrate(200);

      Alert.alert("Éxito", "Producto registrado y añadido al carrito.");
      setModalVisible(false);
      setNombre(''); setPrecio(''); setFoto(null);
      // Devolver el foco al lector de hardware
      setTimeout(() => inputRef.current?.focus(), 500);
    } catch (e) {
      if (e.code === '23505') {
        Alert.alert("Error", "Este código ya existe.");
      } else {
        Alert.alert("Error", e.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const totalCarrito = cart.reduce((acc, item) => 
    acc + (parseFloat(item.precioUnitario) * parseInt(item.cantidad)), 0
  ).toFixed(2);

  return (
    <View style={styles.container}>
      <View style={styles.navbar}>
        <IconButton icon="arrow-left" iconColor="#FFF" onPress={() => navigation.goBack()} />
        <Title style={styles.navTitle}>Lector de Hardware</Title>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Card style={styles.statusCard}>
          <Card.Content style={styles.row}>
            <Avatar.Icon size={50} icon="bluetooth-connect" backgroundColor="#2196F3" color="#FFF" />
            <View style={{ marginLeft: 15, flex: 1 }}>
              <Text style={styles.statusTitle}>Lector Inalámbrico Activo</Text>
              <Text style={styles.statusSub}>Escuchando máquina Bluetooth o USB</Text>
            </View>
            {loading && <ActivityIndicator color="#2196F3" />}
          </Card.Content>
          <Card.Actions>
            <Button 
              icon="bluetooth" 
              mode="text" 
              onPress={openBluetoothSettings}
              textColor="#FFF"
              labelStyle={{ fontSize: 12 }}
            >
              Configurar Dispositivo
            </Button>
          </Card.Actions>
        </Card>

        {/* Barra de entrada de texto profesional */}
        <Card style={styles.inputCard}>
          <Card.Content>
            <TextInput
              ref={inputRef}
              label="Código de Barras"
              placeholder="Escanea o escribe el código..."
              value={scannedText}
              onChangeText={setScannedText}
              onSubmitEditing={handleScan}
              mode="outlined"
              autoFocus={true}
              blurOnSubmit={false} 
              autoCapitalize="none"
              autoCorrect={false}
              spellCheck={false}
              style={styles.visibleInput}
              textColor="#000"
              right={<TextInput.Icon icon="magnify" color="#2196F3" onPress={handleScan} />}
            />
          </Card.Content>
        </Card>

        {lastScanned && (
          <Card style={styles.lastScannedCard}>
            <Card.Content style={styles.row}>
              {lastScanned.foto_url ? (
                <Avatar.Image size={60} source={{ uri: lastScanned.foto_url }} />
              ) : (
                <Avatar.Icon size={60} icon="package-variant" backgroundColor="#E3F2FD" color="#2196F3" />
              )}
              <View style={{ marginLeft: 15, flex: 1 }}>
                <Text style={styles.prodName}>{lastScanned.nombre}</Text>
                <Text style={styles.prodPrice}>${lastScanned.precio.toFixed(2)}</Text>
              </View>
              <Badge style={{ backgroundColor: '#4CAF50' }}>DETECTADO</Badge>
            </Card.Content>
          </Card>
        )}

        <View style={styles.guideBox}>
          <IconButton icon="information-outline" iconColor="#B0BEC5" size={20} />
          <Text style={styles.guideText}>
            La barra de arriba recibe el código de tu máquina. Si el producto no existe, aparecerá el formulario de registro.
          </Text>
        </View>

        <View style={styles.cartSection}>
          <View style={[styles.row, { justifyContent: 'space-between', marginBottom: 10 }]}>
            <Title style={styles.sectionTitle}>Resumen de Compra</Title>
            <Badge size={25} style={{ backgroundColor: '#2196F3', fontWeight: 'bold' }}>{cart.length}</Badge>
          </View>
          
          {cart.length === 0 ? (
            <Card style={styles.emptyCard}>
              <Card.Content style={{ alignItems: 'center', padding: 30 }}>
                <Avatar.Icon size={60} icon="cart-outline" backgroundColor="transparent" color="rgba(255,255,255,0.2)" />
                <Text style={styles.emptyText}>Escanea productos para ver el carrito</Text>
              </Card.Content>
            </Card>
          ) : (
            cart.map((item, index) => (
              <Card key={index} style={styles.itemCard}>
                <Card.Content style={styles.row}>
                  <Badge size={30} style={styles.qtyBadge}>{item.cantidad}</Badge>
                  <View style={{ marginLeft: 15, flex: 1 }}>
                    <Text style={styles.itemName}>{item.descripcion}</Text>
                    <Text style={styles.itemSub}>
                      ${parseFloat(item.precioUnitario).toFixed(2)} c/u • Subtotal: ${(item.cantidad * item.precioUnitario).toFixed(2)}
                    </Text>
                  </View>
                </Card.Content>
              </Card>
            ))
          )}
        </View>
      </ScrollView>

      {cart.length > 0 && (
        <View style={styles.footer}>
          <Button 
            mode="contained" 
            onPress={() => navigation.navigate('Facturacion', { scannedItems: cart })} 
            style={styles.btn}
            labelStyle={{ fontWeight: 'bold' }}
          >
            Crear Factura (${totalCarrito})
          </Button>
        </View>
      )}

      {/* Modal de Registro (Igual al de ScannerScreen para coherencia) */}
      <Modal visible={modalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalBg}>
          <Card style={styles.modalCard}>
            <Card.Content>
              <Title style={{ color: '#001F3F' }}>Nuevo Producto Detectado</Title>
              <Text style={{ color: '#2196F3', fontWeight: 'bold', marginBottom: 20 }}>Barcode: {codigoScanned}</Text>
              
              <TouchableOpacity onPress={seleccionarFoto} style={styles.fotoBtnModal}>
                {foto ? <Image source={{ uri: foto }} style={styles.imgModal} /> : <Text style={{color: '#2196F3'}}>Añadir Foto</Text>}
              </TouchableOpacity>

              <TextInput 
                label="Nombre" 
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
                <Button onPress={() => { setModalVisible(false); setFoto(null); }} textColor="#666">Cancelar</Button>
                <Button mode="contained" onPress={handleSaveNewProduct} loading={loading} style={{ backgroundColor: '#2196F3' }}>Guardar</Button>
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
  navbar: { flexDirection: 'row', alignItems: 'center', paddingTop: 40, backgroundColor: '#002B5B', paddingBottom: 10 },
  navTitle: { color: '#FFF', marginLeft: 10 },
  content: { padding: 20, paddingBottom: 100 },
  statusCard: { backgroundColor: '#003366', marginBottom: 20, borderRadius: 15, borderLeftWidth: 6, borderLeftColor: '#2196F3' },
  row: { flexDirection: 'row', alignItems: 'center' },
  statusTitle: { color: '#FFF', fontWeight: 'bold' },
  statusSub: { color: '#B0BEC5', fontSize: 12 },
  lastScannedCard: { backgroundColor: '#FFF', marginBottom: 20, borderRadius: 15 },
  inputCard: { backgroundColor: '#FFF', marginBottom: 15, borderRadius: 12, elevation: 2 },
  visibleInput: { backgroundColor: '#FFF' },
  cartSection: { marginTop: 10, paddingBottom: 20 },
  emptyCard: { backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 15, borderStyle: 'dashed', borderWidth: 1, borderColor: '#333' },
  guideBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 10, paddingRight: 15, marginBottom: 15 },
  guideText: { color: '#B0BEC5', fontSize: 11, flex: 1, fontStyle: 'italic' },
  prodName: { fontWeight: 'bold', fontSize: 18, color: '#001F3F' },
  prodPrice: { color: '#2196F3', fontWeight: 'bold' },
  sectionTitle: { color: '#FFF', marginVertical: 10 },
  emptyContainer: { alignItems: 'center', marginTop: 50, opacity: 0.4 },
  emptyText: { color: '#B0BEC5' },
  itemCard: { backgroundColor: '#FFF', marginBottom: 10, borderRadius: 12 },
  qtyBadge: { backgroundColor: '#2196F3', fontWeight: 'bold' },
  itemName: { fontWeight: 'bold', color: '#001F3F' },
  itemSub: { color: '#666', fontSize: 12 },
  footer: { position: 'absolute', bottom: 30, left: 20, right: 20 },
  btn: { backgroundColor: '#4CAF50', paddingVertical: 8, borderRadius: 15, elevation: 5 },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', padding: 20 },
  modalCard: { borderRadius: 20, backgroundColor: '#FFF' },
  inputModal: { marginBottom: 15, backgroundColor: '#FFF' },
  modalButtons: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  fotoBtnModal: { alignSelf: 'center', height: 100, width: 100, borderWidth: 1, borderColor: '#2196F3', borderStyle: 'dashed', justifyContent: 'center', alignItems: 'center', marginBottom: 20, borderRadius: 15 },
  imgModal: { height: 100, width: 100, borderRadius: 15 },
});

export default HardwareScannerScreen;