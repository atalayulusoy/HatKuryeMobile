import React,{useEffect,useState} from 'react';
import {View,Text,ScrollView,StyleSheet,TouchableOpacity,Alert,RefreshControl} from 'react-native';
import {useRouter} from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../services/api';
import {Ionicons} from '@expo/vector-icons';
const C={bg:'#18181B',card:'#27272A',text:'#FAFAFA',sec:'#A1A1AA',primary:'#10B981',border:'#3F3F46'};
export default function Admin(){
const [orders,setOrders]=useState([]);
const [couriers,setCouriers]=useState([]);
const [refreshing,setRefreshing]=useState(false);
const router=useRouter();
useEffect(()=>{load();},[]);
const load=async()=>{
try{
const [o,c]=await Promise.all([api.get('/orders'),api.get('/couriers')]);
setOrders(o.data);setCouriers(c.data);
}catch(e){console.log(e);}finally{setRefreshing(false);}
};
const calculatePrice=(km)=>{
if(!km)return 0;
if(km<5)return 120;
if(km<8)return 150;
if(km<10)return 200;
if(km<15)return 300;
if(km<18)return 400;
if(km<20)return 500;
return 600;
};
const assign=async(oid,cid)=>{
try{
await api.put(`/orders/${oid}`,{courier_id:cid,status:'assigned'});
Alert.alert('Başarılı','Kurye atandı');
load();
}catch(e){Alert.alert('Hata','Atanamadı');}
};
const logout=async()=>{await AsyncStorage.clear();router.replace('/');};
return(<View style={s.c}><View style={s.h}><Text style={s.t}>Admin Panel</Text><TouchableOpacity onPress={logout} style={s.logoutBtn}><Ionicons name="log-out-outline" size={24} color={C.primary}/></TouchableOpacity></View><ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={()=>{setRefreshing(true);load();}} tintColor={C.primary}/>}><View style={s.section}><Text style={s.sectionTitle}>Siparişler ({orders.filter(o=>o.status==='pending').length} Bekliyor)</Text>{orders.map(o=>{const km=o.distance_km||5;const price=calculatePrice(km);return(<View key={o.id} style={s.card}><View style={s.cardHeader}><Text style={s.cardTitle}>{o.restaurant_name}</Text><View style={[s.badge,{backgroundColor:o.status==='pending'?'#F59E0B':o.status==='assigned'?'#3B82F6':o.status==='in_transit'?'#8B5CF6':'#10B981'}]}><Text style={s.badgeText}>{o.status==='pending'?'Bekliyor':o.status==='assigned'?'Atandı':o.status==='in_transit'?'Yolda':'Teslim'}</Text></View></View><Text style={s.cardText}>{o.address?.mahalle||'Adres'}</Text><Text style={s.cardText}>{o.package_description}</Text><View style={s.priceBox}><Text style={s.priceLabel}>Mesafe: {km.toFixed(1)} km</Text><Text style={s.priceValue}>{price} TL</Text></View>{o.status==='pending'&&couriers.filter(c=>c.status==='available').length>0&&(<View style={s.couriersBox}><Text style={s.couriersTitle}>Müsait Kuryeler:</Text>{couriers.filter(c=>c.status==='available').map(c=>(<TouchableOpacity key={c.id} style={s.courierBtn} onPress={()=>assign(o.id,c.id)}><Ionicons name="bicycle" size={16} color="#FFF"/><Text style={s.courierBtnText}>{c.name}</Text></TouchableOpacity>))}</View>)}{o.courier_name&&<Text style={s.courierAssigned}><Ionicons name="person" size={14} color={C.primary}/> {o.courier_name}</Text>}</View>);})}</View></ScrollView></View>);}
const s=StyleSheet.create({c:{flex:1,backgroundColor:C.bg},h:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',padding:16,backgroundColor:C.card,borderBottomWidth:1,borderBottomColor:C.border},t:{fontSize:20,fontWeight:'700',color:C.text},logoutBtn:{padding:8},section:{padding:16},sectionTitle:{fontSize:18,fontWeight:'600',color:C.text,marginBottom:16},card:{backgroundColor:C.card,borderRadius:12,padding:16,marginBottom:12},cardHeader:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:8},cardTitle:{fontSize:16,fontWeight:'600',color:C.text,flex:1},badge:{paddingHorizontal:10,paddingVertical:4,borderRadius:12},badgeText:{color:'#FFF',fontSize:11,fontWeight:'600'},cardText:{fontSize:14,color:C.sec,marginBottom:4},priceBox:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginTop:8,padding:12,backgroundColor:C.bg,borderRadius:8},priceLabel:{fontSize:14,color:C.sec},priceValue:{fontSize:18,fontWeight:'700',color:C.primary},couriersBox:{marginTop:12,padding:12,backgroundColor:C.bg,borderRadius:8},couriersTitle:{fontSize:13,fontWeight:'600',color:C.text,marginBottom:8},courierBtn:{flexDirection:'row',alignItems:'center',gap:8,backgroundColor:C.primary,padding:10,borderRadius:8,marginBottom:6},courierBtnText:{color:'#FFF',fontSize:14,fontWeight:'500'},courierAssigned:{fontSize:13,color:C.primary,marginTop:8}});