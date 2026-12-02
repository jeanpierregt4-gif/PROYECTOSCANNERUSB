import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  Alert,
  Image,
  TouchableOpacity,
  Modal,
} from "react-native";
import {
  TextInput,
  Button,
  Title,
  Text,
  IconButton,
  Card,
  Switch,
  List,
  Avatar,
} from "react-native-paper";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system/legacy";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "@react-navigation/native";
import { supabase } from "./supabase";

const FacturacionScreen = ({ navigation, route }) => {
  const [cliente, setCliente] = useState({
    razonSocial: "",
    rucCi: "",
    direccion: "",
    fechaEmision: new Date().toLocaleDateString(),
  });

  // Lista de ítems para la factura
  const [items, setItems] = useState([
    { descripcion: "", cantidad: "1", precioUnitario: "0", gravadoIva: true },
  ]);

  const [logo, setLogo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [inventario, setInventario] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [clientModalVisible, setClientModalVisible] = useState(false);
  const [activeItemIndex, setActiveItemIndex] = useState(null);

  const loadData = async () => {
    const savedLogo = await AsyncStorage.getItem("business_logo");
    if (savedLogo) setLogo(savedLogo);

    const { data: invData } = await supabase.from("inventario").select("*");
    if (invData) setInventario(invData);

    const { data: cliData } = await supabase.from("clientes").select("*");
    if (cliData) setClientes(cliData);
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, []),
  );

  useEffect(() => {
    if (route.params?.scannedItems) {
      setItems((prev) => {
        // Si solo hay una línea vacía inicial, la reemplazamos por completo
        if (prev.length === 1 && prev[0].descripcion === "") {
          return route.params.scannedItems;
        }
        return [...prev, ...route.params.scannedItems];
      });
    }
  }, [route.params?.scannedItems]);

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(
        "Permiso denegado",
        "Necesitamos acceso a tu galería para subir el logo.",
      );
      return;
    }

    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: "images",
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
    });
    if (!result.canceled) {
      const uri = result.assets[0].uri;
      setLogo(uri);
      await AsyncStorage.setItem("business_logo", uri);
    }
  };

  const addItem = () => {
    setItems([
      ...items,
      { descripcion: "", cantidad: "1", precioUnitario: "0", gravadoIva: true },
    ]);
  };

  const updateItem = (index, field, value) => {
    const newItems = [...items];
    newItems[index][field] = value;
    setItems(newItems);
  };

  const selectFromInventory = (index) => {
    if (inventario.length === 0) {
      return Alert.alert(
        "Inventario vacío",
        "Primero agrega productos en la sección de Mi Inventario",
      );
    }
    setActiveItemIndex(index);
    setModalVisible(true);
  };

  const selectClient = (c) => {
    setCliente({
      razonSocial: c.nombre,
      rucCi: c.ruc_ci, // Corregido: Supabase devuelve ruc_ci
      direccion: c.direccion,
      fechaEmision: new Date().toLocaleDateString(),
    });
    setClientModalVisible(false);
  };

  const calculateTotals = () => {
    let sub15 = 0;
    let sub0 = 0;

    items.forEach((item) => {
      const totalLine =
        parseFloat(item.cantidad || 0) * parseFloat(item.precioUnitario || 0);
      if (item.gravadoIva) sub15 += totalLine;
      else sub0 += totalLine;
    });

    const iva = sub15 * 0.15;
    const total = sub15 + sub0 + iva;

    return { sub15, sub0, iva, total };
  };

  const generarPDF = async () => {
    if (!cliente.razonSocial || items[0].descripcion === "") {
      return Alert.alert(
        "Error",
        "Completa la razón social y al menos un producto",
      );
    }

    const { sub15, sub0, iva, total } = calculateTotals();
    const fecha = cliente.fechaEmision;

    // CONVERTIR LOGO A BASE64 PARA QUE APAREZCA EN EL PDF
    let logoBase64 = "";
    try {
      if (logo) {
        const cleanUri = decodeURI(logo);
        const base64Data = await FileSystem.readAsStringAsync(cleanUri, {
          encoding: "base64",
        });
        logoBase64 = `data:image/png;base64,${base64Data}`;
      }
    } catch (e) {
      console.error("Error al procesar logo para PDF:", e);
    }

    const html = `
      <html>
        <head>
          <style>
            body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; padding: 40px; color: #2c3e50; line-height: 1.6; }
            .header { width: 100%; margin-bottom: 50px; border-bottom: 4px solid #2196F3; padding-bottom: 25px; }
            .logo { width: 110px; height: 110px; border-radius: 15px; margin-bottom: 12px; object-fit: contain; }
            .invoice-title { text-align: right; width: 50%; }
            .invoice-title h1 { color: #001F3F; margin: 0; font-size: 32px; text-transform: uppercase; }
            .section { margin-bottom: 35px; padding-top: 20px; }
            .section-title { font-weight: bold; color: #2196F3; text-transform: uppercase; font-size: 14px; margin-bottom: 15px; border-bottom: 1px solid #eee; padding-bottom: 8px; }
            table { width: 100%; border-collapse: collapse; margin: 30px 0; }
            th { background-color: #002B5B; color: white; padding: 15px; text-align: left; font-size: 14px; }
            td { padding: 15px; border-bottom: 1px solid #eee; font-size: 14px; }
            tr:nth-child(even) { background-color: #f9f9f9; }
            .totals-container { margin-top: 40px; width: 320px; margin-left: auto; }
            .total-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #eee; font-size: 15px; }
            .grand-total { font-weight: bold; font-size: 22px; color: #2196F3; border-bottom: none; margin-top: 15px; border-top: 2px solid #001F3F; padding-top: 15px; }
            .footer { margin-top: 60px; text-align: center; font-size: 11px; color: #95a5a6; border-top: 1px dashed #ccc; padding-top: 20px; }
            .clearfix { clear: both; }
          </style>
        </head>
        <body>
          <div class="header">
            <div style="float: left; width: 45%;">
              ${logoBase64 ? `<img src="${logoBase64}" class="logo" />` : '<div style="width:100px; height:100px; background:#eee; border-radius:15px; display:flex; align-items:center; justify-content:center; color:#999; font-size:10px;">SIN LOGO</div>'}
              <div style="font-weight: bold; color: #001F3F; font-size: 22px; margin-top: 5px;">3ro b proyecto</div>
            </div>
            <div class="invoice-title" style="float: right;">
              <h1>Factura</h1>
              <p style="margin: 5px 0;">Fecha: <strong>${fecha}</strong></p>
              <p style="margin: 0; color: #7f8c8d;">Nº: 001-001-000001</p>
            </div>
            <div class="clearfix"></div>
          </div>

          <div class="section">
            <div class="section-title">Información del Cliente</div>
            <p style="margin: 5px 0;"><strong>Razón Social:</strong> ${cliente.razonSocial}</p>
            <p style="margin: 5px 0;"><strong>RUC / CI:</strong> ${cliente.rucCi}</p>
            <p style="margin: 5px 0;"><strong>Dirección:</strong> ${cliente.direccion}</p>
          </div>

          <table>
            <thead>
              <tr>
                <th>Descripción</th>
                <th style="text-align: center;">Cant.</th>
                <th style="text-align: right;">P. Unitario</th>
                <th style="text-align: right;">Total</th>
              </tr>
            </thead>
            <tbody>
              ${items
                .map(
                  (item) => `
                <tr>
                  <td>${item.descripcion} <br/><small style="color: #7f8c8d;">${item.gravadoIva ? "Incluye IVA (15%)" : "Tarifa 0%"}</small></td>
                  <td style="text-align: center;">${item.cantidad}</td>
                  <td style="text-align: right;">$${parseFloat(item.precioUnitario).toFixed(2)}</td>
                  <td style="text-align: right;">$${(item.cantidad * item.precioUnitario).toFixed(2)}</td>
                </tr>
              `,
                )
                .join("")}
            </tbody>
          </table>

          <div class="totals-container">
            <div class="total-row"><span>Subtotal 15%:</span> <span>$${sub15.toFixed(2)}</span></div>
            <div class="total-row"><span>Subtotal 0%:</span> <span>$${sub0.toFixed(2)}</span></div>
            <div class="total-row"><span>IVA (15%):</span> <span>$${iva.toFixed(2)}</span></div>
            <div class="total-row grand-total"><span>TOTAL A PAGAR:</span> <span>$${total.toFixed(2)}</span></div>
          </div>

          <div class="footer">
            <p>Gracias por su preferencia. Este documento es una representación electrónica de una factura comercial.</p>
            <p>Generado por <strong>3ro b proyecto</strong></p>
          </div>
        </body>
      </html>
    `;

    try {
      const { uri } = await Print.printToFileAsync({ html });

      // GUARDAR EN SUPABASE REAL
      await supabase.from("transacciones").insert([
        {
          tipo: "ingreso",
          monto: total,
          descripcion: `Factura: ${items.map((i) => i.descripcion).join(", ")}`,
          pdf_url: uri, // Nota: Aquí idealmente subirías el PDF a Supabase Storage
        },
      ]);

      await Sharing.shareAsync(uri);
    } catch (error) {
      Alert.alert("Error", "No se pudo generar el PDF");
    }
  };

  return (
    <View style={styles.container}>
      <Modal visible={modalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalCentered}>
          <View style={styles.modalContent}>
            <Title style={{ color: "#001F3F" }}>Seleccionar Producto</Title>
            <ScrollView>
              {inventario.map((prod) => (
                <List.Item
                  key={prod.id}
                  title={prod.nombre}
                  description={`Precio: $${prod.precio}`}
                  left={(props) =>
                    prod.foto_url ? (
                      <Image
                        source={{ uri: prod.foto_url }}
                        style={styles.tinyLogo}
                      />
                    ) : (
                      <List.Icon {...props} icon="package-variant" />
                    )
                  }
                  onPress={() => {
                    updateItem(activeItemIndex, "descripcion", prod.nombre);
                    updateItem(
                      activeItemIndex,
                      "precioUnitario",
                      prod.precio.toString(),
                    );
                    setModalVisible(false);
                  }}
                />
              ))}
            </ScrollView>
            <Button onPress={() => setModalVisible(false)}>Cerrar</Button>
          </View>
        </View>
      </Modal>

      <Modal
        visible={clientModalVisible}
        animationType="slide"
        transparent={true}
      >
        <View style={styles.modalCentered}>
          <View style={styles.modalContent}>
            <Title style={{ color: "#001F3F" }}>Seleccionar Cliente</Title>
            <ScrollView>
              {clientes.map((c) => (
                <List.Item
                  key={c.id}
                  title={c.nombre}
                  description={c.ruc_ci} // Corregido: Supabase devuelve ruc_ci
                  left={(props) => (
                    <Avatar.Text
                      {...props}
                      size={40}
                      label={c.nombre.substring(0, 2).toUpperCase()}
                    />
                  )}
                  onPress={() => selectClient(c)}
                />
              ))}
            </ScrollView>
            <Button onPress={() => setClientModalVisible(false)}>Cerrar</Button>
          </View>
        </View>
      </Modal>

      <View style={styles.navbar}>
        <IconButton
          icon="home"
          iconColor="#FFF"
          onPress={() => navigation.navigate("Menu")}
        />
        <Title style={styles.navTitle}>Nueva Factura</Title>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Card style={styles.card}>
          <Card.Content>
            <View style={styles.rowTitle}>
              <Title style={styles.sectionTitle}>Datos del Cliente</Title>
              <Button
                mode="text"
                icon="account-search"
                onPress={() => setClientModalVisible(true)}
              >
                Cargar
              </Button>
            </View>
            <TextInput
              label="Razón Social / Nombres"
              value={cliente.razonSocial}
              onChangeText={(t) => setCliente({ ...cliente, razonSocial: t })}
              mode="outlined"
              style={styles.input}
            />
            <TextInput
              label="RUC o Cédula"
              value={cliente.rucCi}
              onChangeText={(t) => setCliente({ ...cliente, rucCi: t })}
              mode="outlined"
              style={styles.input}
              keyboardType="numeric"
            />
            <TextInput
              label="Dirección"
              value={cliente.direccion}
              onChangeText={(t) => setCliente({ ...cliente, direccion: t })}
              mode="outlined"
              style={styles.input}
            />
            <TextInput
              label="Fecha de Emisión"
              value={cliente.fechaEmision}
              onChangeText={(t) => setCliente({ ...cliente, fechaEmision: t })}
              mode="outlined"
              style={styles.input}
            />
          </Card.Content>
        </Card>

        <Card style={styles.card}>
          <Card.Content>
            <Title style={styles.sectionTitle}>Cuerpo de Factura y Logo</Title>
            <TouchableOpacity onPress={pickImage} style={styles.logoPicker}>
              {logo ? (
                <Image source={{ uri: logo }} style={styles.logoPreview} />
              ) : (
                <Text style={{ color: "#2196F3" }}>
                  Click para agregar Logo
                </Text>
              )}
            </TouchableOpacity>

            {items.map((item, index) => (
              <View key={index} style={styles.itemContainer}>
                <TextInput
                  label="Descripción del servicio/producto"
                  value={item.descripcion}
                  onChangeText={(t) => updateItem(index, "descripcion", t)}
                  mode="outlined"
                  style={styles.input}
                />
                <Button
                  icon="archive-search"
                  mode="text"
                  compact
                  onPress={() => selectFromInventory(index)}
                >
                  Cargar desde inventario
                </Button>
                <View style={styles.row}>
                  <TextInput
                    label="Cant."
                    value={item.cantidad}
                    onChangeText={(t) => updateItem(index, "cantidad", t)}
                    keyboardType="numeric"
                    mode="outlined"
                    style={[styles.input, { flex: 1, marginRight: 5 }]}
                  />
                  <TextInput
                    label="Precio Unit."
                    value={item.precioUnitario}
                    onChangeText={(t) => updateItem(index, "precioUnitario", t)}
                    keyboardType="numeric"
                    mode="outlined"
                    style={[styles.input, { flex: 2 }]}
                  />
                </View>
                <View style={styles.switchRow}>
                  <Text style={{ color: "#666" }}>Grava IVA 15%</Text>
                  <Switch
                    value={item.gravadoIva}
                    onValueChange={(v) => updateItem(index, "gravadoIva", v)}
                    color="#2196F3"
                  />
                </View>
              </View>
            ))}

            <Button
              icon="plus"
              mode="outlined"
              onPress={addItem}
              style={{ marginBottom: 10 }}
            >
              Agregar otra línea
            </Button>
          </Card.Content>
        </Card>

        <Card style={[styles.card, { backgroundColor: "#E3F2FD" }]}>
          <Card.Content>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>TOTAL A PAGAR:</Text>
              <Text style={styles.totalValue}>
                ${calculateTotals().total.toFixed(2)}
              </Text>
            </View>
          </Card.Content>
        </Card>

        <Button mode="contained" onPress={generarPDF} style={styles.btnGenerar}>
          Generar y Compartir PDF
        </Button>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#001F3F" },
  navbar: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 40,
    backgroundColor: "#002B5B",
    paddingBottom: 10,
  },
  navTitle: { color: "#FFF", marginLeft: 10 },
  content: { padding: 20 },
  card: { backgroundColor: "#FFF", marginBottom: 20, borderRadius: 12 },
  sectionTitle: { fontSize: 18, marginBottom: 15, color: "#001F3F" },
  input: { marginBottom: 12, backgroundColor: "#FFF" },
  logoPicker: {
    height: 100,
    borderWidth: 1,
    borderColor: "#2196F3",
    borderStyle: "dashed",
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 15,
  },
  logoPreview: { width: 90, height: 90, borderRadius: 5 },
  btnGenerar: {
    backgroundColor: "#2196F3",
    paddingVertical: 8,
    borderRadius: 12,
    marginBottom: 30,
  },
  row: { flexDirection: "row", marginBottom: 5 },
  itemContainer: {
    marginBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
    paddingBottom: 10,
  },
  switchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginVertical: 5,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  totalLabel: { fontSize: 18, fontWeight: "bold", color: "#001F3F" },
  totalValue: { fontSize: 24, fontWeight: "bold", color: "#2196F3" },
  modalCentered: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    padding: 20,
  },
  modalContent: {
    backgroundColor: "#FFF",
    padding: 20,
    borderRadius: 15,
    maxHeight: "80%",
  },
  tinyLogo: { width: 40, height: 40, borderRadius: 5, marginRight: 10 },
  rowTitle: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
});

export default FacturacionScreen;
