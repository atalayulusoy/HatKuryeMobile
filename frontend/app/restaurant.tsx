import React,{useState,useEffect} from 'react';
import {View,Text,TextInput,TouchableOpacity,StyleSheet,Alert,ScrollView,ActivityIndicator} from 'react-native';
import {useRouter} from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../services/api';
import {Ionicons} from '@expo/vector-icons';
const C={bg:'#18181B',card:'#27272A',text:'#FAFAFA',sec:'#A1A1AA',primary:'#10B981',border:'#3F3F46'};
export default function Restaurant(){
const [addr,setAddr]=useState('');
const [pkg,setPkg]=useState('');
const [custName,setCustName]=useState('');
const [custPhone,setCustPhone]=useState('');
const [loading,setLoading]=useState(false);
const [orders,setOrders]=useState([]);
const [user,setUser]=useState(null);
const router=useRouter();
useEffect(()=>{loadUser();},[]);
const loadUser=async()=>{
const u=JSON.parse(await AsyncStorage.getItem('user'));
setUser(u);
loadOrders(u.restaurant_id);
};
const loadOrders=async(rid)=>{
try{
const res=await api.get('/orders',{params:{restaurant_id:rid}});
setOrders(res.data);
}catch(e){console.log(e);}
};
const create=async()=>{
if(!addr||!pkg){Alert.alert('Hata','Adres ve paket bilgisi gerekli');return;}
setLoading(true);
try{
await api.post('/orders',{address:{mahalle:addr,sokak:'',bina_no:'',daire_no:''},package_description:pkg,customer_name:custName||null,customer_phone:custPhone||null,customer_location:{lat:41.02,lng:28.68},distance_km:Math.random()*15+2});
Alert.alert('Başarılı','Kurye çağrıldı! Admin siparişinizi alacak.');
setAddr('');setPkg('');setCustName('');setCustPhone('');
if(user)loadOrders(user.restaurant_id);
}catch(e){Alert.alert('Hata','Oluşturulamadı');}finally{setLoading(false);}
};
const logout=async()=>{await AsyncStorage.clear();router.replace('/');};
return(<View style={s.c}><View style={s.h}><Text style={s.t}>Restoran Panel</Text><TouchableOpacity onPress={logout} style={s.logoutBtn}><Ionicons name="log-out-outline" size={24} color={C.primary}/></TouchableOpacity></View><ScrollView contentContainerStyle={{padding:16}}><View style={s.section}><Text style={s.sectionTitle}>Kurye Çağır</Text><Text style={s.l}>Müşteri Adresi *</Text><TextInput style={s.i} placeholder="Mahalle, Sokak, Bina No" placeholderTextColor={C.sec} value={addr} onChangeText={setAddr}/><Text style={s.l}>Paket Bilgisi *</Text><TextInput style={s.i} placeholder="2 Pizza, 1 Kola" placeholderTextColor={C.sec} value={pkg} onChangeText={setPkg}/><Text style={s.l}>Müşteri Adı</Text><TextInput style={s.i} placeholder="Opsiyonel" placeholderTextColor={C.sec} value={custName} onChangeText={setCustName}/><Text style={s.l}>Müşteri Telefon</Text><TextInput style={s.i} placeholder="Opsiyonel" placeholderTextColor={C.sec} value={custPhone} onChangeText={setCustPhone} keyboardType="phone-pad"/><TouchableOpacity style={[s.b,loading&&{opacity:0.6}]} onPress={create} disabled={loading}>{loading?<ActivityIndicator color="#FFF"/>:<><Ionicons name="call" size={20} color="#FFF"/><Text style={s.bText}>KURYE ÇAĞIR</Text></>}</TouchableOpacity></View><View style={s.section}><Text style={s.sectionTitle}>Son Siparişler ({orders.length})</Text>{orders.slice(0,10).map(o=>(<View key={o.id} style={s.orderCard}><View style={s.orderHeader}><Text style={s.orderAddr}>{o.address?.mahalle}</Text><View style={[s.badge,{backgroundColor:o.status==='pending'?'#F59E0B':o.status==='assigned'?'#3B82F6':o.status==='in_transit'?'#8B5CF6':'#10B981'}]}><Text style={s.badgeText}>{o.status==='pending'?'Bekliyor':o.status==='assigned'?'Atandı':o.status==='in_transit'?'Yolda':'Teslim'}</Text></View></View><Text style={s.orderPkg}>{o.package_description}</Text>{o.courier_name&&<Text style={s.orderCourier}><Ionicons name="bicycle" size={12} color={C.primary}/> {o.courier_name}</Text>}</View>))}</View></ScrollView></View>);}
const s=StyleSheet.create({c:{flex:1,backgroundColor:C.bg},h:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',padding:16,backgroundColor:C.card,borderBottomWidth:1,borderBottomColor:C.border},t:{fontSize:20,fontWeight:'700',color:C.text},logoutBtn:{padding:8},section:{marginBottom:24},sectionTitle:{fontSize:18,fontWeight:'600',color:C.text,marginBottom:16},l:{fontSize:14,color:C.sec,marginBottom:8,marginTop:12},i:{backgroundColor:C.card,borderRadius:8,padding:14,color:C.text,borderWidth:1,borderColor:C.border},b:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8,backgroundColor:C.primary,borderRadius:12,padding:16,marginTop:20},bText:{color:'#FFF',fontWeight:'600',fontSize:16},orderCard:{backgroundColor:C.card,borderRadius:8,padding:12,marginBottom:8},orderHeader:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:4},orderAddr:{fontSize:14,fontWeight:'600',color:C.text,flex:1},badge:{paddingHorizontal:8,paddingVertical:3,borderRadius:10},badgeText:{color:'#FFF',fontSize:10,fontWeight:'600'},orderPkg:{fontSize:13,color:C.sec,marginBottom:4},orderCourier:{fontSize:12,color:C.primary,marginTop:4}});