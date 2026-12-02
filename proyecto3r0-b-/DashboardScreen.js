import React, { useState, useCallback } from 'react';
import { View, StyleSheet, ScrollView, Platform, Dimensions, TouchableOpacity } from 'react-native';
import { Title, Text, IconButton, Card, Avatar, ProgressBar, Divider, Button } from 'react-native-paper';
import { useFocusEffect } from '@react-navigation/native';
import { supabase } from './supabase';

const DashboardScreen = ({ navigation }) => {
  const [filter, setFilter] = useState('total'); // 'total', 'mensual', 'anual'
  const [metrics, setStats] = useState({
    totalIngresos: 0,
    totalGastos: 0,
    balance: 0,
    porcentajeGasto: 0,
    prediccion: '',
    diagnostico: '',
   colorStatus: '#4CAF50',
    isSimulated: false
  });

  const calculateMetrics = async () => {
    setStats(prev => ({ ...prev, isSimulated: false }));
    
    const { data, error } = await supabase
      .from('transacciones')
      .select('*');

    if (data) {
      let filteredData = [...data];
      const now = new Date();
      const currentMonth = now.getMonth();
      const currentYear = now.getFullYear();
      let isSimulated = false;

      // Filtrar por fechas
      if (filter === 'mensual') {
        filteredData = data.filter(t => {
          const d = new Date(t.created_at);
          return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
        });
      } else if (filter === 'anual') {
        filteredData = data.filter(t => {
          const d = new Date(t.created_at);
          return d.getFullYear() === currentYear;
        });
      }

      let ing = filteredData.filter(t => t.tipo === 'ingreso' && !t.is_annulled).reduce((acc, curr) => acc + curr.monto, 0);
      let gas = filteredData.filter(t => t.tipo === 'gasto').reduce((acc, curr) => acc + curr.monto, 0);

      // Encontrar la fecha de la primera transacción en el set filtrado para proyectar sobre días reales
      let firstTransDate = now;
      if (filteredData.length > 0) {
        const dates = filteredData.map(t => new Date(t.created_at).getTime());
        firstTransDate = new Date(Math.min(...dates));
      }
      const oneDay = 1000 * 60 * 60 * 24;

      // Lógica de Simulación Proyectada (Proyección de tendencia)
      if (filter === 'mensual') {
        const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const effectiveStart = firstTransDate > startOfMonth ? firstTransDate : startOfMonth;
        const daysPassed = Math.max(1, Math.floor((now - effectiveStart) / oneDay) + 1);

        if (now.getDate() < daysInMonth && ing > 0) {
          ing = (ing / daysPassed) * daysInMonth;
          gas = (gas / daysPassed) * daysInMonth;
          isSimulated = true;
        }
      } else if (filter === 'anual') {
        const startOfYear = new Date(now.getFullYear(), 0, 1);
        const effectiveStart = firstTransDate > startOfYear ? firstTransDate : startOfYear;
        const daysPassed = Math.max(1, Math.floor((now - effectiveStart) / oneDay) + 1);
        const totalDaysInYear = (now.getFullYear() % 4 === 0) ? 366 : 365;

        if (daysPassed < totalDaysInYear && ing > 0) {
          ing = (ing / daysPassed) * totalDaysInYear;
          gas = (gas / daysPassed) * totalDaysInYear;
          isSimulated = true;
        }
      }

      const bal = ing - gas;
      
      const pct = ing > 0 ? (gas / ing) : (gas > 0 ? 1 : 0);
      
      let pred = '';
      let diag = '';
      let color = '#4CAF50';

      if (ing > gas * 1.5) {
        pred = 'Tendencia al Crecimiento';
        diag = 'Tu negocio es altamente rentable. Tienes un margen de seguridad amplio.';
        color = '#4CAF50';
      } else if (ing > gas) {
        pred = 'Estabilidad Financiera';
        diag = 'Los ingresos cubren los gastos, pero podrías optimizar costos operativos.';
        color = '#2196F3';
      } else {
        pred = 'Riesgo de Liquidez';
        diag = 'Tus gastos superan o igualan tus ingresos. Revisa tus deudas y reduce costos fijos.';
        color = '#F44336';
      }

      setStats({
        totalIngresos: ing,
        totalGastos: gas,
        balance: bal,
        porcentajeGasto: pct > 1 ? 1 : pct,
        prediccion: pred,
        diagnostico: diag,
        colorStatus: color,
        isSimulated: isSimulated
      });
    }
  };

  useFocusEffect(useCallback(() => { calculateMetrics(); }, [filter]));

  return (
    <View style={styles.container}>
      <View style={styles.navbar}>
        <IconButton icon="home" iconColor="#FFF" onPress={() => navigation.navigate('Menu')} />
        <Title style={styles.navTitle}>Balance General</Title>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Selector de Período */}
        <View style={styles.filterContainer}>
          <TouchableOpacity 
            style={[styles.filterBtn, filter === 'total' && styles.filterBtnActive]} 
            onPress={() => setFilter('total')}
          ><Text style={[styles.filterBtnText, filter === 'total' && styles.filterBtnTextActive]}>Total</Text></TouchableOpacity>
          <TouchableOpacity 
            style={[styles.filterBtn, filter === 'mensual' && styles.filterBtnActive]} 
            onPress={() => setFilter('mensual')}
          ><Text style={[styles.filterBtnText, filter === 'mensual' && styles.filterBtnTextActive]}>Mensual</Text></TouchableOpacity>
          <TouchableOpacity 
            style={[styles.filterBtn, filter === 'anual' && styles.filterBtnActive]} 
            onPress={() => setFilter('anual')}
          ><Text style={[styles.filterBtnText, filter === 'anual' && styles.filterBtnTextActive]}>Anual</Text></TouchableOpacity>
        </View>

        <Card style={styles.mainCard}>
          <Card.Content>
            <Text style={styles.label}>{metrics.isSimulated ? 'Balance Neto Proyectado' : 'Balance Neto Real'}</Text>
            <Title style={[styles.balanceValue, { color: metrics.balance >= 0 ? '#4CAF50' : '#F44336' }]}>
              ${metrics.balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </Title>
            <Divider style={styles.divider} />
            <View style={styles.rowStats}>
              <View>
                <Text style={styles.miniLabel}>{metrics.isSimulated ? 'Ingresos Est.' : 'Ingresos'}</Text>
                <Text style={styles.ingresoText}>+${metrics.totalIngresos.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.miniLabel}>{metrics.isSimulated ? 'Gastos Est.' : 'Gastos'}</Text>
                <Text style={styles.gastoText}>-${metrics.totalGastos.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Text>
              </View>
            </View>
          </Card.Content>
        </Card>

        <Title style={styles.sectionTitle}>Diagnóstico Pro (IA)</Title>
        <Card style={styles.diagCard}>
          <Card.Content>
            <View style={styles.row}>
              <Avatar.Icon size={40} icon="chart-timeline-variant" backgroundColor={metrics.colorStatus} />
              <View style={{ marginLeft: 15, flex: 1 }}>
                <Title style={{ fontSize: 18, color: metrics.colorStatus }}>{metrics.prediccion}</Title>
                <Text style={styles.diagText}>{metrics.diagnostico}</Text>
              </View>
            </View>
            <View style={{ marginTop: 25 }}>
              <View style={styles.rowSpace}>
                <Text style={{ color: '#666', fontWeight: '500' }}>Eficiencia Operativa (Gasto)</Text>
                <Text style={{ fontWeight: 'bold' }}>{(metrics.porcentajeGasto * 100).toFixed(0)}%</Text>
              </View>
              <ProgressBar progress={metrics.porcentajeGasto} color={metrics.colorStatus} style={styles.progress} />
            </View>
          </Card.Content>
        </Card>

        <Card style={styles.infoCard}>
          <Card.Content style={styles.row}>
            <IconButton icon="lightbulb-on-outline" iconColor="#FFD600" />
            <Text style={styles.tipText}>Tip: Los negocios con gastos menores al 60% de ingresos escalan más rápido.</Text>
          </Card.Content>
        </Card>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#001F3F' },
  navbar: { flexDirection: 'row', alignItems: 'center', paddingTop: Platform.OS === 'ios' ? 50 : 10, backgroundColor: '#002B5B', paddingBottom: 10 },
  navTitle: { color: '#FFF', marginLeft: 10 },
  content: { padding: 20 },
  filterContainer: { flexDirection: 'row', backgroundColor: '#002B5B', borderRadius: 25, padding: 5, marginBottom: 20, justifyContent: 'space-between' },
  filterBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 20 },
  filterBtnActive: { backgroundColor: '#2196F3' },
  filterBtnText: { color: '#B0BEC5', fontWeight: 'bold', fontSize: 13 },
  filterBtnTextActive: { color: '#FFF' },
  mainCard: { backgroundColor: '#FFF', borderRadius: 15, elevation: 8, marginBottom: 25 },
  label: { color: '#666', fontSize: 14, textAlign: 'center' },
  balanceValue: { fontSize: 32, fontWeight: 'bold', textAlign: 'center', marginVertical: 10 },
  divider: { marginVertical: 15 },
  rowStats: { flexDirection: 'row', justifyContent: 'space-between' },
  miniLabel: { fontSize: 12, color: '#999' },
  ingresoText: { color: '#4CAF50', fontWeight: 'bold', fontSize: 18 },
  gastoText: { color: '#F44336', fontWeight: 'bold', fontSize: 18 },
  sectionTitle: { color: '#FFF', marginBottom: 15, fontSize: 20 },
  diagCard: { backgroundColor: '#FFF', borderRadius: 15, marginBottom: 20 },
  row: { flexDirection: 'row', alignItems: 'center' },
  diagText: { color: '#444', fontSize: 13, marginTop: 5, lineHeight: 18 },
  rowSpace: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 },
  progress: { height: 10, borderRadius: 5 },
  infoCard: { backgroundColor: '#002B5B', borderRadius: 12 },
  tipText: { color: '#B0BEC5', flex: 1, fontSize: 12, fontStyle: 'italic' }
});

export default DashboardScreen;