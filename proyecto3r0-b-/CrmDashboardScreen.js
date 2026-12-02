import React, { useState, useCallback } from 'react';
import { View, StyleSheet, ScrollView, Dimensions } from 'react-native';
import { Title, Text, Card, Avatar, IconButton, ProgressBar, Divider } from 'react-native-paper';
import { useFocusEffect } from '@react-navigation/native';
import { supabase } from './supabase';

const CrmDashboardScreen = ({ navigation }) => {
  const [data, setData] = useState({
    totalSales: 0,
    salesCount: 0,
    avgTicket: 0,
    topProduct: 'Cargando...',
    customerGrowth: 0,
  });

  const loadCrmData = async () => {
    // Consultar ventas reales de Supabase
    const { data: transData } = await supabase
      .from('transacciones')
      .select('monto')
      .eq('tipo', 'ingreso')
      .eq('is_annulled', false);

    // Consultar cantidad de clientes
    const { data: clientsData } = await supabase.from('clientes').select('id');

    if (transData) {
      const total = transData.reduce((acc, curr) => acc + curr.monto, 0);
      const count = transData.length;
      const clientsCount = clientsData ? clientsData.length : 0;

      setData({
        totalSales: total,
        salesCount: count,
        avgTicket: count > 0 ? total / count : 0,
        topProduct: transData.length > 0 ? 'Servicios/Ventas' : 'Sin datos',
        customerGrowth: clientsCount,
      });
    }
  };

  useFocusEffect(useCallback(() => { loadCrmData(); }, []));

  return (
    <View style={styles.container}>
      <View style={styles.navbar}>
        <IconButton icon="home" iconColor="#FFF" onPress={() => navigation.navigate('Menu')} />
        <Title style={styles.navTitle}>Dashboard Analítico</Title>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.headerLabel}>Rendimiento de Negocio (CRM)</Text>
        
        <View style={styles.grid}>
          <Card style={[styles.miniCard, { borderTopColor: '#6200EE', borderTopWidth: 4 }]}>
            <Card.Content>
              <Text style={styles.miniLabel}>Ventas Totales</Text>
              <Title style={styles.miniValue}>${data.totalSales.toFixed(2)}</Title>
            </Card.Content>
          </Card>

          <Card style={[styles.miniCard, { borderTopColor: '#03DAC6', borderTopWidth: 4 }]}>
            <Card.Content>
              <Text style={styles.miniLabel}>Transacciones</Text>
              <Title style={styles.miniValue}>{data.salesCount}</Title>
            </Card.Content>
          </Card>
        </View>

        <Card style={styles.mainReportCard}>
          <Card.Content>
            <View style={styles.rowBetween}>
              <Title>Informe de Eficiencia</Title>
              <IconButton icon="chart-bar" iconColor="#6200EE" />
            </View>
            
            <View style={styles.metricRow}>
              <View style={styles.metricInfo}>
                <Text style={styles.metricLabel}>Ticket Promedio</Text>
                <ProgressBar progress={0.7} color="#6200EE" style={styles.bar} />
              </View>
              <Text style={styles.metricValue}>${data.avgTicket.toFixed(2)}</Text>
            </View>

            <Divider style={styles.divider} />

            <View style={styles.metricRow}>
              <View style={styles.metricInfo}>
                <Text style={styles.metricLabel}>Crecimiento Clientes</Text>
                <ProgressBar progress={data.customerGrowth / 20} color="#03DAC6" style={styles.bar} />
              </View>
              <Text style={styles.metricValue}>{data.customerGrowth}</Text>
            </View>
          </Card.Content>
        </Card>

        <Card style={styles.kpiCard}>
          <Card.Content style={styles.row}>
            <Avatar.Icon size={48} icon="star" backgroundColor="#FFD600" />
            <View style={{ marginLeft: 15 }}>
              <Text style={{ color: '#666' }}>Producto / Servicio Top</Text>
              <Title style={{ fontSize: 18 }}>{data.topProduct}</Title>
            </View>
          </Card.Content>
        </Card>

        <View style={styles.footerInfo}>
          <Text style={styles.footerText}>Datos sincronizados con la nube (Supabase)</Text>
          <Text style={styles.footerSubText}>Power BI Engine v1.0 - 3ro b proyecto</Text>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F7FA' },
  navbar: { flexDirection: 'row', alignItems: 'center', paddingTop: 40, backgroundColor: '#6200EE', paddingBottom: 10 },
  navTitle: { color: '#FFF', marginLeft: 10 },
  content: { padding: 20 },
  headerLabel: { fontSize: 14, color: '#666', fontWeight: 'bold', marginBottom: 15, textTransform: 'uppercase' },
  grid: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  miniCard: { width: '48%', backgroundColor: '#FFF', borderRadius: 12, elevation: 3 },
  miniLabel: { fontSize: 12, color: '#999' },
  miniValue: { fontSize: 18, color: '#001F3F' },
  mainReportCard: { backgroundColor: '#FFF', borderRadius: 16, marginBottom: 20, elevation: 4 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  metricRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 10 },
  metricInfo: { flex: 1, marginRight: 20 },
  metricLabel: { fontSize: 13, color: '#666', marginBottom: 5 },
  metricValue: { fontWeight: 'bold', color: '#6200EE' },
  bar: { height: 6, borderRadius: 3 },
  divider: { marginVertical: 10 },
  kpiCard: { backgroundColor: '#FFF', borderRadius: 16, marginBottom: 20, elevation: 4 },
  row: { flexDirection: 'row', alignItems: 'center' },
  footerInfo: { marginTop: 20, alignItems: 'center' },
  footerText: { color: '#999', fontSize: 12 },
  footerSubText: { color: '#CCC', fontSize: 10, marginTop: 5 }
});

export default CrmDashboardScreen;