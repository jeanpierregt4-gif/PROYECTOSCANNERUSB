import React, { useState, useCallback } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { Title, Text, IconButton, Card, Avatar, Badge, Divider, Button } from 'react-native-paper';
import { useFocusEffect } from '@react-navigation/native';
import { supabase } from './supabase';
import * as Sharing from 'expo-sharing';

const VentasScreen = ({ navigation }) => {
  const [ventas, setVentas] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadVentas = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('transacciones')
      .select('*')
      .eq('tipo', 'ingreso')
      .not('pdf_url', 'is', null) // Solo transacciones que generaron factura
      .order('created_at', { ascending: false });

    if (data) setVentas(data);
    setLoading(false);
  };

  useFocusEffect(
    useCallback(() => { loadVentas(); }, [])
  );

  const verPDF = async (uri) => {
    if (uri) await Sharing.shareAsync(uri);
  };

  const anularFactura = async (id, isAnnulled) => {
    const action = isAnnulled ? 'reactivar' : 'anular';
    Alert.alert(
      "Confirmación",
      `¿Estás seguro de que deseas ${action} esta factura? Los reportes se actualizarán automáticamente.`,
      [
        { text: "Cancelar", style: "cancel" },
        { text: "Confirmar", onPress: async () => {
          const { error } = await supabase
            .from('transacciones')
            .update({ is_annulled: !isAnnulled })
            .eq('id', id);
          
          if (error) Alert.alert("Error", error.message);
          else loadVentas();
        }}
      ]
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.navbar}>
        <IconButton icon="home" iconColor="#FFF" onPress={() => navigation.navigate('Menu')} />
        <Title style={styles.navTitle}>Auditoría de Ventas</Title>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.headerStats}>
          <Text style={styles.statLabel}>Total Ventas Facturadas</Text>
          <Title style={styles.statValue}>
            ${ventas.filter(v => !v.is_annulled).reduce((acc, curr) => acc + curr.monto, 0).toFixed(2)}
          </Title>
        </View>

        {ventas.length === 0 ? (
          <View style={styles.empty}>
            <Avatar.Icon size={80} icon="file-search-outline" backgroundColor="#002B5B" color="#2196F3" />
            <Text style={styles.emptyText}>No hay facturas generadas para auditar.</Text>
          </View>
        ) : (
          ventas.map(item => (
            <Card key={item.id} style={[styles.auditCard, item.is_annulled && styles.annulledCard]}>
              <Card.Content>
                <View style={styles.auditHeader}>
                  <View>
                    <Text style={[styles.clientName, item.is_annulled && styles.annulledText]}>
                      {item.descripcion?.split(': ')[1] || 'Factura de Venta'}
                    </Text>
                    <Text style={styles.auditDate}>{new Date(item.created_at).toLocaleDateString()}</Text>
                  </View>
                  <Badge style={[styles.badge, item.is_annulled ? styles.annulledBadge : styles.activeBadge]}>
                    {item.is_annulled ? 'Anulada' : 'Completada'}
                  </Badge>
                </View>
                
                <Divider style={styles.divider} />
                
                <View style={styles.auditDetail}>
                  <Text style={styles.detailLabel}>Concepto:</Text>
                  <Text style={styles.detailValue} numberOfLines={1}>{item.descripcion}</Text>
                </View>

                <View style={styles.auditFooter}>
                  <View style={styles.amountContainer}>
                    <Text style={styles.totalLabel}>Monto Total</Text>
                    <Text style={styles.totalAmount}>${item.monto.toFixed(2)}</Text>
                  </View>
                  <View style={styles.actionButtons}>
                    <IconButton 
                      icon={item.is_annulled ? "refresh" : "cancel"} 
                      containerColor={item.is_annulled ? "#4CAF50" : "#F44336"} 
                      iconColor="#FFF" 
                      size={24} 
                      onPress={() => anularFactura(item.id, item.is_annulled)} 
                      style={{ marginRight: 5 }}
                    />
                    <IconButton 
                      icon="file-pdf-box" 
                      containerColor="#2196F3" 
                      iconColor="#FFF" 
                      size={24} 
                      onPress={() => verPDF(item.pdf_url)} 
                    />
                  </View>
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
  headerStats: { alignItems: 'center', marginBottom: 25, backgroundColor: '#003366', padding: 20, borderRadius: 20 },
  statLabel: { color: '#B0BEC5', fontSize: 14 },
  statValue: { color: '#4CAF50', fontSize: 32, fontWeight: 'bold' },
  auditCard: { backgroundColor: '#FFF', marginBottom: 20, borderRadius: 15, elevation: 5 },
  auditHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  clientName: { fontSize: 18, fontWeight: 'bold', color: '#001F3F' },
  auditDate: { fontSize: 12, color: '#999' },
  badge: { fontWeight: 'bold' },
  activeBadge: { backgroundColor: '#E8F5E9', color: '#4CAF50' },
  annulledBadge: { backgroundColor: '#FFEBEE', color: '#F44336' },
  annulledCard: { opacity: 0.65, backgroundColor: '#FAFAFA' },
  annulledText: { textDecorationLine: 'line-through', color: '#757575' },
  divider: { marginVertical: 12 },
  auditDetail: { marginBottom: 15 },
  detailLabel: { fontSize: 12, color: '#666' },
  detailValue: { fontSize: 14, color: '#333' },
  auditFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalLabel: { fontSize: 12, color: '#999' },
  totalAmount: { fontSize: 22, fontWeight: 'bold', color: '#001F3F' },
  actionButtons: { flexDirection: 'row' },
  empty: { alignItems: 'center', marginTop: 50 },
  emptyText: { color: '#B0BEC5', marginTop: 15, fontSize: 16 }
});

export default VentasScreen;