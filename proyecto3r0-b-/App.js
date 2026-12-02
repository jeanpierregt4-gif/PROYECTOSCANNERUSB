import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import {
  createStackNavigator,
  CardStyleInterpolators,
  TransitionPresets,
} from "@react-navigation/stack";
import { Provider as PaperProvider } from "react-native-paper";
import { enableScreens } from "react-native-screens";
import { StatusBar } from "expo-status-bar";

import SplashScreen from "./SplashScreen";
import LoginScreen from "./LoginScreen";
import OnboardingScreen from "./OnboardingScreen";
import BusinessTypeScreen from "./BusinessTypeScreen";
import BusinessCategoryScreen from "./BusinessCategoryScreen";
import MenuScreen from "./MenuScreen";
import IngresosScreen from "./IngresosScreen";
import VentasScreen from "./VentasScreen";
import GastosScreen from "./GastosScreen";
import FacturacionScreen from "./FacturacionScreen";
import InventarioScreen from "./InventarioScreen";
import ProfileScreen from "./ProfileScreen";
import DashboardScreen from "./DashboardScreen";
import CrmDashboardScreen from "./CrmDashboardScreen";
import ClientesScreen from "./ClientesScreen";
import WelcomeScreen from "./WelcomeScreen";
import ScannerScreen from "./ScannerScreen";
import HardwareScannerScreen from "./HardwareScannerScreen";

enableScreens(true);

const Stack = createStackNavigator();

export default function App() {
  return (
    <PaperProvider>
      <NavigationContainer>
        <Stack.Navigator
          initialRouteName="Splash"
          screenOptions={{
            headerShown: false,
            ...TransitionPresets.SlideFromRightIOS, // Transición premium estilo iOS para todas las plataformas
            gestureEnabled: true,
            gestureDirection: "horizontal",
            animationEnabled: true,
            detachPreviousScreen: true, // Libera memoria de la pantalla anterior
            freezeOnBlur: true, // Optimiza el rendimiento de pantallas ocultas
          }}
        >
          <Stack.Screen name="Splash" component={SplashScreen} />
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Welcome" component={WelcomeScreen} />
          <Stack.Screen name="Onboarding" component={OnboardingScreen} />
          <Stack.Screen name="BusinessType" component={BusinessTypeScreen} />
          <Stack.Screen
            name="BusinessCategory"
            component={BusinessCategoryScreen}
          />
          <Stack.Screen name="Menu" component={MenuScreen} />
          <Stack.Screen name="Ingresos" component={IngresosScreen} />
          <Stack.Screen name="Ventas" component={VentasScreen} />
          <Stack.Screen name="Gastos" component={GastosScreen} />
          <Stack.Screen name="Facturacion" component={FacturacionScreen} />
          <Stack.Screen name="Inventario" component={InventarioScreen} />
          <Stack.Screen name="Profile" component={ProfileScreen} />
          <Stack.Screen name="Dashboard" component={DashboardScreen} />
          <Stack.Screen name="CrmDashboard" component={CrmDashboardScreen} />
          <Stack.Screen name="Clientes" component={ClientesScreen} />
          <Stack.Screen name="Scanner" component={ScannerScreen} />
          <Stack.Screen
            name="HardwareScanner"
            component={HardwareScannerScreen}
          />
        </Stack.Navigator>
        <StatusBar style="auto" />
      </NavigationContainer>
    </PaperProvider>
  );
}
