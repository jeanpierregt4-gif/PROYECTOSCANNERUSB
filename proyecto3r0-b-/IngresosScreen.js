import React, { useState, useCallback } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Title, Text, IconButton, Card, Avatar, Button, Badge } from 'react-native-paper';
import { useFocusEffect } from '@react-navigation/native';
import { supabase } from './supabase';
import * as Sharing from 'expo-sharing';

const IngresosScreen = ({ navigation }) => {
  const [ingresos, setIngresos] = useState([]);
  const [loading, setLoading] = useState(false);

  useFocusEffect(
    useCallback(() => {
      const loadIngresos = async () => {
        setLoading(true);
        const { data, error } = await supabase
          .from('transacciones')
          .select('*')
          .eq('tipo', 'ingreso')
          .order('created_at', { ascending: false });
        
        if (data) setIngresos(data);
        setLoading(false);
      };
      loadIngresos();
    }, [])
  );

  const compartirFactura = async (uri) => {
    if (uri) await Sharing.shareAsync(uri);
  };

  return (
    <View style={styles.container}>
      <View style={styles.navbar}>
        <IconButton icon="home" iconColor="#FFF" onPress={() => navigation.navigate('Menu')} />
        <Title style={styles.navTitle}>Mis Ventas & Ingresos</Title>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Button 
          mode="contained" 
          icon="plus" 
          onPress={() => navigation.navigate('Facturacion')}
          style={styles.addBtn}
          contentStyle={styles.addBtnContent}
        >
          Nueva Venta / Facturar
        </Button>

        {loading && <ActivityIndicator color="#2196F3" style={{ marginBottom: 20 }} />}

        {ingresos.length === 0 ? (
          <View style={styles.empty}>
            <Avatar.Icon size={80} icon="cash-multiple" backgroundColor="#002B5B" color="#2196F3" />
            <Text style={styles.emptyText}>No tienes ingresos registrados aún.</Text>
          </View>
        ) : (
          ingresos.map(item => (
            <Card key={item.id} style={[styles.ingresoCard, item.is_annulled && { opacity: 0.5 }]}>
              <Card.Content style={styles.cardContent}>
                <View style={styles.iconBadge}>
                  <Avatar.Icon size={40} icon={item.is_annulled ? "close-circle" : "arrow-up-bold"} backgroundColor={item.is_annulled ? "#FFEBEE" : "#E8F5E9"} color={item.is_annulled ? "#F44336" : "#4CAF50"} />
                </View>
                <View style={styles.info}>
                  <Text style={[styles.clienteName, item.is_annulled && { textDecorationLine: 'line-through' }]}>{item.descripcion || 'Ingreso General'}</Text>
                  <Text style={styles.dateText}>{new Date(item.created_at).toLocaleDateString()}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[styles.amountText, item.is_annulled && { color: '#999' }]}>+${item.monto.toFixed(2)}</Text>
                  {item.is_annulled ? (
                    <Badge style={{ backgroundColor: '#F44336' }}>Anulado</Badge>
                  ) : item.pdf_url && (
                    <Text style={styles.facturaLabel}>Factura PDF</Text>
                  )}
                </View>
              </Card.Content>
            </Card>
          ))
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#001F3F' },
  navbar: { flexDirection: 'row', alignItems: 'center', paddingTop: 40, backgroundColor: '#002B5B', paddingBottom: 10 },
  navTitle: { color: '#FFF', marginLeft: 10 },
  content: { padding: 20 },
  addBtn: { marginBottom: 25, backgroundColor: '#2196F3', borderRadius: 12 },
  addBtnContent: { height: 50 },
  empty: { alignItems: 'center', marginTop: 50 },
  emptyText: { color: '#B0BEC5', marginTop: 15, fontSize: 16 },
  ingresoCard: { backgroundColor: '#FFFFFF', marginBottom: 15, borderRadius: 15, elevation: 3 },
  cardContent: { flexDirection: 'row', alignItems: 'center' },
  iconBadge: { padding: 5 },
  info: { flex: 1, marginLeft: 10 },
  clienteName: { fontWeight: 'bold', fontSize: 16, color: '#001F3F' },
  dateText: { color: '#999', fontSize: 12 },
  amountText: { fontWeight: 'bold', fontSize: 18, color: '#4CAF50' },
  facturaLabel: { fontSize: 10, color: '#2196F3', fontWeight: 'bold', textTransform: 'uppercase' }
});

export default IngresosScreen;