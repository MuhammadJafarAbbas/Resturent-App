import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useAuth } from '../context/AuthContext';
import LoginScreen from '../screens/auth/LoginScreen';
import CustomerHomeScreen from '../screens/customer/CustomerHomeScreen';
import CartScreen from '../screens/customer/CartScreen';
import CheckoutScreen from '../screens/customer/CheckoutScreen';
import OrderHistoryScreen from '../screens/customer/OrderHistoryScreen';
import ProfileScreen from '../screens/customer/ProfileScreen';
import AdminDashboardScreen from '../screens/admin/AdminDashboardScreen';
import OrderManagementScreen from '../screens/admin/OrderManagementScreen';
import MenuManagementScreen from '../screens/admin/MenuManagementScreen';
import InventoryManagementScreen from '../screens/admin/InventoryManagementScreen';
import ReportsScreen from '../screens/admin/ReportsScreen';
import ExpenseManagementScreen from '../screens/admin/ExpenseManagementScreen';
import StaffManagementScreen from '../screens/admin/StaffManagementScreen';
import SettingsScreen from '../screens/admin/SettingsScreen';
import Icon from 'react-native-vector-icons/MaterialIcons';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

// Customer Tabs
function CustomerTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ color, size }) => {
          let iconName;
          if (route.name === 'Home') iconName = 'home';
          else if (route.name === 'Menu') iconName = 'restaurant-menu';
          else if (route.name === 'Cart') iconName = 'shopping-cart';
          else if (route.name === 'Orders') iconName = 'history';
          else if (route.name === 'Profile') iconName = 'person';
          return <Icon name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#FF6B35',
        headerShown: false,
      })}
    >
      <Tab.Screen name="Home" component={CustomerHomeScreen} />
      <Tab.Screen name="Menu" component={CustomerHomeScreen} />
      <Tab.Screen name="Cart" component={CartScreen} />
      <Tab.Screen name="Orders" component={OrderHistoryScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

// Admin Tabs (all working screens)
function AdminTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ color, size }) => {
          let iconName;
          if (route.name === 'Dashboard') iconName = 'dashboard';
          else if (route.name === 'Orders') iconName = 'list';
          else if (route.name === 'Menu') iconName = 'restaurant-menu';
          else if (route.name === 'Inventory') iconName = 'inventory';
          else if (route.name === 'Reports') iconName = 'bar-chart';
          else if (route.name === 'Expenses') iconName = 'attach-money';
          else if (route.name === 'Staff') iconName = 'people';
          else if (route.name === 'Settings') iconName = 'settings';
          return <Icon name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#FF6B35',
        headerShown: false,
      })}
    >
      <Tab.Screen name="Dashboard" component={AdminDashboardScreen} />
      <Tab.Screen name="Orders" component={OrderManagementScreen} />
      <Tab.Screen name="Menu" component={MenuManagementScreen} />
      <Tab.Screen name="Inventory" component={InventoryManagementScreen} />
      <Tab.Screen name="Reports" component={ReportsScreen} />
      <Tab.Screen name="Expenses" component={ExpenseManagementScreen} />
      <Tab.Screen name="Staff" component={StaffManagementScreen} />
      <Tab.Screen name="Settings" component={SettingsScreen} />
    </Tab.Navigator>
  );
}

// App Stack
function AppStack({ userRole }) {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {userRole === 'admin' ? (
        <Stack.Screen name="AdminTabs" component={AdminTabs} />
      ) : (
        <>
          <Stack.Screen name="CustomerTabs" component={CustomerTabs} />
          <Stack.Screen name="Checkout" component={CheckoutScreen} />
        </>
      )}
    </Stack.Navigator>
  );
}

export default function AppNavigator() {
  const { user, userRole, loading } = useAuth();
  if (loading) return null;
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!user ? (
          <Stack.Screen name="Login" component={LoginScreen} />
        ) : (
          <Stack.Screen name="App">
            {() => <AppStack userRole={userRole} />}
          </Stack.Screen>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}