import React, { useState, useRef, useCallback } from "react";
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
  Alert,
  Modal,
  TouchableWithoutFeedback,
  Animated,
  Dimensions,
} from "react-native";
import {
  Title,
  Text,
  Card,
  Avatar,
  IconButton,
  List,
  Divider,
} from "react-native-paper";
import { useFocusEffect } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase } from "./supabase";

const { width } = Dimensions.get("window");
const DRAWER_WIDTH = width * 0.75;

const MenuScreen = ({ navigation }) => {
  const [menuVisible, setMenuVisible] = useState(false);
  const [businessName, setBusinessName] = useState("Mi Negocio");
  const [userName, setUserName] = useState("");
  const [businessLogo, setBusinessLogo] = useState(null);
  const slideAnim = useRef(new Animated.Value(-DRAWER_WIDTH)).current;

  // Cargar datos del perfil cada vez que la pantalla gane el foco
  useFocusEffect(
    useCallback(() => {
      const loadProfileData = async () => {
        const name = await AsyncStorage.getItem("business_name");
        const user = await AsyncStorage.getItem("full_name");
        const logo = await AsyncStorage.getItem("business_logo");
        if (name) setBusinessName(name);
        if (user) setUserName(user);
        if (logo) setBusinessLogo(logo);
      };
      loadProfileData();
    }, []),
  );

  const openMenu = () => {
    setMenuVisible(true);
    Animated.spring(slideAnim, {
      toValue: 0,
      friction: 8,
      tension: 65,
      useNativeDriver: true,
    }).start();
  };

  const closeMenu = (callback) => {
    Animated.timing(slideAnim, {
      toValue: -DRAWER_WIDTH,
      duration: 250,
      useNativeDriver: true,
    }).start(() => {
      setMenuVisible(false);
      if (callback && typeof callback === "function") callback();
    });
  };

  const navigateTo = (screen) => {
    closeMenu(() => {
      navigation.navigate(screen);
    });
  };

  return (
    <View style={styles.container}>
      {/* Menú Lateral (Drawer) */}
      <Modal
        visible={menuVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => closeMenu()}
      >
        <TouchableWithoutFeedback onPress={() => closeMenu()}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback>
              <Animated.View
                style={[
                  styles.drawerContainer,
                  { transform: [{ translateX: slideAnim }] },
                ]}
              >
                <View style={styles.drawerHeader}>
                  {businessLogo ? (
                    <Avatar.Image size={60} source={{ uri: businessLogo }} />
                  ) : (
                    <Avatar.Text
                      size={60}
                      label={businessName.substring(0, 2).toUpperCase()}
                      style={styles.drawerAvatar}
                    />
                  )}
                  <View style={{ marginLeft: 15, flex: 1 }}>
                    <Title
                      style={[styles.drawerTitle, { marginLeft: 0 }]}
                      numberOfLines={1}
                    >
                      {businessName}
                    </Title>
                    <Text style={{ color: "#B0BEC5", fontSize: 12 }}>
                      {userName || "Administrador"}
                    </Text>
                  </View>
                </View>
                <Divider style={styles.divider} />

                <List.Section>
                  <List.Item
                    title="Dashboard Analítico"
                    left={(props) => (
                      <List.Icon
                        {...props}
                        icon="view-dashboard-variant"
                        color="#6200EE"
                      />
                    )}
                    titleStyle={styles.drawerItemLabel}
                    onPress={() => navigateTo("CrmDashboard")}
                  />
                  <List.Item
                    title="Balance General"
                    left={(props) => (
                      <List.Icon
                        {...props}
                        icon="chart-areaspline"
                        color="#2196F3"
                      />
                    )}
                    titleStyle={styles.drawerItemLabel}
                    onPress={() => navigateTo("Dashboard")} // Dashboard ahora es Balance General
                  />
                  <List.Item
                    title="Mis Ventas"
                    left={(props) => (
                      <List.Icon {...props} icon="cart-check" color="#4CAF50" />
                    )}
                    titleStyle={styles.drawerItemLabel}
                    onPress={() => navigateTo("Ventas")}
                  />
                  <List.Item
                    title="Registrar Ingreso"
                    left={(props) => (
                      <List.Icon
                        {...props}
                        icon="trending-up"
                        color="#4CAF50"
                      />
                    )}
                    titleStyle={styles.drawerItemLabel}
                    onPress={() => navigateTo("Ingresos")}
                  />
                  <List.Item
                    title="Registrar Gasto"
                    left={(props) => (
                      <List.Icon
                        {...props}
                        icon="trending-down"
                        color="#F44336"
                      />
                    )}
                    titleStyle={styles.drawerItemLabel}
                    onPress={() => navigateTo("Gastos")}
                  />
                  <List.Item
                    title="Facturación"
                    left={(props) => (
                      <List.Icon
                        {...props}
                        icon="file-document-outline"
                        color="#2196F3"
                      />
                    )}
                    titleStyle={styles.drawerItemLabel}
                    onPress={() => navigateTo("Facturacion")}
                  />
                  <List.Item
                    title="Clientes"
                    left={(props) => (
                      <List.Icon
                        {...props}
                        icon="account-group"
                        color="#FF9800"
                      />
                    )}
                    titleStyle={styles.drawerItemLabel}
                    onPress={() => navigateTo("Clientes")}
                  />
                  <List.Item
                    title="Mi Inventario"
                    left={(props) => (
                      <List.Icon
                        {...props}
                        icon="package-variant"
                        color="#607D8B"
                      />
                    )}
                    titleStyle={styles.drawerItemLabel}
                    onPress={() => navigateTo("Inventario")}
                  />
                  <List.Item
                    title="Mi Perfil"
                    left={(props) => (
                      <List.Icon
                        {...props}
                        icon="account-circle-outline"
                        color="#9C27B0"
                      />
                    )}
                    titleStyle={styles.drawerItemLabel}
                    onPress={() => navigateTo("Profile")}
                  />
                </List.Section>

                <View style={styles.drawerFooter}>
                  <Divider style={styles.divider} />
                  <List.Item
                    title="Cerrar Sesión"
                    left={(props) => (
                      <List.Icon {...props} icon="logout" color="#FF5252" />
                    )}
                    titleStyle={{ color: "#FF5252" }}
                    onPress={async () => {
                      closeMenu(async () => {
                        // Solo borramos las llaves de sesión, NO el inventario ni el logo
                        await AsyncStorage.removeItem("isDemoMode");
                        await AsyncStorage.removeItem("business_name");
                        await AsyncStorage.removeItem("category");
                        await supabase.auth.signOut();
                        navigation.replace("Login");
                      });
                    }}
                  />
                </View>
              </Animated.View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* Navbar Superior */}
      <View style={styles.navbar}>
        <IconButton
          icon="menu"
          iconColor="#FFFFFF"
          size={30}
          onPress={openMenu}
        />
        <Title style={styles.navTitle}>Mi Negocio</Title>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.summaryContainer}>
          <Title style={styles.welcomeText}>¡Hola! 👋</Title>
          <Text style={styles.subtitle}>Gestiona tus movimientos de hoy</Text>
        </View>

        {/* Tarjeta de Lector de Cámara */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => navigation.navigate("Scanner")}
        >
          <Card style={[styles.cardInventario, { borderLeftColor: '#2196F3', marginBottom: 20 }]}>
            <Card.Content style={styles.cardContent}>
              <Avatar.Icon
                size={50}
                icon="barcode-scan"
                backgroundColor="#2196F3"
                color="#FFF"
              />
              <View style={styles.cardTextContainer}>
                <Text style={styles.cardTitle}>Lector de Cámara</Text>
                <Text style={styles.cardDesc}>Escanear con el lente del celular</Text>
              </View>
              <IconButton icon="chevron-right" iconColor="#FFF" />
            </Card.Content>
          </Card>
        </TouchableOpacity>

        {/* Tarjeta de Escáner Físico (Nueva) */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => navigation.navigate("HardwareScanner")}
        >
          <Card style={[styles.cardInventario, { borderLeftColor: '#9C27B0', marginBottom: 20 }]}>
            <Card.Content style={styles.cardContent}>
              <Avatar.Icon
                size={50}
                icon="usb-port"
                backgroundColor="#9C27B0"
                color="#FFF"
              />
              <View style={styles.cardTextContainer}>
                <Text style={styles.cardTitle}>Escáner Físico (USB/BT)</Text>
                <Text style={styles.cardDesc}>Usa tu pistola lectora externa</Text>
              </View>
              <IconButton icon="chevron-right" iconColor="#FFF" />
            </Card.Content>
          </Card>
        </TouchableOpacity>

        {/* Tarjeta de Ingresos */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => navigation.navigate("Ingresos")}
        >
          <Card style={styles.cardIngreso}>
            <Card.Content style={styles.cardContent}>
              <Avatar.Icon
                size={50}
                icon="trending-up"
                backgroundColor="#4CAF50"
                color="#FFF"
              />
              <View style={styles.cardTextContainer}>
                <Text style={styles.cardTitle}>Registrar Ingreso</Text>
                <Text style={styles.cardDesc}>Ventas y entradas de dinero</Text>
              </View>
              <IconButton icon="chevron-right" iconColor="#FFF" />
            </Card.Content>
          </Card>
        </TouchableOpacity>

        {/* Tarjeta de Mis Ventas (Nueva) */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => navigation.navigate("Ventas")}
        >
          <Card style={styles.cardVentas}>
            <Card.Content style={styles.cardContent}>
              <Avatar.Icon
                size={50}
                icon="cart-outline"
                backgroundColor="#4CAF50"
                color="#FFF"
              />
              <View style={styles.cardTextContainer}>
                <Text style={styles.cardTitle}>Mis Ventas</Text>
                <Text style={styles.cardDesc}>
                  Historial y auditoría de facturas
                </Text>
              </View>
              <IconButton icon="chevron-right" iconColor="#FFF" />
            </Card.Content>
          </Card>
        </TouchableOpacity>

        {/* Tarjeta de Facturación */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => navigation.navigate("Facturacion")}
        >
          <Card style={styles.cardFactura}>
            <Card.Content style={styles.cardContent}>
              <Avatar.Icon
                size={50}
                icon="file-document-outline"
                backgroundColor="#2196F3"
                color="#FFF"
              />
              <View style={styles.cardTextContainer}>
                <Text style={styles.cardTitle}>Crear Factura PDF</Text>
                <Text style={styles.cardDesc}>Generar comprobante legal</Text>
              </View>
              <IconButton icon="chevron-right" iconColor="#FFF" />
            </Card.Content>
          </Card>
        </TouchableOpacity>

        {/* Tarjeta de Inventario */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => navigation.navigate("Inventario")}
        >
          <Card style={styles.cardInventario}>
            <Card.Content style={styles.cardContent}>
              <Avatar.Icon
                size={50}
                icon="package-variant"
                backgroundColor="#607D8B"
                color="#FFF"
              />
              <View style={styles.cardTextContainer}>
                <Text style={styles.cardTitle}>Mi Inventario</Text>
                <Text style={styles.cardDesc}>Gestionar productos y fotos</Text>
              </View>
              <IconButton icon="chevron-right" iconColor="#FFF" />
            </Card.Content>
          </Card>
        </TouchableOpacity>

        {/* Tarjeta de Gastos */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => navigation.navigate("Gastos")}
        >
          <Card style={styles.cardGasto}>
            <Card.Content style={styles.cardContent}>
              <Avatar.Icon
                size={50}
                icon="trending-down"
                backgroundColor="#F44336"
                color="#FFF"
              />
              <View style={styles.cardTextContainer}>
                <Text style={styles.cardTitle}>Registrar Gasto</Text>
                <Text style={styles.cardDesc}>Compras y pagos efectuados</Text>
              </View>
              <IconButton icon="chevron-right" iconColor="#FFF" />
            </Card.Content>
          </Card>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#001F3F",
  },
  navbar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-start",
    paddingTop: Platform.OS === "ios" ? 50 : 10,
    paddingHorizontal: 10,
    backgroundColor: "#002B5B",
    elevation: 4,
  },
  navTitle: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },
  content: {
    padding: 20,
  },
  summaryContainer: {
    marginBottom: 30,
  },
  welcomeText: {
    color: "#FFFFFF",
    fontSize: 28,
    fontWeight: "bold",
  },
  subtitle: {
    color: "#B0BEC5",
    fontSize: 16,
  },
  cardIngreso: {
    backgroundColor: "#003366",
    marginBottom: 20,
    borderLeftWidth: 6,
    borderLeftColor: "#4CAF50",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-start",
  },
  drawerContainer: {
    width: DRAWER_WIDTH,
    height: "100%",
    backgroundColor: "#001F3F", // Azul Marino
    paddingTop: 50,
  },
  drawerHeader: {
    padding: 20,
    flexDirection: "row",
    alignItems: "center",
  },
  drawerAvatar: {
    backgroundColor: "#2196F3",
  },
  drawerTitle: {
    color: "#FFFFFF",
    marginLeft: 15,
  },
  drawerItemLabel: {
    color: "#FFFFFF",
  },
  divider: {
    backgroundColor: "#003366",
  },
  drawerFooter: {
    marginTop: "auto",
    paddingBottom: 20,
  },
  cardFactura: {
    backgroundColor: "#003366",
    marginBottom: 20,
    borderLeftWidth: 6,
    borderLeftColor: "#2196F3",
  },
  cardInventario: {
    backgroundColor: "#003366",
    marginBottom: 20,
    borderLeftWidth: 6,
    borderLeftColor: "#607D8B",
  },
  cardVentas: {
    backgroundColor: "#003366",
    marginBottom: 20,
    borderLeftWidth: 6,
    borderLeftColor: "#4CAF50",
  },
  cardGasto: {
    backgroundColor: "#003366",
    marginBottom: 20,
    borderLeftWidth: 6,
    borderLeftColor: "#F44336",
  },
  cardContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  cardTextContainer: {
    flex: 1,
    marginLeft: 15,
  },
  cardTitle: {
    color: "#ffffff",
    fontSize: 18,
    fontWeight: "bold",
  },
  cardDesc: {
    color: "#CFD8DC",
    fontSize: 14,
  },
});

export default MenuScreen;
