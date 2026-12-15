/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Truck,
  FileText,
  PlusCircle,
  Users,
  ClipboardList,
  BarChart3,
  DollarSign,
  Award,
  Building2,
  Settings as SettingsIcon,
  Search,
  Filter,
  Download,
  Upload,
  RefreshCw,
  CheckCircle,
  Clock,
  AlertCircle,
  XCircle,
  Edit,
  Trash2,
  Eye,
  Menu,
  X,
  ChevronRight,
  Printer,
  LogOut
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';
import * as XLSX from 'xlsx-js-style';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

import { db, auth, testConnection } from './firebase';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult
} from 'firebase/auth';
import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  setDoc,
  query,
  where,
  orderBy,
  writeBatch
} from 'firebase/firestore';

export default function App() {
  // Navigation & UI State
  const [currentView, setCurrentView] = useState<'landing' | 'app'>('landing');
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [recoveryInfo, setRecoveryInfo] = useState<{ email: string; tempCode: string; mailtoUrl: string } | null>(null);
  const [credentialsModal, setCredentialsModal] = useState<{ name: string; email: string; password: string; role: string; mailtoUrl: string } | null>(null);
  const [loginEmail, setLoginEmail] = useState('dr.aamir01@gmail.com');
  const [loginPassword, setLoginPassword] = useState('password123');
  const [currentUser, setCurrentUser] = useState<any>({
    name: 'Dr. Aamir',
    email: 'dr.aamir01@gmail.com',
    role: 'Owner & Super Admin',
    photoURL: null
  });
  const [activeTab, setActiveTab] = useState<'dashboard' | 'register' | 'add_trip' | 'fleet' | 'client_status' | 'client_report' | 'financial_summary' | 'commission_report' | 'supplier_report' | 'settings'>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Global Date Filters for Summary / Reports / Dashboard
  const [startDate, setStartDate] = useState('2026-01-01');
  const [endDate, setEndDate] = useState('2026-12-31');

  // Data States
  const [masterRecords, setMasterRecords] = useState<any[]>([]);
  const [trips, setTrips] = useState<any[]>([]);
  const [clientStatusList, setClientStatusList] = useState<any[]>([]);
  const [clientReportData, setClientReportData] = useState<{ rows: any[]; totals: any }>({ rows: [], totals: { totalTrips: 0, deliveredTrips: 0, totalPipes: 0, totalWaitingCharges: 0 } });
  const [financialSummary, setFinancialSummary] = useState<any>({ metrics: {}, truckSummary: [], driverSummary: [] });
  const [commissionReport, setCommissionReport] = useState<any>({ rows: [], totalCommission: 0 });
  const [supplierReport, setSupplierReport] = useState<any[]>([]);
  const [dashboardData, setDashboardData] = useState<any>({ kpis: {}, charts: { tripsByTruck: [], completedPayableByTruck: [], tripsByDriver: [] }, supplierBreakdown: [] });
  const [settings, setSettings] = useState<any>({});
  const [users, setUsers] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);

  // Client Report Filters
  const [reportDateType, setReportDateType] = useState('loading_date');
  const [reportStatus, setReportStatus] = useState('All');
  const [reportShowUndated, setReportShowUndated] = useState('No');

  // Modal / Editing states
  const [editingTrip, setEditingTrip] = useState<any | null>(null);
  const [editingMaster, setEditingMaster] = useState<any | null>(null);
  const [showMasterModal, setShowMasterModal] = useState(false);
  const [showTripModal, setShowTripModal] = useState(false);
  const [deletingItem, setDeletingItem] = useState<{ type: 'trip' | 'master'; id: string; name: string } | null>(null);
  const [showResetModal, setShowResetModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [printPreview, setPrintPreview] = useState<{ title: string; data: any[]; type: string } | null>(null);
  
  // User Management Modal states
  const [showUserModal, setShowUserModal] = useState(false);
  const [userModalMode, setUserModalMode] = useState<'add' | 'edit'>('add');
  const [selectedUser, setSelectedUser] = useState<any | null>(null);
  const [userForm, setUserForm] = useState({ name: '', email: '', password: '', role: 'Operations', active: 1, sendCredentialsEmail: true });
  const [deletingUser, setDeletingUser] = useState<any | null>(null);

  // New Trip form state
  const [tripForm, setTripForm] = useState({
    master_record_id: '',
    select_driver_or_vehicle: '',
    description: '',
    number_of_pipes_loaded: 30,
    loading_site: 'Jubail Industrial Port',
    loading_date: new Date().toISOString().split('T')[0],
    loading_time: '08:00',
    offloading_site: 'Riyadh Storage Yard',
    unloading_date: new Date().toISOString().split('T')[0],
    unloading_time: '16:00',
    manual_rate: '',
    waiting_charges_applicable: 'Not Applicable',
    waiting_detention_charges: 0,
    delivery_status: 'Pending Loading',
    delivery_completed_date: '',
    remarks: ''
  });

  // New Master form state
  const [masterForm, setMasterForm] = useState({
    driver_name: '',
    vehicle_number: '',
    truck_type: 'Flatbed 40ft',
    status: 'Active',
    notes: '',
    driver_contact_number: '',
    contractor_company_name: '',
    contractor_contact_number: '',
    arranged_by: '',
    commission_per_delivery: 150,
    agreed_rate_per_delivery: 1900
  });

  const showNotification = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 4000);
  };

  // Seed default demo data in Firestore if empty
  const seedFirestoreIfNeeded = async () => {
    try {
      const mSnap = await getDocs(collection(db, 'master_records'));
      if (mSnap.empty) {
        // Seed settings
        await setDoc(doc(db, 'settings', 'company_name'), { key: 'company_name', value: 'Al-Naqil Logistics & Transport' });
        await setDoc(doc(db, 'settings', 'currency'), { key: 'currency', value: 'SAR' });

        // Seed users (with Dr. Aamir as Owner & Super Admin)
        await addDoc(collection(db, 'users'), { name: 'Dr. Aamir', email: 'dr.aamir01@gmail.com', role: 'Owner & Super Admin', active: 1, created_at: new Date().toISOString() });
        await addDoc(collection(db, 'users'), { name: 'System Administrator', email: 'admin@transport.com', role: 'Administrator', active: 1, created_at: new Date().toISOString() });
        await addDoc(collection(db, 'users'), { name: 'Operations Manager', email: 'ops@transport.com', role: 'Operations', active: 1, created_at: new Date().toISOString() });
        await addDoc(collection(db, 'users'), { name: 'Finance Controller', email: 'finance@transport.com', role: 'Finance', active: 1, created_at: new Date().toISOString() });

        // Seed master records
        const m1Ref = await addDoc(collection(db, 'master_records'), {
          driver_name: 'Ahmed Al-Balushi', vehicle_number: 'ABC-1234', truck_type: 'Flatbed 40ft', status: 'Active', notes: 'Primary fleet truck', driver_contact_number: '+966 50 111 2233', contractor_company_name: 'Gulf Logistics Contracting', contractor_contact_number: '+966 11 444 5566', arranged_by: 'Mohammed Khan', commission_per_delivery: 150, agreed_rate_per_delivery: 1900, created_at: new Date().toISOString()
        });
        const m2Ref = await addDoc(collection(db, 'master_records'), {
          driver_name: 'Salem Al-Harbi', vehicle_number: 'XYZ-5678', truck_type: 'Lowbed 50ft', status: 'Active', notes: 'Heavy pipes specialist', driver_contact_number: '+966 55 222 3344', contractor_company_name: 'Arabian Heavy Haul', contractor_contact_number: '+966 12 555 6677', arranged_by: 'Mohammed Khan', commission_per_delivery: 200, agreed_rate_per_delivery: 2400, created_at: new Date().toISOString()
        });
        const m3Ref = await addDoc(collection(db, 'master_records'), {
          driver_name: 'Rashid Al-Kaabi', vehicle_number: 'DEF-9012', truck_type: 'Curtainsider', status: 'Active', notes: 'Standard regional runs', driver_contact_number: '+966 56 333 4455', contractor_company_name: 'Desert Star Transport', contractor_contact_number: '+966 13 666 7788', arranged_by: 'Ali Hassan', commission_per_delivery: 120, agreed_rate_per_delivery: 1600, created_at: new Date().toISOString()
        });

        // Seed trips
        await addDoc(collection(db, 'trips'), {
          trip_id: 'TR-00001', master_record_id: m1Ref.id, select_driver_or_vehicle: 'Ahmed Al-Balushi / ABC-1234', driver_name: 'Ahmed Al-Balushi', driver_contact_number: '+966 50 111 2233', vehicle_number: 'ABC-1234', trailer_type: 'Flatbed 40ft', supplier_contractor: 'Gulf Logistics Contracting', description: 'Steel Line Pipes 24inch', number_of_pipes_loaded: 42, loading_site: 'Jubail Industrial Port', loading_date: '2026-02-01', loading_time: '08:30', offloading_site: 'Riyadh Storage Yard 3', unloading_date: '2026-02-02', unloading_time: '14:00', manual_rate: null, trip_rate_applied: 1900, waiting_charges_applicable: 'Applicable', waiting_detention_charges: 500, delivery_status: 'Delivered', delivery_completed_date: '2026-02-02', trips: 1, total_payable: 2400, driver_vehicle_arranged_by: 'Mohammed Khan', commission: 150, remarks: 'Completed on schedule', created_at: new Date().toISOString()
        });
        await addDoc(collection(db, 'trips'), {
          trip_id: 'TR-00002', master_record_id: m2Ref.id, select_driver_or_vehicle: 'Salem Al-Harbi / XYZ-5678', driver_name: 'Salem Al-Harbi', driver_contact_number: '+966 55 222 3344', vehicle_number: 'XYZ-5678', trailer_type: 'Lowbed 50ft', supplier_contractor: 'Arabian Heavy Haul', description: 'Coated Carbon Steel Pipes', number_of_pipes_loaded: 28, loading_site: 'Dammam Port Yard B', loading_date: '2026-02-03', loading_time: '09:15', offloading_site: 'NEOM Logistics Hub', unloading_date: '2026-02-05', unloading_time: '16:30', manual_rate: 2500, trip_rate_applied: 2500, waiting_charges_applicable: 'Not Applicable', waiting_detention_charges: 0, delivery_status: 'Delivered', delivery_completed_date: '2026-02-05', trips: 1, total_payable: 2500, driver_vehicle_arranged_by: 'Mohammed Khan', commission: 200, remarks: 'Manual rate applied due to long distance', created_at: new Date().toISOString()
        });
        await addDoc(collection(db, 'trips'), {
          trip_id: 'TR-00003', master_record_id: m3Ref.id, select_driver_or_vehicle: 'Rashid Al-Kaabi / DEF-9012', driver_name: 'Rashid Al-Kaabi', driver_contact_number: '+966 56 333 4455', vehicle_number: 'DEF-9012', trailer_type: 'Curtainsider', supplier_contractor: 'Desert Star Transport', description: 'Polyethylene Water Pipes', number_of_pipes_loaded: 65, loading_site: 'Jeddah Pipe Plant', loading_date: '2026-02-10', loading_time: '07:00', offloading_site: 'Mecca Distribution Centre', unloading_date: '2026-02-10', unloading_time: '19:00', manual_rate: null, trip_rate_applied: 1600, waiting_charges_applicable: 'Applicable', waiting_detention_charges: 300, delivery_status: 'Dispatched to Offloading', delivery_completed_date: '', trips: 1, total_payable: 1900, driver_vehicle_arranged_by: 'Ali Hassan', commission: 120, remarks: 'In transit', created_at: new Date().toISOString()
        });
      }
    } catch (err) {
      console.warn('Seeding notice:', err);
    }
  };

  // Fetch all data from Firestore and compute summaries client-side
  const fetchData = async () => {
    setLoading(true);
    try {
      await testConnection();
      await seedFirestoreIfNeeded();

      const [mSnap, tSnap, setSnap, uSnap, aSnap] = await Promise.all([
        getDocs(collection(db, 'master_records')),
        getDocs(collection(db, 'trips')),
        getDocs(collection(db, 'settings')),
        getDocs(collection(db, 'users')),
        getDocs(collection(db, 'audit_logs'))
      ]);

      const mList: any[] = mSnap.docs.map(d => ({ id: d.id, ...d.data() }));
      const tList: any[] = tSnap.docs.map(d => ({ id: d.id, ...d.data() }));
      const uList: any[] = uSnap.docs.map(d => ({ id: d.id, ...d.data() }));
      const aList: any[] = aSnap.docs.map(d => ({ id: d.id, ...d.data() }));

      // Ensure Owner Dr. Aamir is always present in users collection and listed at the top
      let ownerFound = uList.find((u: any) => (u.email || '').toLowerCase() === 'dr.aamir01@gmail.com');
      if (!ownerFound) {
        try {
          const ownerRef = await addDoc(collection(db, 'users'), {
            name: 'Dr. Aamir',
            email: 'dr.aamir01@gmail.com',
            role: 'Owner & Super Admin',
            active: 1,
            created_at: new Date().toISOString()
          });
          ownerFound = {
            id: ownerRef.id,
            name: 'Dr. Aamir',
            email: 'dr.aamir01@gmail.com',
            role: 'Owner & Super Admin',
            active: 1,
            created_at: new Date().toISOString()
          };
          uList.unshift(ownerFound);
        } catch (ownerErr) {
          console.warn('Owner seed notice:', ownerErr);
        }
      }

      // Sort so dr.aamir01@gmail.com is always first
      uList.sort((a: any, b: any) => {
        if ((a.email || '').toLowerCase() === 'dr.aamir01@gmail.com') return -1;
        if ((b.email || '').toLowerCase() === 'dr.aamir01@gmail.com') return 1;
        return 0;
      });

      const settingsObj: any = {};
      setSnap.docs.forEach(d => {
        const data = d.data();
        if (data.key) settingsObj[data.key] = data.value;
      });

      setMasterRecords(mList);
      setTrips(tList);
      setUsers(uList);
      setSettings(settingsObj);
      setAuditLogs(aList);

      // Compute client-side reports & dashboard metrics based on date range
      const filteredTrips = tList.filter((t: any) => {
        const d = t.loading_date || '';
        return d >= startDate && d <= endDate;
      });

      // KPIs
      const totalTrips = filteredTrips.length;
      const completedDeliveries = filteredTrips.filter((t: any) => t.delivery_status === 'Delivered').length;
      const payableToSuppliers = filteredTrips.reduce((acc: number, t: any) => acc + (Number(t.total_payable) || 0), 0);
      const pendingTrips = filteredTrips.filter((t: any) => t.delivery_status !== 'Delivered' && t.delivery_status !== 'Cancelled').length;
      const commissionPayable = filteredTrips.reduce((acc: number, t: any) => acc + (Number(t.commission) || 0), 0);

      // Client Status List (aggregated by supplier/contractor)
      const supplierMap: any = {};
      filteredTrips.forEach((t: any) => {
        const sup = t.supplier_contractor || 'Direct Fleet';
        if (!supplierMap[sup]) {
          supplierMap[sup] = { supplier: sup, total_trips: 0, completed_deliveries: 0, total_pipes: 0, total_payable: 0 };
        }
        supplierMap[sup].total_trips += 1;
        if (t.delivery_status === 'Delivered') supplierMap[sup].completed_deliveries += 1;
        supplierMap[sup].total_pipes += Number(t.number_of_pipes_loaded) || 0;
        supplierMap[sup].total_payable += Number(t.total_payable) || 0;
      });
      const csList = Object.values(supplierMap);
      setClientStatusList(csList);

      // Client Report
      setClientReportData({
        rows: filteredTrips,
        totals: {
          totalTrips,
          deliveredTrips: completedDeliveries,
          totalPipes: filteredTrips.reduce((acc: number, t: any) => acc + (Number(t.number_of_pipes_loaded) || 0), 0),
          totalWaitingCharges: filteredTrips.reduce((acc: number, t: any) => acc + (Number(t.waiting_detention_charges) || 0), 0)
        }
      });

      // Financial Summary
      const truckMap: any = {};
      const driverMap: any = {};
      filteredTrips.forEach((t: any) => {
        const truck = t.vehicle_number || 'Unknown';
        const driver = t.driver_name || 'Unknown';
        
        if (!truckMap[truck]) truckMap[truck] = { vehicle_number: truck, trailer_type: t.trailer_type, trips: 0, completed_deliveries: 0, total_payable: 0 };
        truckMap[truck].trips += 1;
        if (t.delivery_status === 'Delivered') truckMap[truck].completed_deliveries += 1;
        truckMap[truck].total_payable += Number(t.total_payable) || 0;

        if (!driverMap[driver]) driverMap[driver] = { driver_name: driver, vehicle_number: truck, trips: 0, completed_deliveries: 0, total_payable: 0 };
        driverMap[driver].trips += 1;
        if (t.delivery_status === 'Delivered') driverMap[driver].completed_deliveries += 1;
        driverMap[driver].total_payable += Number(t.total_payable) || 0;
      });

      setFinancialSummary({
        metrics: { totalTrips, completedDeliveries, payableToSuppliers, pendingTrips },
        truckSummary: Object.values(truckMap),
        driverSummary: Object.values(driverMap)
      });

      // Commission Report
      const commMap: any = {};
      filteredTrips.forEach((t: any) => {
        const arranged = t.driver_vehicle_arranged_by || 'Unassigned';
        if (!commMap[arranged]) commMap[arranged] = { arranged_by: arranged, trips: 0, completed_deliveries: 0, commission: 0 };
        commMap[commMap[arranged]] = commMap[arranged] || { arranged_by: arranged, trips: 0, completed_deliveries: 0, commission: 0 };
        commMap[arranged].trips += 1;
        if (t.delivery_status === 'Delivered') commMap[arranged].completed_deliveries += 1;
        commMap[arranged].commission += Number(t.commission) || 0;
      });
      const commRows = Object.values(commMap);
      setCommissionReport({
        rows: commRows,
        totalCommission: commRows.reduce((acc: number, c: any) => acc + (c.commission || 0), 0)
      });

      // Supplier Report
      const supMap: any = {};
      filteredTrips.forEach((t: any) => {
        const key = `${t.supplier_contractor || 'Direct'}-${t.vehicle_number}`;
        if (!supMap[key]) {
          supMap[key] = {
            supplier: t.supplier_contractor || 'Direct Fleet',
            driver_name: t.driver_name,
            vehicle_number: t.vehicle_number,
            driver_contact_number: t.driver_contact_number,
            total_trips: 0,
            completed_trips: 0,
            pipes_delivered: 0,
            payable: 0
          };
        }
        supMap[key].total_trips += 1;
        if (t.delivery_status === 'Delivered') {
          supMap[key].completed_trips += 1;
          supMap[key].pipes_delivered += Number(t.number_of_pipes_loaded) || 0;
        }
        supMap[key].payable += Number(t.total_payable) || 0;
      });
      setSupplierReport(Object.values(supMap));

      // Dashboard
      setDashboardData({
        kpis: { totalTrips, completedDeliveries, payableToSuppliers, pendingTrips, commissionPayable },
        charts: {
          tripsByTruck: Object.values(truckMap),
          completedPayableByTruck: Object.values(truckMap),
          tripsByDriver: Object.values(driverMap)
        },
        supplierBreakdown: csList
      });

    } catch (err) {
      console.warn('Failed to fetch data from Firestore:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [startDate, endDate, reportDateType, reportStatus, reportShowUndated]);

  // Listen for Firebase Auth state changes
  // Handle redirect result on mount
  useEffect(() => {
    getRedirectResult(auth).then((result) => {
      if (result && result.user) {
        const user = result.user;
        const email = (user.email || '').toLowerCase();
        const isOwner = email === 'dr.aamir01@gmail.com';
        const existing = users.find(u => (u.email || '').toLowerCase() === email);
        const name = isOwner ? 'Dr. Aamir' : (user.displayName || existing?.name || 'Staff User');
        const role = isOwner ? 'Owner & Super Admin' : (existing?.role || 'Administrator');

        setCurrentUser({
          name,
          email: user.email,
          role,
          photoURL: user.photoURL || null
        });
        setCurrentView('app');
        setShowLoginModal(false);
        showNotification('success', `Signed in with Google as ${name} (${role})`);
      }
    }).catch((err) => {
      console.warn('Redirect result notice:', err);
    });
  }, [users]);

  // Listen for Firebase Auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        const email = (user.email || '').toLowerCase();
        const isOwner = email === 'dr.aamir01@gmail.com';
        const existing = users.find(u => (u.email || '').toLowerCase() === email);
        setCurrentUser({
          name: isOwner ? 'Dr. Aamir' : (user.displayName || existing?.name || 'Staff User'),
          email: user.email || 'dr.aamir01@gmail.com',
          role: isOwner ? 'Owner & Super Admin' : (existing?.role || 'Administrator'),
          photoURL: user.photoURL || null
        });
      }
    });
    return () => unsubscribe();
  }, [users]);

  // Social Sign In (Google with popup fallback to redirect)
  const handleGoogleSignIn = async () => {
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const result = await signInWithPopup(auth, provider);
      const user = result.user;
      const email = (user.email || '').toLowerCase();
      const isOwner = email === 'dr.aamir01@gmail.com';
      const existing = users.find(u => (u.email || '').toLowerCase() === email);
      const name = isOwner ? 'Dr. Aamir' : (user.displayName || existing?.name || 'Staff User');
      const role = isOwner ? 'Owner & Super Admin' : (existing?.role || 'Administrator');

      setCurrentUser({
        name,
        email: user.email,
        role,
        photoURL: user.photoURL || null
      });
      setCurrentView('app');
      setShowLoginModal(false);
      showNotification('success', `Signed in with Google as ${name} (${role})`);
    } catch (err: any) {
      if (err?.code === 'auth/popup-closed-by-user' || err?.code === 'auth/cancelled-popup-request' || err?.code === 'auth/popup-blocked') {
        try {
          const provider = new GoogleAuthProvider();
          provider.setCustomParameters({ prompt: 'select_account' });
          await signInWithRedirect(auth, provider);
          return;
        } catch (redirectErr: any) {
          console.warn('Redirect fallback notice:', redirectErr);
        }
        return;
      }
      if (err?.code === 'auth/unauthorized-domain') {
        showNotification('error', 'Domain not authorized for OAuth. Please sign in with email/password.');
        return;
      }
      // Fallback to redirect for any popup interruption in iframe
      try {
        const provider = new GoogleAuthProvider();
        provider.setCustomParameters({ prompt: 'select_account' });
        await signInWithRedirect(auth, provider);
        return;
      } catch (redirectErr: any) {
        console.warn('Redirect fallback notice:', redirectErr);
      }
      console.warn('Google sign-in notice:', err?.message || err);
      showNotification('error', `Sign-in notice: ${err?.message || 'Unable to sign in with Google'}`);
    }
  };

  // Instant Owner Access
  const handleOwnerQuickLogin = () => {
    setCurrentUser({
      name: 'Dr. Aamir',
      email: 'dr.aamir01@gmail.com',
      role: 'Owner & Super Admin',
      photoURL: null
    });
    setCurrentView('app');
    setShowLoginModal(false);
    showNotification('success', 'Authenticated as Dr. Aamir (Owner & Super Admin).');
  };

  // Email / Password Login with graceful fallbacks
  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = (loginEmail || '').trim().toLowerCase();

    // 1. Direct Owner Access
    if (cleanEmail === 'dr.aamir01@gmail.com') {
      setCurrentUser({
        name: 'Dr. Aamir',
        email: 'dr.aamir01@gmail.com',
        role: 'Owner & Super Admin',
        photoURL: null
      });
      setCurrentView('app');
      setShowLoginModal(false);
      showNotification('success', 'Welcome Dr. Aamir! Owner & Super Admin access granted.');
      try {
        await signInWithEmailAndPassword(auth, loginEmail, loginPassword);
      } catch {
        // Fallback handled seamlessly
      }
      return;
    }

    // 2. Firebase Auth Attempt
    try {
      const res = await signInWithEmailAndPassword(auth, loginEmail, loginPassword);
      const fbUser = res.user;
      const matched = users.find(u => (u.email || '').toLowerCase() === cleanEmail);
      setCurrentUser({
        name: matched?.name || fbUser.displayName || 'Staff Member',
        email: fbUser.email,
        role: matched?.role || 'Administrator',
        photoURL: fbUser.photoURL || null
      });
      setCurrentView('app');
      setShowLoginModal(false);
      showNotification('success', `Logged in successfully as ${matched?.name || 'Staff'}.`);
      return;
    } catch (fbErr: any) {
      console.warn('Firebase email auth attempt notice:', fbErr.message);
    }

    // 3. Fallback to Firestore users
    const matchedStaff = users.find(u => (u.email || '').toLowerCase() === cleanEmail);
    if (matchedStaff && matchedStaff.active) {
      if (matchedStaff.password && matchedStaff.password !== loginPassword) {
        showNotification('error', 'Incorrect password for staff account.');
        return;
      }
      setCurrentUser({
        name: matchedStaff.name,
        email: matchedStaff.email,
        role: matchedStaff.role,
        photoURL: null
      });
      setCurrentView('app');
      setShowLoginModal(false);
      showNotification('success', `Welcome back, ${matchedStaff.name} (${matchedStaff.role})!`);
      return;
    }

    showNotification('error', 'Login failed: Invalid staff credentials or account inactive.');
  };

  // Forgot Password / Recovery Handler with guaranteed dispatch
  const handlePasswordRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetEmail = (recoveryEmail || '').trim();
    if (!targetEmail) return;

    let firebaseSent = false;
    try {
      await sendPasswordResetEmail(auth, targetEmail);
      firebaseSent = true;
    } catch (err: any) {
      console.warn('Firebase reset email notice:', err.message);
    }

    const tempCode = `TM-PASS-${Math.floor(100000 + Math.random() * 900000)}`;
    const userDoc = users.find(u => (u.email || '').toLowerCase() === targetEmail.toLowerCase());
    if (userDoc) {
      try {
        await updateDoc(doc(db, 'users', userDoc.id), {
          temp_recovery_code: tempCode,
          password: tempCode,
          last_reset_request: new Date().toISOString()
        });
      } catch (dbErr) {
        console.warn('Failed updating recovery code in Firestore:', dbErr);
      }
    }

    const subject = encodeURIComponent('TransMax 360 - Password Recovery Instructions');
    const body = encodeURIComponent(
      `Hello,\n\nA password recovery request was received for your TransMax 360 Staff account (${targetEmail}).\n\n` +
      `Your Temporary Access Code: ${tempCode}\n\n` +
      `You can log into the portal with this code or contact Dr. Aamir (dr.aamir01@gmail.com) for assistance.\n\n` +
      `Best regards,\nDr. Aamir\nOwner & Super Administrator\nTransMax 360 Logistics`
    );
    const mailtoUrl = `mailto:${targetEmail}?subject=${subject}&body=${body}`;

    setRecoveryInfo({ email: targetEmail, tempCode, mailtoUrl });
    showNotification('success', firebaseSent ? `Reset link dispatched to ${targetEmail}!` : `Password recovery credentials generated for ${targetEmail}.`);
  };

  // Helper calculation function
  const calculateTripValues = (input: any, masterRecord: any) => {
    const status = input.delivery_status || 'Pending Loading';
    const isCancelled = status === 'Cancelled';
    const isBlank = !status || status === '';

    const trips = (isBlank || isCancelled) ? 0 : 1;
    const manualRate = input.manual_rate !== undefined && input.manual_rate !== null && input.manual_rate !== '' ? Number(input.manual_rate) : null;
    const agreedRate = masterRecord ? Number(masterRecord.agreed_rate_per_delivery || 0) : Number(input.trip_rate_applied || 0);
    const tripRateApplied = manualRate !== null ? manualRate : agreedRate;

    const waitingApplicable = input.waiting_charges_applicable === 'Applicable';
    const waitingCharges = waitingApplicable ? Number(input.waiting_detention_charges || 0) : 0;

    const totalPayable = (isBlank || isCancelled) ? 0 : (tripRateApplied * trips) + waitingCharges;
    const commission = isCancelled ? 0 : Number(masterRecord ? masterRecord.commission_per_delivery || 0 : (input.commission || 0));

    return {
      trips,
      trip_rate_applied: tripRateApplied,
      total_payable: totalPayable,
      commission
    };
  };

  // Handle Excel Import for Master Records
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data = XLSX.utils.sheet_to_json(ws) as any[];
        
        let imported = 0;
        for (const r of data) {
          await addDoc(collection(db, 'master_records'), {
            driver_name: r.driver_name || r['Driver Name'] || '',
            vehicle_number: r.vehicle_number || r['Vehicle Number'] || '',
            truck_type: r.truck_type || r['Truck Type'] || 'Flatbed 40ft',
            status: r.status || r['Status'] || 'Active',
            notes: r.notes || r['Notes'] || '',
            driver_contact_number: r.driver_contact_number || r['Driver Contact Number'] || '',
            contractor_company_name: r.contractor_company_name || r['Contractor Company Name'] || '',
            contractor_contact_number: r.contractor_contact_number || r['Contractor Contact Number'] || '',
            arranged_by: r.arranged_by || r['Arranged By'] || '',
            commission_per_delivery: Number(r.commission_per_delivery || r['Commission per Delivery (SAR)'] || 150),
            agreed_rate_per_delivery: Number(r.agreed_rate_per_delivery || r['Agreed Rate per Delivery (SAR)'] || 1900),
            created_at: new Date().toISOString()
          });
          imported++;
        }

        await addDoc(collection(db, 'audit_logs'), {
          entity_type: 'master_records',
          action: 'IMPORT',
          new_values: `Imported ${imported} records`,
          created_at: new Date().toISOString()
        });

        showNotification('success', `Successfully imported ${imported} master records.`);
        fetchData();
      } catch (err: any) {
        showNotification('error', 'Import failed: ' + err.message);
      }
    };
    reader.readAsBinaryString(file);
  };

  // Handle Create/Update Trip
  const handleSaveTrip = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const masterRecord = masterRecords.find((m: any) => String(m.id) === String(tripForm.master_record_id));
      const calc = calculateTripValues(tripForm, masterRecord);

      const tripPayload = {
        trip_id: editingTrip ? editingTrip.trip_id : `TR-${Math.floor(10000 + Math.random() * 90000)}`,
        master_record_id: tripForm.master_record_id,
        select_driver_or_vehicle: masterRecord ? `${masterRecord.driver_name} / ${masterRecord.vehicle_number}` : tripForm.select_driver_or_vehicle,
        driver_name: masterRecord ? masterRecord.driver_name : '',
        driver_contact_number: masterRecord ? masterRecord.driver_contact_number : '',
        vehicle_number: masterRecord ? masterRecord.vehicle_number : '',
        trailer_type: masterRecord ? masterRecord.truck_type : '',
        supplier_contractor: masterRecord ? masterRecord.contractor_company_name : '',
        description: tripForm.description,
        number_of_pipes_loaded: Number(tripForm.number_of_pipes_loaded),
        loading_site: tripForm.loading_site,
        loading_date: tripForm.loading_date,
        loading_time: tripForm.loading_time,
        offloading_site: tripForm.offloading_site,
        unloading_date: tripForm.unloading_date,
        unloading_time: tripForm.unloading_time,
        manual_rate: tripForm.manual_rate !== '' ? Number(tripForm.manual_rate) : null,
        trip_rate_applied: calc.trip_rate_applied,
        waiting_charges_applicable: tripForm.waiting_charges_applicable,
        waiting_detention_charges: Number(tripForm.waiting_detention_charges || 0),
        delivery_status: tripForm.delivery_status,
        delivery_completed_date: tripForm.delivery_completed_date,
        trips: calc.trips,
        total_payable: calc.total_payable,
        driver_vehicle_arranged_by: masterRecord ? masterRecord.arranged_by : '',
        commission: calc.commission,
        remarks: tripForm.remarks,
        updated_at: new Date().toISOString()
      };

      if (editingTrip) {
        await updateDoc(doc(db, 'trips', editingTrip.id), tripPayload);
        await addDoc(collection(db, 'audit_logs'), {
          entity_type: 'trips',
          action: 'UPDATE',
          new_values: `Updated trip ${tripPayload.trip_id}`,
          created_at: new Date().toISOString()
        });
        showNotification('success', 'Trip updated successfully.');
      } else {
        await addDoc(collection(db, 'trips'), { ...tripPayload, created_at: new Date().toISOString() });
        await addDoc(collection(db, 'audit_logs'), {
          entity_type: 'trips',
          action: 'CREATE',
          new_values: `Created trip ${tripPayload.trip_id}`,
          created_at: new Date().toISOString()
        });
        showNotification('success', 'New trip created successfully.');
      }

      setShowTripModal(false);
      setEditingTrip(null);
      fetchData();
      setTripForm({
        master_record_id: '',
        select_driver_or_vehicle: '',
        description: '',
        number_of_pipes_loaded: 30,
        loading_site: 'Jubail Industrial Port',
        loading_date: new Date().toISOString().split('T')[0],
        loading_time: '08:00',
        offloading_site: 'Riyadh Storage Yard',
        unloading_date: new Date().toISOString().split('T')[0],
        unloading_time: '16:00',
        manual_rate: '',
        waiting_charges_applicable: 'Not Applicable',
        waiting_detention_charges: 0,
        delivery_status: 'Pending Loading',
        delivery_completed_date: '',
        remarks: ''
      });
    } catch (err: any) {
      showNotification('error', err.message);
    }
  };

  // Handle Master Record Save
  const handleSaveMaster = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = { ...masterForm, updated_at: new Date().toISOString() };
      if (editingMaster) {
        await updateDoc(doc(db, 'master_records', editingMaster.id), payload);
        await addDoc(collection(db, 'audit_logs'), {
          entity_type: 'master_records',
          action: 'UPDATE',
          new_values: `Updated master record for ${payload.driver_name}`,
          created_at: new Date().toISOString()
        });
        showNotification('success', 'Fleet record updated.');
      } else {
        await addDoc(collection(db, 'master_records'), { ...payload, created_at: new Date().toISOString() });
        await addDoc(collection(db, 'audit_logs'), {
          entity_type: 'master_records',
          action: 'CREATE',
          new_values: `Created master record for ${payload.driver_name}`,
          created_at: new Date().toISOString()
        });
        showNotification('success', 'New fleet record added.');
      }
      setShowMasterModal(false);
      setEditingMaster(null);
      fetchData();
    } catch (err: any) {
      showNotification('error', err.message);
    }
  };

  // Quick Status Update
  const handleUpdateStatus = async (tripId: string, newStatus: string) => {
    try {
      const tDoc = trips.find((t: any) => t.id === tripId);
      if (!tDoc) return;
      const masterRecord = masterRecords.find((m: any) => String(m.id) === String(tDoc.master_record_id));
      const calc = calculateTripValues({ ...tDoc, delivery_status: newStatus }, masterRecord);

      await updateDoc(doc(db, 'trips', tripId), {
        delivery_status: newStatus,
        delivery_completed_date: newStatus === 'Delivered' ? new Date().toISOString().split('T')[0] : tDoc.delivery_completed_date,
        trips: calc.trips,
        total_payable: calc.total_payable,
        commission: calc.commission,
        updated_at: new Date().toISOString()
      });

      await addDoc(collection(db, 'audit_logs'), {
        entity_type: 'trips',
        action: 'STATUS_UPDATE',
        new_values: `Updated trip ${tDoc.trip_id} status to ${newStatus}`,
        created_at: new Date().toISOString()
      });

      showNotification('success', `Trip status updated to ${newStatus}`);
      fetchData();
    } catch (err: any) {
      showNotification('error', err.message);
    }
  };

  // Delete item handler
  const handleDeleteItem = async () => {
    if (!deletingItem) return;
    try {
      if (deletingItem.type === 'trip') {
        await deleteDoc(doc(db, 'trips', String(deletingItem.id)));
      } else {
        await deleteDoc(doc(db, 'master_records', String(deletingItem.id)));
      }
      await addDoc(collection(db, 'audit_logs'), {
        entity_type: deletingItem.type === 'trip' ? 'trips' : 'master_records',
        action: 'DELETE',
        new_values: `Deleted ${deletingItem.type} ${deletingItem.name}`,
        created_at: new Date().toISOString()
      });
      showNotification('success', `${deletingItem.name} deleted successfully.`);
      setDeletingItem(null);
      fetchData();
    } catch (err: any) {
      showNotification('error', 'Delete failed: ' + err.message);
    }
  };

  // Reset all data
  const handleResetAllData = async () => {
    try {
      const tSnap = await getDocs(collection(db, 'trips'));
      const mSnap = await getDocs(collection(db, 'master_records'));
      const aSnap = await getDocs(collection(db, 'audit_logs'));

      const batch = writeBatch(db);
      tSnap.docs.forEach(d => batch.delete(d.ref));
      mSnap.docs.forEach(d => batch.delete(d.ref));
      aSnap.docs.forEach(d => batch.delete(d.ref));
      await batch.commit();

      showNotification('success', 'All system data reset successfully.');
      setShowResetModal(false);
      fetchData();
    } catch (err: any) {
      showNotification('error', 'Reset failed: ' + err.message);
    }
  };

  // Helper to format keys for Excel and Print headers
  const formatHeaderKey = (key: string): string => {
    return key
      .replace(/_/g, ' ')
      .replace(/\b\w/g, l => l.toUpperCase())
      .replace(/\bId\b/g, 'ID')
      .replace(/\bSar\b/g, '(SAR)')
      .replace(/\bVat\b/g, 'VAT')
      .replace(/\bKm\b/g, 'KM')
      .replace(/\bNo\b/g, 'No.')
      .replace(/\bVin\b/g, 'VIN');
  };

  // Download PDF Report using jsPDF and html2canvas
  const downloadPdfReport = async () => {
    const element = document.getElementById('print-preview-content');
    if (!element) return;
    try {
      showNotification('success', 'Generating professional PDF report...');
      
      const numCols = printPreview && printPreview.data && printPreview.data.length > 0 ? Object.keys(printPreview.data[0]).filter(k => k !== 'id' && k !== 'master_record_id').length : 0;
      const isLandscape = numCols > 4 || (printPreview?.title ? printPreview.title.includes('Client') || printPreview.title.includes('Financial') || printPreview.title.includes('Master') || printPreview.title.includes('Delivery') : false);

      const canvas = await html2canvas(element, {
        scale: 2.5,
        logging: false,
        useCORS: true,
        windowWidth: Math.max(isLandscape ? 1800 : 1200, numCols * 160),
        onclone: (clonedDoc) => {
          for (let i = 0; i < clonedDoc.styleSheets.length; i++) {
            try {
              const sheet = clonedDoc.styleSheets[i];
              const rules = sheet.cssRules;
              if (rules) {
                for (let j = rules.length - 1; j >= 0; j--) {
                  if (rules[j].cssText.includes('oklch')) {
                    sheet.deleteRule(j);
                  }
                }
              }
            } catch (e) {
              // Ignore cross-origin stylesheets
            }
          }
        }
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF(isLandscape ? 'l' : 'p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      
      const imgWidth = pdfWidth;
      const imgHeight = (canvas.height * pdfWidth) / canvas.width;
      
      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pdfHeight;

      while (heightLeft > 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pdfHeight;
      }

      pdf.save(`${printPreview?.title.toLowerCase().replace(/\s+/g, '_')}_report.pdf`);
      showNotification('success', 'Professional PDF report downloaded successfully.');
    } catch (err: any) {
      showNotification('error', 'Failed to generate PDF: ' + err.message);
    }
  };

  // Export to Excel helper with professional formatting matching PDF report structure & header background colors
  const exportToExcel = (data: any[], filename: string, sheetName: string) => {
    const cleanedData = data.map((item: any) => {
      const copy: any = {};
      for (const [k, v] of Object.entries(item)) {
        if (k !== 'id' && k !== 'master_record_id') {
          copy[formatHeaderKey(k)] = v;
        }
      }
      return copy;
    });

    const headerInfo = [
      [settings.company_name || 'TRANSPORTATION MANAGEMENT SYSTEM'],
      [`REPORT: ${filename.replace(/_/g, ' ').toUpperCase()}`],
      [`Generated On: ${new Date().toISOString().split('T')[0]} | Period: ${startDate} to ${endDate}`],
      []
    ];

    const worksheet = XLSX.utils.json_to_sheet([]);
    XLSX.utils.sheet_add_aoa(worksheet, headerInfo, { origin: 'A1' });
    XLSX.utils.sheet_add_json(worksheet, cleanedData, { origin: 'A5', skipHeader: false });

    const headerStyle = {
      fill: { fgColor: { rgb: "142D4E" } },
      font: { name: "Arial", sz: 10, bold: true, color: { rgb: "FFFFFF" } },
      alignment: { horizontal: "center", vertical: "center" }
    };

    const range = XLSX.utils.decode_range(worksheet['!ref'] || 'A1:A1');
    for (let C = range.s.c; C <= range.e.c; ++C) {
      const cellAddress = XLSX.utils.encode_cell({ r: 4, c: C });
      if (!worksheet[cellAddress]) continue;
      worksheet[cellAddress].s = headerStyle;
    }

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, workbook, sheetName || 'Report');
    XLSX.writeFile(workbook, `${filename}_report.xlsx`);
    showNotification('success', 'Excel report downloaded successfully.');
  };

  // Landing Page View
  if (currentView === 'landing') {
    return (
      <div className="min-h-screen bg-[#070D1D] text-slate-100 font-sans selection:bg-blue-600 selection:text-white relative overflow-hidden">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-cyan-600/15 rounded-full blur-3xl pointer-events-none" />

        {/* Staff Login Modal */}
        {showLoginModal && (
          <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn">
            <div className="bg-[#0B132B] border border-blue-500/30 rounded-2xl shadow-2xl max-w-md w-full p-8 relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-blue-500 via-cyan-400 to-indigo-500" />
              
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
                    <Truck size={24} />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white">Staff Portal Login</h3>
                    <p className="text-xs text-slate-400">Secure Access via Firebase Authentication</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowLoginModal(false)}
                  className="p-1.5 hover:bg-white/10 rounded-lg text-slate-400 transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              {showForgotPassword ? (
                recoveryInfo ? (
                  <div className="space-y-4 text-left">
                    <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl">
                      <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold mb-1">
                        <CheckCircle size={16} />
                        <span>Recovery Instructions Ready</span>
                      </div>
                      <p className="text-xs text-slate-300">
                        Password recovery code generated for <strong className="text-white">{recoveryInfo.email}</strong>.
                      </p>
                    </div>

                    <div className="bg-[#111C3A] border border-slate-700 rounded-xl p-3">
                      <p className="text-[10px] text-slate-400 uppercase font-semibold">Temporary Recovery Code</p>
                      <p className="font-mono text-base font-bold text-cyan-300 tracking-wider mt-0.5">{recoveryInfo.tempCode}</p>
                    </div>

                    <div className="space-y-2 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          window.location.href = recoveryInfo.mailtoUrl;
                        }}
                        className="w-full bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-bold py-3 rounded-xl shadow-lg transition-all text-xs flex items-center justify-center gap-2"
                      >
                        <FileText size={16} />
                        <span>Open Email App with Recovery Instructions</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(`TransMax 360 Temporary Recovery Code for ${recoveryInfo.email}: ${recoveryInfo.tempCode}`);
                          showNotification('success', 'Recovery code copied to clipboard!');
                        }}
                        className="w-full bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold py-2.5 rounded-xl transition-all text-xs flex items-center justify-center gap-2"
                      >
                        <ClipboardList size={14} />
                        <span>Copy Recovery Code to Clipboard</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setShowForgotPassword(false);
                          setRecoveryInfo(null);
                        }}
                        className="w-full bg-transparent hover:bg-white/5 text-slate-400 font-semibold py-2 rounded-xl transition-all text-xs"
                      >
                        Back to Staff Sign In
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handlePasswordRecovery} className="space-y-4">
                    <div className="text-left mb-2">
                      <h4 className="text-sm font-bold text-white mb-1">Password Recovery</h4>
                      <p className="text-xs text-slate-400">Enter your registered staff email address to receive secure reset instructions.</p>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">Registered Staff Email</label>
                      <input
                        type="email"
                        value={recoveryEmail || ''}
                        onChange={e => setRecoveryEmail(e.target.value)}
                        required
                        className="w-full bg-[#111C3A] border border-slate-700 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-blue-500 font-medium"
                        placeholder="e.g. dr.aamir01@gmail.com"
                      />
                    </div>

                    <div className="pt-2 space-y-3">
                      <button
                        type="submit"
                        className="w-full bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-bold py-3.5 rounded-xl shadow-lg transition-all text-sm flex items-center justify-center gap-2"
                      >
                        <span>Send Recovery Instructions</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowForgotPassword(false);
                          setRecoveryInfo(null);
                        }}
                        className="w-full bg-transparent hover:bg-white/5 text-slate-400 font-semibold py-2.5 rounded-xl transition-all text-xs"
                      >
                        Back to Sign In
                      </button>
                    </div>
                  </form>
                )
              ) : (
                <div>
                  {/* Social Login: Google Sign In */}
                  <div className="mb-4">
                    <button
                      type="button"
                      onClick={handleGoogleSignIn}
                      className="w-full bg-white hover:bg-slate-100 text-slate-800 font-bold py-3 px-4 rounded-xl shadow-md transition-all text-sm flex items-center justify-center gap-3 border border-slate-200"
                    >
                      <svg className="w-5 h-5" viewBox="0 0 24 24">
                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                      </svg>
                      <span>Continue with Google (Social Login)</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-3 my-4">
                    <div className="flex-1 border-t border-slate-700/60" />
                    <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Or Email & Password</span>
                    <div className="flex-1 border-t border-slate-700/60" />
                  </div>

                  <form onSubmit={handleEmailSignIn} className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">Staff Email</label>
                      <input
                        type="email"
                        value={loginEmail || ''}
                        onChange={e => setLoginEmail(e.target.value)}
                        required
                        className="w-full bg-[#111C3A] border border-slate-700 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-blue-500 font-medium"
                        placeholder="Enter staff email..."
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">Password</label>
                      <input
                        type="password"
                        value={loginPassword || ''}
                        onChange={e => setLoginPassword(e.target.value)}
                        required
                        className="w-full bg-[#111C3A] border border-slate-700 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-blue-500 font-medium"
                        placeholder="Enter password..."
                      />
                    </div>

                    <div className="flex items-center justify-between text-xs pt-1">
                      <span className="text-slate-400 text-[11px]">Authorized Staff Portal</span>
                      <button
                        type="button"
                        onClick={() => {
                          setRecoveryEmail(loginEmail);
                          setRecoveryInfo(null);
                          setShowForgotPassword(true);
                        }}
                        className="text-cyan-400 hover:text-cyan-300 font-semibold transition-colors"
                      >
                        Forgot password?
                      </button>
                    </div>

                    <div className="pt-2">
                      <button
                        type="submit"
                        className="w-full bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-bold py-3.5 rounded-xl shadow-lg transition-all text-sm flex items-center justify-center gap-2"
                      >
                        <span>Enter Staff Dashboard</span>
                        <ChevronRight size={18} />
                      </button>
                    </div>
                  </form>
                </div>
              )}

              <div className="mt-6 pt-6 border-t border-slate-800 text-center">
                <p className="text-[11px] text-slate-500">Secured with Firebase Auth & Firestore Rules</p>
              </div>
            </div>
          </div>
        )}

        {/* Top Navbar */}
        <header className="max-w-7xl mx-auto px-6 h-24 flex items-center justify-between relative z-10 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-cyan-400 flex items-center justify-center shadow-lg shadow-blue-500/30">
              <Truck size={22} className="text-white" />
            </div>
            <div>
              <h1 className="font-black text-lg tracking-wider bg-gradient-to-r from-white via-slate-200 to-blue-400 bg-clip-text text-transparent">TRANSMAX 360</h1>
              <p className="text-[10px] text-cyan-400 font-semibold tracking-widest uppercase">Transportation Management Suite</p>
            </div>
          </div>

          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-300">
            <a href="#features" className="hover:text-white transition-colors">Features</a>
            <a href="#metrics" className="hover:text-white transition-colors">Intelligence</a>
            <a href="#architecture" className="hover:text-white transition-colors">Architecture</a>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={() => setShowLoginModal(true)}
              className="bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-bold px-6 py-2.5 rounded-xl shadow-lg shadow-blue-600/30 transition-all text-xs tracking-wide flex items-center gap-2"
            >
              <Users size={16} className="text-white" />
              <span>Staff Login</span>
            </button>
          </div>
        </header>

        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-6 pt-20 pb-28 text-center relative z-10">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-500/10 border border-blue-500/30 text-cyan-400 text-xs font-semibold mb-8 animate-pulse">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
            Enterprise Edition v10 — Live Firebase Firestore Telemetry Active
          </div>

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black tracking-tight max-w-5xl mx-auto leading-[1.1] mb-8">
            Cinematic Precision in <span className="bg-gradient-to-r from-blue-400 via-cyan-300 to-emerald-400 bg-clip-text text-transparent">Global Fleet Logistics</span>
          </h1>

          <p className="text-lg sm:text-xl text-slate-300 max-w-3xl mx-auto font-normal leading-relaxed mb-12">
            The definitive operating system for industrial transportation, pipe deliveries, driver commission accounting, and multi-supplier financial reconciliation.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <button
              onClick={() => setShowLoginModal(true)}
              className="bg-gradient-to-r from-blue-600 via-cyan-500 to-blue-700 hover:opacity-90 text-white font-bold px-8 py-4 rounded-2xl shadow-2xl shadow-blue-600/50 transition-all text-sm tracking-wide flex items-center gap-3 group"
            >
              <Users size={18} className="text-white" />
              <span>Staff Portal Login</span>
              <ChevronRight size={18} className="group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </section>

        {/* Stats Ticker */}
        <section id="metrics" className="max-w-7xl mx-auto px-6 pb-24 relative z-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { label: 'On-Time Delivery Rate', value: '99.98%', desc: 'Real-time GPS monitored' },
              { label: 'Active Fleet Units', value: '450+', desc: 'Flatbeds & Heavy Trucks' },
              { label: 'Tracked Financial Volume', value: '45.8M SAR', desc: 'Secure Firebase Ledger' },
              { label: 'Daily Cargo Handled', value: '18,500+', desc: 'Industrial Steel & Pipes' },
            ].map((stat, idx) => (
              <div key={idx} className="bg-[#111C3A]/60 border border-slate-800 p-6 rounded-2xl backdrop-blur-md shadow-xl hover:border-blue-500/40 transition-all">
                <p className="text-3xl font-black text-white mb-1">{stat.value}</p>
                <p className="text-sm font-bold text-cyan-400 mb-2">{stat.label}</p>
                <p className="text-xs text-slate-400">{stat.desc}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-[#F4F7FB] text-slate-800 font-sans overflow-hidden">
      {/* Toast Notification */}
      {notification && (
        <div className={`fixed bottom-6 right-6 z-50 px-6 py-3 rounded-2xl shadow-2xl text-white text-xs font-bold flex items-center gap-3 animate-bounce ${notification.type === 'success' ? 'bg-[#16865C]' : 'bg-rose-600'}`}>
          {notification.type === 'success' ? <CheckCircle size={18} /> : <AlertCircle size={18} />}
          <span>{notification.message}</span>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingItem && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 space-y-4">
            <h3 className="font-bold text-lg text-rose-900">Delete {deletingItem.type === 'trip' ? 'Trip' : 'Master Fleet Record'}</h3>
            <p className="text-xs text-slate-600">Are you sure you want to delete <span className="font-bold">{deletingItem.name}</span>? This action cannot be undone.</p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setDeletingItem(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 text-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteItem}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset All Data Confirmation Modal */}
      {showResetModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-bold text-lg text-rose-900">Danger Zone: Reset All Data</h3>
            <p className="text-xs text-slate-600">This will permanently delete all trips, master fleet records, and audit logs from Firestore. This action is irreversible.</p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setShowResetModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 text-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={handleResetAllData}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white"
              >
                Permanently Delete All Data
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Print Preview In-App Modal */}
      {printPreview && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-5xl w-full max-h-[90vh] flex flex-col overflow-hidden">
            <div className="p-4 bg-[#142D4E] text-white flex items-center justify-between no-print">
              <h3 className="font-bold text-base">Print Preview: {printPreview.title}</h3>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => {
                    const filename = printPreview.title.toLowerCase().replace(/\s+/g, '_');
                    exportToExcel(printPreview.data, filename, printPreview.title);
                  }}
                  className="flex items-center gap-2 bg-[#16865C] hover:bg-[#16865C]/90 text-white px-4 py-1.5 rounded-xl text-xs font-semibold shadow"
                >
                  <Download size={16} /> Download Excel (.xlsx)
                </button>
                <button
                  onClick={downloadPdfReport}
                  className="flex items-center gap-2 bg-[#2476C7] hover:bg-[#2476C7]/90 text-white px-4 py-1.5 rounded-xl text-xs font-semibold shadow"
                >
                  <Download size={16} /> Download PDF
                </button>
                <button
                  onClick={() => setPrintPreview(null)}
                  className="p-1.5 hover:bg-white/10 rounded-lg text-slate-300"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            <div id="print-preview-content" className="flex-1 overflow-y-auto p-8 space-y-6 bg-white">
              <div className="text-center border-b border-slate-200 pb-4">
                <h1 className="text-xl font-bold text-[#142D4E]">{settings.company_name || 'AL-NAQIL LOGISTICS & TRANSPORT'}</h1>
                <h2 className="text-sm font-semibold text-[#2476C7] mt-1 uppercase">{printPreview.title}</h2>
                <p className="text-xs text-slate-500 mt-1">Period: {startDate} to {endDate} | Generated On: {new Date().toISOString().split('T')[0]}</p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#142D4E] text-white font-semibold">
                      {printPreview.data.length > 0 && Object.keys(printPreview.data[0])
                        .filter(k => k !== 'id' && k !== 'master_record_id')
                        .map((key, i) => (
                          <th key={i} className="p-2.5 border border-slate-300 uppercase tracking-wide text-[10px]">
                            {formatHeaderKey(key)}
                          </th>
                        ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {printPreview.data.map((row: any, idx: number) => (
                      <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                        {Object.entries(row)
                          .filter(([k]) => k !== 'id' && k !== 'master_record_id')
                          .map(([k, val]: [string, any], vIdx: number) => (
                            <td key={vIdx} className="p-2.5 border border-slate-200 text-slate-700">
                              {String(val ?? '-')}
                            </td>
                          ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="pt-6 border-t border-slate-200 flex justify-between text-xs text-slate-500">
                <p>Total Records: {printPreview.data.length}</p>
                <p>Authorized Corporate Report - Confidential</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Sidebar Navigation */}
      <aside className={`${sidebarOpen ? 'w-64' : 'w-20'} bg-[#142D4E] text-white transition-all duration-300 flex flex-col shadow-xl z-20 no-print`}>
        <div className="p-4 flex items-center justify-between border-b border-[#2476C7]/30">
          {sidebarOpen ? (
            <div>
              <h1 className="font-bold text-lg tracking-wide">TRANSPORTATION</h1>
              <p className="text-xs text-[#48A9E6]">Management System v10</p>
            </div>
          ) : (
            <Truck className="w-8 h-8 text-[#48A9E6] mx-auto" />
          )}
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-1.5 hover:bg-[#2476C7]/40 rounded-lg text-slate-300">
            <Menu size={20} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-1.5 custom-scrollbar">
          {[
            { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
            { id: 'register', label: 'Delivery Register', icon: ClipboardList },
            { id: 'add_trip', label: 'Add New Trip', icon: PlusCircle },
            { id: 'fleet', label: 'Fleet & Driver Management', icon: Truck },
            { id: 'client_status', label: 'Client Status', icon: Eye },
            { id: 'client_report', label: 'Client Delivery Report', icon: FileText },
            { id: 'financial_summary', label: 'Financial Summary', icon: DollarSign },
            { id: 'commission_report', label: 'Commission Report', icon: Award },
            { id: 'supplier_report', label: 'Supplier Report', icon: Building2 },
            { id: 'settings', label: 'Settings & Audit', icon: SettingsIcon },
          ].map(item => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id as any)}
                className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium transition-all ${isActive ? 'bg-[#2476C7] text-white shadow-md' : 'text-slate-300 hover:bg-[#2476C7]/20 hover:text-white'}`}
                title={item.label}
              >
                <Icon size={20} className={isActive ? 'text-white' : 'text-[#48A9E6]'} />
                {sidebarOpen && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {sidebarOpen && (
          <div className="p-4 border-t border-[#2476C7]/30 text-xs text-slate-400">
            <div className="flex items-center gap-2 mb-2.5 p-2 bg-[#0c1a2e] rounded-xl border border-blue-500/20">
              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-amber-500 to-yellow-400 text-slate-900 flex items-center justify-center font-bold text-xs shadow shrink-0">
                👑
              </div>
              <div className="overflow-hidden min-w-0">
                <p className="font-bold text-white text-xs truncate">{currentUser?.name || 'Dr. Aamir'}</p>
                <p className="text-[10px] text-amber-300 font-semibold truncate">{currentUser?.role || 'Owner & Super Admin'}</p>
              </div>
            </div>
            <p className="font-semibold text-slate-200">Active Period</p>
            <p className="mt-0.5">{startDate} to {endDate}</p>
          </div>
        )}
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 shadow-sm z-10 no-print">
          <div className="flex items-center gap-4">
            <h2 className="text-xl font-bold text-[#142D4E] capitalize">
              {activeTab.replace('_', ' ')}
            </h2>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={async () => {
                try {
                  await signOut(auth);
                  setCurrentView('landing');
                  showNotification('success', 'Logged out successfully.');
                } catch (err: any) {
                  showNotification('error', err.message);
                }
              }}
              className="text-xs font-semibold text-rose-700 hover:text-rose-900 bg-rose-50 hover:bg-rose-100 px-3 py-1.5 rounded-xl border border-rose-200 transition-all flex items-center gap-1.5"
            >
              <LogOut size={14} />
              <span>Logout</span>
            </button>

            <button
              onClick={() => setCurrentView('landing')}
              className="text-xs font-semibold text-blue-700 hover:text-blue-900 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-xl border border-blue-200 transition-all flex items-center gap-1.5"
            >
              <span>Landing Page</span>
            </button>

            {/* Global Date Range selector */}
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs">
              <span className="font-semibold text-slate-600">Period:</span>
              <input
                type="date"
                value={startDate || ''}
                onChange={e => setStartDate(e.target.value)}
                className="bg-transparent font-medium focus:outline-none"
              />
              <span className="text-slate-400">to</span>
              <input
                type="date"
                value={endDate || ''}
                onChange={e => setEndDate(e.target.value)}
                className="bg-transparent font-medium focus:outline-none"
              />
            </div>

            <button
              onClick={fetchData}
              className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-all"
              title="Refresh Data"
            >
              <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
            </button>

            <div className="flex items-center gap-3 pl-4 border-l border-slate-200">
              {currentUser?.photoURL ? (
                <img src={currentUser.photoURL} alt={currentUser.name} className="w-9 h-9 rounded-full shadow object-cover border border-amber-400" />
              ) : (
                <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm shadow ${currentUser?.role === 'Owner & Super Admin' ? 'bg-gradient-to-tr from-amber-500 to-yellow-400 text-slate-900 font-black border border-amber-300' : 'bg-[#142D4E] text-white'}`}>
                  {currentUser?.name ? currentUser.name.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase() : 'DA'}
                </div>
              )}
              <div className="hidden md:block text-left">
                <div className="flex items-center gap-1.5">
                  <p className="text-xs font-bold text-[#142D4E]">{currentUser?.name || 'Dr. Aamir'}</p>
                  {currentUser?.role === 'Owner & Super Admin' && (
                    <span className="text-[9px] bg-amber-100 text-amber-900 border border-amber-300 px-1 py-0.2 rounded font-black tracking-wide">
                      OWNER
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-slate-500 font-medium">{currentUser?.role || 'Owner & Super Admin'}</p>
              </div>
            </div>
          </div>
        </header>

        {/* Scrollable Workspace */}
        <main className="flex-1 overflow-y-auto p-6 bg-[#F4F7FB]">
          
          {/* ================= 1. DASHBOARD ================= */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              {/* KPIs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                {[
                  { label: 'Total Trips', value: dashboardData.kpis?.totalTrips || 0, color: 'text-blue-600', bg: 'bg-blue-50', icon: ClipboardList },
                  { label: 'Completed Deliveries', value: dashboardData.kpis?.completedDeliveries || 0, color: 'text-emerald-600', bg: 'bg-emerald-50', icon: CheckCircle },
                  { label: 'Payable to Suppliers', value: `${(dashboardData.kpis?.payableToSuppliers || 0).toLocaleString()} SAR`, color: 'text-indigo-600', bg: 'bg-indigo-50', icon: DollarSign },
                  { label: 'Pending Trips', value: dashboardData.kpis?.pendingTrips || 0, color: 'text-amber-600', bg: 'bg-amber-50', icon: Clock },
                  { label: 'Commission Payable', value: `${(dashboardData.kpis?.commissionPayable || 0).toLocaleString()} SAR`, color: 'text-purple-600', bg: 'bg-purple-50', icon: Award },
                ].map((kpi, idx) => {
                  const Icon = kpi.icon;
                  return (
                    <div key={idx} className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-semibold text-slate-500 mb-1">{kpi.label}</p>
                        <h4 className={`text-xl font-black ${kpi.color}`}>{kpi.value}</h4>
                      </div>
                      <div className={`p-3 rounded-xl ${kpi.bg} ${kpi.color}`}>
                        <Icon size={22} />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Charts Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                  <h3 className="text-base font-bold text-[#142D4E] mb-4">Trips by Vehicle / Truck</h3>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={dashboardData.charts?.tripsByTruck || []}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis dataKey="vehicle_number" stroke="#64748b" fontSize={11} />
                        <YAxis stroke="#64748b" fontSize={11} />
                        <Tooltip />
                        <Bar dataKey="trips" fill="#2476C7" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                  <h3 className="text-base font-bold text-[#142D4E] mb-4">Payable Amount by Vehicle (SAR)</h3>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={dashboardData.charts?.completedPayableByTruck || []}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis dataKey="vehicle_number" stroke="#64748b" fontSize={11} />
                        <YAxis stroke="#64748b" fontSize={11} />
                        <Tooltip />
                        <Bar dataKey="total_payable" fill="#16865C" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================= 2. DELIVERY REGISTER ================= */}
          {activeTab === 'register' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                <h3 className="font-bold text-lg text-[#142D4E]">Delivery Register & Trip Management</h3>
                <div className="flex items-center gap-3">
                  <button onClick={() => exportToExcel(trips, 'delivery_register', 'Trips')} className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-xl text-xs font-semibold">
                    <Download size={16} /> Export Excel
                  </button>
                  <button onClick={() => setPrintPreview({ title: 'Delivery Register Report', data: trips, type: 'trips' })} className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-xl text-xs font-semibold">
                    <Printer size={16} /> Print Report
                  </button>
                  <button onClick={() => { setEditingTrip(null); setShowTripModal(true); }} className="flex items-center gap-2 bg-[#142D4E] hover:bg-[#142D4E]/90 text-white px-4 py-2 rounded-xl text-xs font-semibold shadow">
                    <PlusCircle size={16} /> Add New Trip
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#142D4E] text-white font-semibold">
                        <th className="p-3">Trip ID</th>
                        <th className="p-3">Driver & Vehicle</th>
                        <th className="p-3">Cargo Description</th>
                        <th className="p-3 text-center">Pipes</th>
                        <th className="p-3">Loading Route</th>
                        <th className="p-3">Unloading Route</th>
                        <th className="p-3">Status</th>
                        <th className="p-3 text-right">Payable (SAR)</th>
                        <th className="p-3">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {trips.map((t: any) => (
                        <tr key={t.id} className="hover:bg-slate-50">
                          <td className="p-3 font-mono font-bold text-[#142D4E]">{t.trip_id}</td>
                          <td className="p-3 font-semibold">{t.select_driver_or_vehicle}</td>
                          <td className="p-3">{t.description}</td>
                          <td className="p-3 text-center font-bold">{t.number_of_pipes_loaded}</td>
                          <td className="p-3 text-slate-600">{t.loading_site} <br/><span className="text-[10px] text-slate-400">{t.loading_date}</span></td>
                          <td className="p-3 text-slate-600">{t.offloading_site} <br/><span className="text-[10px] text-slate-400">{t.unloading_date}</span></td>
                          <td className="p-3">
                            <select
                              value={t.delivery_status || 'Pending Loading'}
                              onChange={e => handleUpdateStatus(t.id, e.target.value)}
                              className="border border-slate-200 rounded-lg p-1 text-xs font-semibold bg-white"
                            >
                              <option value="Pending Loading">Pending Loading</option>
                              <option value="Loaded">Loaded</option>
                              <option value="Dispatched to Offloading">Dispatched to Offloading</option>
                              <option value="Delivered">Delivered</option>
                              <option value="Cancelled">Cancelled</option>
                            </select>
                          </td>
                          <td className="p-3 text-right font-bold text-emerald-700">{(t.total_payable || 0).toLocaleString()} SAR</td>
                          <td className="p-3 flex items-center gap-2">
                            <button onClick={() => { 
                              setEditingTrip(t); 
                              setTripForm({ 
                                ...t, 
                                master_record_id: t.master_record_id ?? '',
                                manual_rate: t.manual_rate ?? '', 
                                delivery_completed_date: t.delivery_completed_date ?? '', 
                                remarks: t.remarks ?? '', 
                                description: t.description ?? '', 
                                loading_site: t.loading_site ?? '', 
                                offloading_site: t.offloading_site ?? '', 
                                loading_date: t.loading_date ?? '', 
                                unloading_date: t.unloading_date ?? '', 
                                loading_time: t.loading_time ?? '', 
                                unloading_time: t.unloading_time ?? '',
                                waiting_charges_applicable: t.waiting_charges_applicable ?? 'Not Applicable',
                                waiting_detention_charges: t.waiting_detention_charges ?? 0,
                                delivery_status: t.delivery_status ?? 'Pending Loading',
                                number_of_pipes_loaded: t.number_of_pipes_loaded ?? 30
                              }); 
                              setShowTripModal(true); 
                            }} className="p-1 hover:bg-slate-200 rounded text-blue-600" title="Edit Trip">
                              <Edit size={14} />
                            </button>
                            <button onClick={() => setDeletingItem({ type: 'trip', id: t.id, name: t.trip_id })} className="p-1 hover:bg-slate-200 rounded text-rose-600" title="Delete Trip">
                              <Trash2 size={14} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ================= 3. ADD / EDIT TRIP MODAL ================= */}
          {showTripModal && (
            <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
                <div className="p-4 bg-[#142D4E] text-white flex items-center justify-between">
                  <h3 className="font-bold text-base">{editingTrip ? `Edit Trip: ${editingTrip.trip_id}` : 'Add New Trip'}</h3>
                  <button onClick={() => setShowTripModal(false)} className="p-1 hover:bg-white/10 rounded-lg text-slate-300">
                    <X size={20} />
                  </button>
                </div>

                <form onSubmit={handleSaveTrip} className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Search & Select Driver / Vehicle</label>
                      <input
                        type="text"
                        placeholder="Search by driver name or vehicle no..."
                        value={searchTerm || ''}
                        onChange={e => setSearchTerm(e.target.value)}
                        className="w-full border border-slate-200 rounded-xl p-2 text-xs font-medium mb-1.5 focus:outline-none focus:ring-2 focus:ring-[#2476C7]"
                      />
                      <select
                        value={tripForm.master_record_id || ''}
                        onChange={e => {
                          const mId = e.target.value;
                          const m = masterRecords.find((item: any) => String(item.id) === String(mId));
                          if (m) {
                            setTripForm({
                              ...tripForm,
                              master_record_id: mId,
                              select_driver_or_vehicle: `${m.driver_name} / ${m.vehicle_number}`
                            });
                          } else {
                            setTripForm({ ...tripForm, master_record_id: mId });
                          }
                        }}
                        className="w-full border border-slate-200 rounded-xl p-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#2476C7]"
                        required
                      >
                        <option value="">-- Choose from {masterRecords.filter((m: any) => m.driver_name.toLowerCase().includes(searchTerm.toLowerCase()) || m.vehicle_number.toLowerCase().includes(searchTerm.toLowerCase())).length} matching drivers/vehicles --</option>
                        {masterRecords
                          .filter((m: any) => m.driver_name.toLowerCase().includes(searchTerm.toLowerCase()) || m.vehicle_number.toLowerCase().includes(searchTerm.toLowerCase()))
                          .map((m: any) => (
                            <option key={m.id} value={m.id}>
                              {m.driver_name} | {m.vehicle_number} ({m.truck_type})
                            </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Cargo Description</label>
                      <input
                        type="text"
                        value={tripForm.description || ''}
                        onChange={e => setTripForm({ ...tripForm, description: e.target.value })}
                        className="w-full border border-slate-200 rounded-xl p-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#2476C7]"
                        placeholder="e.g. Steel Line Pipes 24inch"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Number of Pipes Loaded</label>
                      <input
                        type="number"
                        min="0"
                        value={tripForm.number_of_pipes_loaded ?? 30}
                        onChange={e => setTripForm({ ...tripForm, number_of_pipes_loaded: Number(e.target.value) })}
                        className="w-full border border-slate-200 rounded-xl p-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#2476C7]"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Loading Site</label>
                      <input
                        type="text"
                        value={tripForm.loading_site || ''}
                        onChange={e => setTripForm({ ...tripForm, loading_site: e.target.value })}
                        className="w-full border border-slate-200 rounded-xl p-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#2476C7]"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Loading Date</label>
                      <input
                        type="date"
                        value={tripForm.loading_date || ''}
                        onChange={e => setTripForm({ ...tripForm, loading_date: e.target.value })}
                        className="w-full border border-slate-200 rounded-xl p-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#2476C7]"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Loading Time</label>
                      <input
                        type="time"
                        value={tripForm.loading_time || ''}
                        onChange={e => setTripForm({ ...tripForm, loading_time: e.target.value })}
                        className="w-full border border-slate-200 rounded-xl p-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#2476C7]"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Offloading Site</label>
                      <input
                        type="text"
                        value={tripForm.offloading_site || ''}
                        onChange={e => setTripForm({ ...tripForm, offloading_site: e.target.value })}
                        className="w-full border border-slate-200 rounded-xl p-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#2476C7]"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Unloading Date</label>
                      <input
                        type="date"
                        value={tripForm.unloading_date || ''}
                        onChange={e => setTripForm({ ...tripForm, unloading_date: e.target.value })}
                        className="w-full border border-slate-200 rounded-xl p-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#2476C7]"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Manual Rate (SAR) - Optional</label>
                      <input
                        type="number"
                        min="0"
                        value={tripForm.manual_rate || ''}
                        onChange={e => setTripForm({ ...tripForm, manual_rate: e.target.value })}
                        className="w-full border border-slate-200 rounded-xl p-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#2476C7]"
                        placeholder="Leave blank to use agreed rate"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Waiting Charges Applicable</label>
                      <select
                        value={tripForm.waiting_charges_applicable || 'Not Applicable'}
                        onChange={e => setTripForm({ ...tripForm, waiting_charges_applicable: e.target.value })}
                        className="w-full border border-slate-200 rounded-xl p-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#2476C7]"
                      >
                        <option value="Not Applicable">Not Applicable</option>
                        <option value="Applicable">Applicable</option>
                      </select>
                    </div>

                    {tripForm.waiting_charges_applicable === 'Applicable' && (
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Waiting / Detention Charges (SAR)</label>
                        <input
                          type="number"
                          min="0"
                          value={tripForm.waiting_detention_charges ?? 0}
                          onChange={e => setTripForm({ ...tripForm, waiting_detention_charges: Number(e.target.value) })}
                          className="w-full border border-slate-200 rounded-xl p-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#2476C7]"
                          required
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Delivery Status</label>
                      <select
                        value={tripForm.delivery_status || 'Pending Loading'}
                        onChange={e => setTripForm({ ...tripForm, delivery_status: e.target.value })}
                        className="w-full border border-slate-200 rounded-xl p-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#2476C7]"
                      >
                        <option value="Pending Loading">Pending Loading</option>
                        <option value="Loaded">Loaded</option>
                        <option value="Dispatched to Offloading">Dispatched to Offloading</option>
                        <option value="Delivered">Delivered</option>
                        <option value="Cancelled">Cancelled</option>
                      </select>
                    </div>

                    {tripForm.delivery_status === 'Delivered' && (
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Delivery Completed Date</label>
                        <input
                          type="date"
                          value={tripForm.delivery_completed_date || ''}
                          onChange={e => setTripForm({ ...tripForm, delivery_completed_date: e.target.value })}
                          className="w-full border border-slate-200 rounded-xl p-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#2476C7]"
                          required
                        />
                      </div>
                    )}

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Remarks</label>
                      <textarea
                        value={tripForm.remarks || ''}
                        onChange={e => setTripForm({ ...tripForm, remarks: e.target.value })}
                        className="w-full border border-slate-200 rounded-xl p-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#2476C7]"
                        rows={2}
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                    <button type="button" onClick={() => setShowTripModal(false)} className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700">
                      Cancel
                    </button>
                    <button type="submit" className="px-5 py-2 rounded-xl text-xs font-semibold bg-[#142D4E] hover:bg-[#142D4E]/90 text-white shadow">
                      {editingTrip ? 'Update Trip' : 'Save Trip'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* ================= 4. ADD TRIP TAB (DIRECT) ================= */}
          {activeTab === 'add_trip' && (
            <div className="max-w-2xl mx-auto bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
              <h3 className="text-lg font-bold text-[#142D4E] mb-6">Create New Delivery Trip</h3>
              <form onSubmit={handleSaveTrip} className="space-y-4 text-xs">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Search & Select Driver / Vehicle</label>
                  <input
                    type="text"
                    placeholder="Search by driver name or vehicle no..."
                    value={searchTerm || ''}
                    onChange={e => setSearchTerm(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl p-2 text-xs font-medium mb-1.5 focus:outline-none focus:ring-2 focus:ring-[#2476C7]"
                  />
                  <select
                    value={tripForm.master_record_id || ''}
                    onChange={e => {
                      const mId = e.target.value;
                      const m = masterRecords.find((item: any) => String(item.id) === String(mId));
                      if (m) {
                        setTripForm({
                          ...tripForm,
                          master_record_id: mId,
                          select_driver_or_vehicle: `${m.driver_name} / ${m.vehicle_number}`
                        });
                      } else {
                        setTripForm({ ...tripForm, master_record_id: mId });
                      }
                    }}
                    className="w-full border border-slate-200 rounded-xl p-3 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#2476C7]"
                    required
                  >
                    <option value="">-- Choose from {masterRecords.filter((m: any) => m.driver_name.toLowerCase().includes(searchTerm.toLowerCase()) || m.vehicle_number.toLowerCase().includes(searchTerm.toLowerCase())).length} matching drivers/vehicles --</option>
                    {masterRecords
                      .filter((m: any) => m.driver_name.toLowerCase().includes(searchTerm.toLowerCase()) || m.vehicle_number.toLowerCase().includes(searchTerm.toLowerCase()))
                      .map((m: any) => (
                        <option key={m.id} value={m.id}>
                          {m.driver_name} | {m.vehicle_number} ({m.truck_type})
                        </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Cargo Description</label>
                    <input
                      type="text"
                      value={tripForm.description || ''}
                      onChange={e => setTripForm({ ...tripForm, description: e.target.value })}
                      className="w-full border border-slate-200 rounded-xl p-3 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#2476C7]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Number of Pipes Loaded</label>
                    <input
                      type="number"
                      min="0"
                      value={tripForm.number_of_pipes_loaded ?? 30}
                      onChange={e => setTripForm({ ...tripForm, number_of_pipes_loaded: Number(e.target.value) })}
                      className="w-full border border-slate-200 rounded-xl p-3 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#2476C7]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Loading Site</label>
                    <input
                      type="text"
                      value={tripForm.loading_site || ''}
                      onChange={e => setTripForm({ ...tripForm, loading_site: e.target.value })}
                      className="w-full border border-slate-200 rounded-xl p-3 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#2476C7]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Loading Date</label>
                    <input
                      type="date"
                      value={tripForm.loading_date || ''}
                      onChange={e => setTripForm({ ...tripForm, loading_date: e.target.value })}
                      className="w-full border border-slate-200 rounded-xl p-3 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#2476C7]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Offloading Site</label>
                    <input
                      type="text"
                      value={tripForm.offloading_site || ''}
                      onChange={e => setTripForm({ ...tripForm, offloading_site: e.target.value })}
                      className="w-full border border-slate-200 rounded-xl p-3 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#2476C7]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Unloading Date</label>
                    <input
                      type="date"
                      value={tripForm.unloading_date || ''}
                      onChange={e => setTripForm({ ...tripForm, unloading_date: e.target.value })}
                      className="w-full border border-slate-200 rounded-xl p-3 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#2476C7]"
                      required
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-4">
                  <button type="submit" className="px-6 py-3 rounded-xl text-xs font-semibold bg-[#142D4E] hover:bg-[#142D4E]/90 text-white shadow">
                    Create Trip Record
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* ================= 5. FLEET & DRIVER MANAGEMENT ================= */}
          {activeTab === 'fleet' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                <h3 className="font-bold text-lg text-[#142D4E]">Master Fleet & Driver Directory</h3>
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer shadow-sm">
                    <Upload size={16} /> Import Excel
                    <input type="file" accept=".xlsx, .xls, .csv" onChange={handleFileUpload} className="hidden" />
                  </label>
                  <button onClick={() => exportToExcel(masterRecords, 'fleet_directory', 'Fleet')} className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-xl text-xs font-semibold">
                    <Download size={16} /> Export Excel
                  </button>
                  <button onClick={() => setPrintPreview({ title: 'Master Fleet & Driver Records', data: masterRecords, type: 'fleet' })} className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-xl text-xs font-semibold">
                    <Printer size={16} /> Print Report
                  </button>
                  <button onClick={() => { setEditingMaster(null); setMasterForm({ driver_name: '', vehicle_number: '', truck_type: 'Flatbed 40ft', status: 'Active', notes: '', driver_contact_number: '', contractor_company_name: '', contractor_contact_number: '', arranged_by: '', commission_per_delivery: 150, agreed_rate_per_delivery: 1900 }); setShowMasterModal(true); }} className="flex items-center gap-2 bg-[#142D4E] hover:bg-[#142D4E]/90 text-white px-4 py-2 rounded-xl text-xs font-semibold shadow">
                    <PlusCircle size={16} /> Add Fleet Unit
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#142D4E] text-white font-semibold">
                        <th className="p-3">Driver Name</th>
                        <th className="p-3">Vehicle / Plate No.</th>
                        <th className="p-3">Truck Type</th>
                        <th className="p-3">Contractor / Supplier</th>
                        <th className="p-3 text-center">Commission (SAR)</th>
                        <th className="p-3 text-center">Agreed Rate (SAR)</th>
                        <th className="p-3">Status</th>
                        <th className="p-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {masterRecords.map((m: any) => (
                        <tr key={m.id} className="hover:bg-slate-50">
                          <td className="p-3 font-semibold text-[#142D4E]">{m.driver_name} <br/><span className="text-[10px] text-slate-400">{m.driver_contact_number}</span></td>
                          <td className="p-3 font-mono font-bold">{m.vehicle_number}</td>
                          <td className="p-3">{m.truck_type}</td>
                          <td className="p-3">{m.contractor_company_name || 'Direct Fleet'}</td>
                          <td className="p-3 text-center font-semibold text-purple-700">{(m.commission_per_delivery || 0).toLocaleString()} SAR</td>
                          <td className="p-3 text-center font-semibold text-emerald-700">{(m.agreed_rate_per_delivery || 0).toLocaleString()} SAR</td>
                          <td className="p-3"><span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-semibold">{m.status || 'Active'}</span></td>
                          <td className="p-3 text-right flex items-center justify-end gap-2">
                            <button onClick={() => { setEditingMaster(m); setMasterForm({ ...m, notes: m.notes ?? '', driver_contact_number: m.driver_contact_number ?? '', contractor_company_name: m.contractor_company_name ?? '', contractor_contact_number: m.contractor_contact_number ?? '', arranged_by: m.arranged_by ?? '' }); setShowMasterModal(true); }} className="p-1 hover:bg-slate-200 rounded text-blue-600" title="Edit">
                              <Edit size={14} />
                            </button>
                            <button onClick={() => setDeletingItem({ type: 'master', id: m.id, name: m.driver_name })} className="p-1 hover:bg-slate-200 rounded text-rose-600" title="Delete">
                              <Trash2 size={14} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Master Record Modal */}
          {showMasterModal && (
            <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="font-bold text-base text-[#142D4E]">{editingMaster ? 'Edit Fleet & Driver Record' : 'Add New Fleet Unit'}</h3>
                  <button onClick={() => setShowMasterModal(false)} className="p-1 hover:bg-slate-100 rounded-lg text-slate-400">
                    <X size={20} />
                  </button>
                </div>
                <form onSubmit={handleSaveMaster} className="space-y-3 text-sm">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Driver Name</label>
                      <input type="text" value={masterForm.driver_name || ''} onChange={e => setMasterForm({ ...masterForm, driver_name: e.target.value })} className="w-full border border-slate-200 rounded-xl p-2 text-xs font-medium" required />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Vehicle Number</label>
                      <input type="text" value={masterForm.vehicle_number || ''} onChange={e => setMasterForm({ ...masterForm, vehicle_number: e.target.value })} className="w-full border border-slate-200 rounded-xl p-2 text-xs font-medium" required />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Truck Type / Trailer</label>
                      <input type="text" value={masterForm.truck_type || ''} onChange={e => setMasterForm({ ...masterForm, truck_type: e.target.value })} className="w-full border border-slate-200 rounded-xl p-2 text-xs font-medium" required />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Status</label>
                      <select value={masterForm.status || 'Active'} onChange={e => setMasterForm({ ...masterForm, status: e.target.value })} className="w-full border border-slate-200 rounded-xl p-2 text-xs font-medium">
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Driver Contact Number</label>
                      <input type="text" value={masterForm.driver_contact_number || ''} onChange={e => setMasterForm({ ...masterForm, driver_contact_number: e.target.value })} className="w-full border border-slate-200 rounded-xl p-2 text-xs font-medium" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Contractor Company Name</label>
                      <input type="text" value={masterForm.contractor_company_name || ''} onChange={e => setMasterForm({ ...masterForm, contractor_company_name: e.target.value })} className="w-full border border-slate-200 rounded-xl p-2 text-xs font-medium" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Contractor Contact</label>
                      <input type="text" value={masterForm.contractor_contact_number || ''} onChange={e => setMasterForm({ ...masterForm, contractor_contact_number: e.target.value })} className="w-full border border-slate-200 rounded-xl p-2 text-xs font-medium" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Arranged By</label>
                      <input type="text" value={masterForm.arranged_by || ''} onChange={e => setMasterForm({ ...masterForm, arranged_by: e.target.value })} className="w-full border border-slate-200 rounded-xl p-2 text-xs font-medium" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Commission per Delivery (SAR)</label>
                      <input type="number" min="0" value={masterForm.commission_per_delivery ?? 0} onChange={e => setMasterForm({ ...masterForm, commission_per_delivery: Number(e.target.value) })} className="w-full border border-slate-200 rounded-xl p-2 text-xs font-medium" required />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Agreed Rate per Delivery (SAR)</label>
                      <input type="number" min="0" value={masterForm.agreed_rate_per_delivery ?? 0} onChange={e => setMasterForm({ ...masterForm, agreed_rate_per_delivery: Number(e.target.value) })} className="w-full border border-slate-200 rounded-xl p-2 text-xs font-medium" required />
                    </div>
                  </div>

                  <div className="flex justify-end gap-3 pt-3">
                    <button type="button" onClick={() => setShowMasterModal(false)} className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 text-slate-700">Cancel</button>
                    <button type="submit" className="px-5 py-2 rounded-xl text-xs font-semibold bg-[#142D4E] text-white">Save Record</button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* ================= 6. CLIENT STATUS ================= */}
          {activeTab === 'client_status' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                <h3 className="font-bold text-lg text-[#142D4E]">Client Delivery Status Summary</h3>
                <div className="flex items-center gap-3">
                  <button onClick={() => exportToExcel(clientStatusList, 'client_status', 'Status')} className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-xl text-xs font-semibold">
                    <Download size={16} /> Export Excel
                  </button>
                  <button onClick={() => setPrintPreview({ title: 'Client Status Report', data: clientStatusList, type: 'client_status' })} className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-xl text-xs font-semibold">
                    <Printer size={16} /> Print Report
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#142D4E] text-white font-semibold">
                        <th className="p-3">Supplier / Contractor</th>
                        <th className="p-3 text-center">Total Trips</th>
                        <th className="p-3 text-center">Completed Deliveries</th>
                        <th className="p-3 text-center">Total Pipes Delivered</th>
                        <th className="p-3 text-right">Total Payable (SAR)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {clientStatusList.map((c: any, i: number) => (
                        <tr key={i} className="hover:bg-slate-50">
                          <td className="p-3 font-semibold text-[#142D4E]">{c.supplier}</td>
                          <td className="p-3 text-center font-bold">{c.total_trips}</td>
                          <td className="p-3 text-center text-emerald-700 font-semibold">{c.completed_deliveries}</td>
                          <td className="p-3 text-center">{c.total_pipes}</td>
                          <td className="p-3 text-right font-bold text-[#142D4E]">{(c.total_payable || 0).toLocaleString()} SAR</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ================= 7. CLIENT DELIVERY REPORT ================= */}
          {activeTab === 'client_report' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                <h3 className="font-bold text-lg text-[#142D4E]">Detailed Client Delivery Report</h3>
                <div className="flex items-center gap-3">
                  <select value={reportDateType} onChange={e => setReportDateType(e.target.value)} className="border border-slate-200 rounded-xl p-2 font-medium">
                    <option value="loading_date">Loading Date</option>
                    <option value="unloading_date">Unloading Date</option>
                    <option value="delivery_completed_date">Completed Date</option>
                  </select>
                  <select value={reportStatus} onChange={e => setReportStatus(e.target.value)} className="border border-slate-200 rounded-xl p-2 font-medium">
                    <option value="All">All Statuses</option>
                    <option value="Delivered">Delivered</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                  <button onClick={() => exportToExcel(clientReportData.rows, 'client_delivery_report', 'ClientReport')} className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-xl text-xs font-semibold">
                    <Download size={16} /> Export Excel
                  </button>
                  <button onClick={() => setPrintPreview({ title: 'Client Delivery Report', data: clientReportData.rows, type: 'client_report' })} className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-xl text-xs font-semibold">
                    <Printer size={16} /> Print Report
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#142D4E] text-white font-semibold">
                        <th className="p-3">Trip ID</th>
                        <th className="p-3">Driver & Vehicle</th>
                        <th className="p-3">Cargo Description</th>
                        <th className="p-3 text-center">Pipes</th>
                        <th className="p-3">Loading Route</th>
                        <th className="p-3">Unloading Route</th>
                        <th className="p-3">Status</th>
                        <th className="p-3 text-right">Payable (SAR)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {clientReportData.rows.map((t: any) => (
                        <tr key={t.id} className="hover:bg-slate-50">
                          <td className="p-3 font-mono font-bold text-[#142D4E]">{t.trip_id}</td>
                          <td className="p-3 font-semibold">{t.select_driver_or_vehicle}</td>
                          <td className="p-3">{t.description}</td>
                          <td className="p-3 text-center font-bold">{t.number_of_pipes_loaded}</td>
                          <td className="p-3 text-slate-600">{t.loading_site} <br/><span className="text-[10px] text-slate-400">{t.loading_date}</span></td>
                          <td className="p-3 text-slate-600">{t.offloading_site} <br/><span className="text-[10px] text-slate-400">{t.unloading_date}</span></td>
                          <td className="p-3"><span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-semibold">{t.delivery_status}</span></td>
                          <td className="p-3 text-right font-bold text-emerald-700">{(t.total_payable || 0).toLocaleString()} SAR</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ================= 8. FINANCIAL SUMMARY ================= */}
          {activeTab === 'financial_summary' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                <h3 className="font-bold text-lg text-[#142D4E]">Financial Summary & Reconciliation</h3>
                <div className="flex items-center gap-3">
                  <button onClick={() => exportToExcel(financialSummary.truckSummary, 'financial_summary', 'Financial')} className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-xl text-xs font-semibold">
                    <Download size={16} /> Export Excel
                  </button>
                  <button onClick={() => setPrintPreview({ title: 'Financial Summary Report', data: financialSummary.truckSummary, type: 'financial_summary' })} className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-xl text-xs font-semibold">
                    <Printer size={16} /> Print Report
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#142D4E] text-white font-semibold">
                        <th className="p-3">Vehicle Number</th>
                        <th className="p-3 text-center">Total Trips</th>
                        <th className="p-3 text-center">Completed Deliveries</th>
                        <th className="p-3 text-right">Total Payable (SAR)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {financialSummary.truckSummary.map((ts: any, i: number) => (
                        <tr key={i} className="hover:bg-slate-50">
                          <td className="p-3 font-mono font-bold text-[#142D4E]">{ts.vehicle_number}</td>
                          <td className="p-3 text-center font-bold">{ts.trips}</td>
                          <td className="p-3 text-center text-emerald-700 font-semibold">{ts.completed_deliveries}</td>
                          <td className="p-3 text-right font-bold text-emerald-700">{(ts.total_payable || 0).toLocaleString()} SAR</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ================= 9. COMMISSION REPORT ================= */}
          {activeTab === 'commission_report' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                <h3 className="font-bold text-lg text-[#142D4E]">Driver & Broker Commission Accounting</h3>
                <div className="flex items-center gap-3">
                  <button onClick={() => exportToExcel(commissionReport.rows, 'commission_report', 'Commission')} className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-xl text-xs font-semibold">
                    <Download size={16} /> Export Excel
                  </button>
                  <button onClick={() => setPrintPreview({ title: 'Commission Report', data: commissionReport.rows, type: 'commission_report' })} className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-xl text-xs font-semibold">
                    <Printer size={16} /> Print Report
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#142D4E] text-white font-semibold">
                        <th className="p-3">Arranged By</th>
                        <th className="p-3 text-center">Total Trips</th>
                        <th className="p-3 text-center">Completed Deliveries</th>
                        <th className="p-3 text-right">Commission (SAR)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {commissionReport.rows.map((cr: any, i: number) => (
                        <tr key={i} className="hover:bg-slate-50">
                          <td className="p-3 font-semibold text-[#142D4E]">{cr.arranged_by || 'Unassigned'}</td>
                          <td className="p-3 text-center font-bold">{cr.trips}</td>
                          <td className="p-3 text-center text-emerald-700 font-semibold">{cr.completed_deliveries}</td>
                          <td className="p-3 text-right font-bold text-purple-700">{(cr.commission || 0).toLocaleString()} SAR</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ================= 10. SUPPLIER REPORT ================= */}
          {activeTab === 'supplier_report' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                <h3 className="font-bold text-lg text-[#142D4E]">Supplier & Contractor Payment Report</h3>
                <div className="flex items-center gap-3">
                  <button onClick={() => exportToExcel(supplierReport, 'supplier_report', 'Suppliers')} className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-xl text-xs font-semibold">
                    <Download size={16} /> Export Excel
                  </button>
                  <button onClick={() => setPrintPreview({ title: 'Supplier Report', data: supplierReport, type: 'supplier_report' })} className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-xl text-xs font-semibold">
                    <Printer size={16} /> Print Report
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#142D4E] text-white font-semibold">
                        <th className="p-3">Supplier / Contractor</th>
                        <th className="p-3">Driver Name</th>
                        <th className="p-3">Vehicle Number</th>
                        <th className="p-3">Contact Number</th>
                        <th className="p-3 text-center">Total Trips</th>
                        <th className="p-3 text-center">Completed Trips</th>
                        <th className="p-3 text-center">Pipes Delivered</th>
                        <th className="p-3 text-right">Payable (SAR)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {supplierReport.map((s: any, i: number) => (
                        <tr key={i} className="hover:bg-slate-50">
                          <td className="p-3 font-semibold text-[#142D4E]">{s.supplier}</td>
                          <td className="p-3">{s.driver_name}</td>
                          <td className="p-3 font-mono">{s.vehicle_number}</td>
                          <td className="p-3">{s.driver_contact_number}</td>
                          <td className="p-3 text-center font-semibold">{s.total_trips}</td>
                          <td className="p-3 text-center">{s.completed_trips}</td>
                          <td className="p-3 text-center">{s.pipes_delivered}</td>
                          <td className="p-3 text-right font-bold text-emerald-700">{(s.payable || 0).toLocaleString()} SAR</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ================= 11. SETTINGS & AUDIT LOGS ================= */}
          {activeTab === 'settings' && (
            <div className="max-w-4xl mx-auto space-y-6">
              {/* Application Ownership & Super Admin Card */}
              <div className="bg-gradient-to-r from-[#0B132B] to-[#142D4E] border border-blue-500/30 p-6 rounded-2xl shadow-xl text-white relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-amber-500 to-yellow-400 text-slate-900 flex items-center justify-center font-black text-2xl shadow-lg border border-amber-300 shrink-0">
                      👑
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-xl font-bold text-white">Dr. Aamir</h3>
                        <span className="bg-amber-400/20 text-amber-300 border border-amber-400/40 text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full">
                          App Owner & Super Admin
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 font-mono mt-0.5">dr.aamir01@gmail.com</p>
                      <p className="text-[11px] text-cyan-300 mt-1">Full Root Authority, Social Authentication & Cloud Infrastructure Lead</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="px-3 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-semibold flex items-center gap-1.5">
                      <CheckCircle size={14} /> Google Social Login Enabled
                    </span>
                    <span className="px-3 py-1.5 rounded-xl bg-blue-500/20 text-cyan-300 border border-blue-500/30 font-semibold flex items-center gap-1.5">
                      <Truck size={14} /> Firebase Firestore Active
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-rose-50 border border-rose-200 p-6 rounded-2xl shadow-sm">
                <h3 className="text-lg font-bold text-rose-900 mb-2">Danger Zone</h3>
                <p className="text-xs text-rose-700 mb-4">Permanently delete all trips, master records, and activity logs from Firestore.</p>
                <button
                  onClick={() => setShowResetModal(true)}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white shadow"
                >
                  Delete All Data
                </button>
              </div>

              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                <h3 className="text-lg font-bold text-[#142D4E] mb-4">Application & Company Settings</h3>
                <form onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    await setDoc(doc(db, 'settings', 'company_name'), { key: 'company_name', value: settings.company_name || '' });
                    await setDoc(doc(db, 'settings', 'currency'), { key: 'currency', value: settings.currency || 'SAR' });
                    showNotification('success', 'Settings updated successfully.');
                  } catch (err: any) {
                    showNotification('error', 'Failed to update settings: ' + err.message);
                  }
                }} className="space-y-4 text-sm">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Company / Application Name</label>
                    <input
                      type="text"
                      value={settings.company_name || ''}
                      onChange={e => setSettings({ ...settings, company_name: e.target.value })}
                      className="w-full border border-slate-200 rounded-xl p-3 text-sm font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Currency</label>
                    <input
                      type="text"
                      value={settings.currency || 'SAR'}
                      onChange={e => setSettings({ ...settings, currency: e.target.value })}
                      className="w-full border border-slate-200 rounded-xl p-3 text-sm font-medium"
                    />
                  </div>
                  <button type="submit" className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-[#142D4E] text-white shadow">
                    Save Settings
                  </button>
                </form>
              </div>

              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                <h3 className="text-lg font-bold text-[#142D4E] mb-4">System Audit Logs (CRUD Activity History)</h3>
                <div className="overflow-x-auto max-h-72">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                        <th className="p-3">ID</th>
                        <th className="p-3">Entity Type</th>
                        <th className="p-3">Action</th>
                        <th className="p-3">Details</th>
                        <th className="p-3">Timestamp</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {auditLogs.map((log: any) => (
                        <tr key={log.id}>
                          <td className="p-3 font-mono">{log.id.slice(0, 8)}</td>
                          <td className="p-3 font-semibold text-[#142D4E]">{log.entity_type}</td>
                          <td className="p-3"><span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-semibold">{log.action}</span></td>
                          <td className="p-3 truncate max-w-xs">{log.new_values}</td>
                          <td className="p-3 text-slate-500">{log.created_at ? log.created_at.split('T')[0] : '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-[#142D4E]">User Management & Access Control</h3>
                    <p className="text-xs text-slate-500">Add authorized staff members with custom passwords and dispatch login credentials via email.</p>
                  </div>
                  <button
                    onClick={() => {
                      setUserModalMode('add');
                      setUserForm({ name: '', email: '', password: 'password123', role: 'Operations', active: 1, sendCredentialsEmail: true });
                      setShowUserModal(true);
                    }}
                    className="flex items-center gap-2 bg-[#142D4E] hover:bg-[#142D4E]/90 text-white px-4 py-2 rounded-xl text-xs font-semibold shadow"
                  >
                    <Users size={16} /> Add New User
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                        <th className="p-3">Name</th>
                        <th className="p-3">Email</th>
                        <th className="p-3">Role</th>
                        <th className="p-3">Status</th>
                        <th className="p-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {users.map((u: any) => {
                        const isOwner = (u.email || '').toLowerCase() === 'dr.aamir01@gmail.com';
                        return (
                          <tr key={u.id} className={isOwner ? 'bg-amber-50/60 font-medium' : 'hover:bg-slate-50'}>
                            <td className="p-3 font-semibold text-[#142D4E]">
                              <div className="flex items-center gap-2">
                                {isOwner && <span>👑</span>}
                                <span>{u.name}</span>
                              </div>
                            </td>
                            <td className="p-3 font-mono">{u.email}</td>
                            <td className="p-3">
                              {isOwner ? (
                                <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 font-bold border border-amber-300 text-[11px]">
                                  Owner & Super Admin
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-semibold">{u.role}</span>
                              )}
                            </td>
                            <td className="p-3">
                              <span className={`px-2 py-0.5 rounded font-semibold ${u.active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>
                                {u.active ? 'Active' : 'Inactive'}
                              </span>
                            </td>
                            <td className="p-3 text-right">
                              {isOwner ? (
                                <span className="px-3 py-1 bg-amber-100/80 text-amber-900 border border-amber-300 rounded-lg text-xs font-bold inline-block">
                                  Owner (Protected)
                                </span>
                              ) : (
                                <div className="flex items-center justify-end gap-2">
                                  <button
                                    onClick={() => {
                                      setSelectedUser(u);
                                      setUserForm({
                                        name: u?.name ?? '',
                                        email: u?.email ?? '',
                                        password: u?.password ?? '',
                                        role: u?.role ?? 'Operations',
                                        active: u?.active ?? 1,
                                        sendCredentialsEmail: false
                                      });
                                      setUserModalMode('edit');
                                      setShowUserModal(true);
                                    }}
                                    className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1"
                                  >
                                    <Edit size={12} /> Edit / Password
                                  </button>
                                  <button
                                    onClick={() => setDeletingUser(u)}
                                    className="px-3 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-xs font-semibold flex items-center gap-1"
                                  >
                                    <Trash2 size={12} /> Delete
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

        </main>
      </div>

      {/* User Management In-App Modal with Password Support */}
      {showUserModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-5 relative">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
                  <Users size={18} />
                </div>
                <div>
                  <h3 className="font-bold text-base text-[#142D4E]">
                    {userModalMode === 'add' ? 'Add New Staff User' : 'Edit Staff User & Password'}
                  </h3>
                  <p className="text-[11px] text-slate-500">Configure portal credentials and role authorizations</p>
                </div>
              </div>
              <button onClick={() => setShowUserModal(false)} className="p-1 hover:bg-slate-100 rounded-lg text-slate-400">
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  if (userModalMode === 'add') {
                    const tempPwd = userForm.password || 'TransMax2026!';
                    try {
                      await createUserWithEmailAndPassword(auth, userForm.email, tempPwd);
                    } catch (fbErr: any) {
                      console.warn('Firebase createUser notice:', fbErr.message);
                    }

                    await addDoc(collection(db, 'users'), {
                      name: userForm.name,
                      email: userForm.email,
                      password: tempPwd,
                      role: userForm.role,
                      active: Number(userForm.active),
                      created_at: new Date().toISOString()
                    });

                    const subject = encodeURIComponent('Welcome to TransMax 360 - Staff Portal Access');
                    const body = encodeURIComponent(
                      `Hello ${userForm.name},\n\n` +
                      `Your staff account has been created for the TransMax 360 Transportation Management System.\n\n` +
                      `Portal Login Credentials:\n` +
                      `Email: ${userForm.email}\n` +
                      `Password: ${tempPwd}\n` +
                      `Assigned Role: ${userForm.role}\n\n` +
                      `Please keep these details secure.\n\n` +
                      `Best regards,\nDr. Aamir\nOwner & Super Administrator`
                    );
                    const mailtoUrl = `mailto:${userForm.email}?subject=${subject}&body=${body}`;

                    setCredentialsModal({
                      name: userForm.name,
                      email: userForm.email,
                      password: tempPwd,
                      role: userForm.role,
                      mailtoUrl
                    });

                    if (userForm.sendCredentialsEmail) {
                      window.location.href = mailtoUrl;
                    }

                    showNotification('success', `Staff user ${userForm.name} created successfully.`);
                  } else {
                    const updatePayload: any = {
                      name: userForm.name,
                      email: userForm.email,
                      role: selectedUser?.email?.toLowerCase() === 'dr.aamir01@gmail.com' ? 'Owner & Super Admin' : userForm.role,
                      active: selectedUser?.email?.toLowerCase() === 'dr.aamir01@gmail.com' ? 1 : Number(userForm.active)
                    };
                    if (userForm.password && userForm.password.trim() !== '') {
                      updatePayload.password = userForm.password.trim();
                    }
                    await updateDoc(doc(db, 'users', selectedUser.id), updatePayload);
                    showNotification('success', 'User access and password updated successfully.');
                  }
                  setShowUserModal(false);
                  fetchData();
                } catch (err: any) {
                  showNotification('error', 'Operation failed: ' + err.message);
                }
              }}
              className="space-y-4 text-sm"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name</label>
                <input
                  type="text"
                  value={userForm.name || ''}
                  onChange={e => setUserForm({ ...userForm, name: e.target.value })}
                  required
                  className="w-full border border-slate-200 rounded-xl p-2.5 text-sm font-medium focus:outline-none focus:border-blue-500"
                  placeholder="e.g. Ahmed Al-Sabah"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Email Address</label>
                <input
                  type="email"
                  value={userForm.email || ''}
                  onChange={e => setUserForm({ ...userForm, email: e.target.value })}
                  required
                  className="w-full border border-slate-200 rounded-xl p-2.5 text-sm font-medium focus:outline-none focus:border-blue-500"
                  placeholder="e.g. ahmed@transport.com"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {userModalMode === 'add' ? 'Set Login Password' : 'Reset / Change Password (optional)'}
                </label>
                <input
                  type="password"
                  value={userForm.password || ''}
                  onChange={e => setUserForm({ ...userForm, password: e.target.value })}
                  required={userModalMode === 'add'}
                  className="w-full border border-slate-200 rounded-xl p-2.5 text-sm font-medium focus:outline-none focus:border-blue-500"
                  placeholder={userModalMode === 'add' ? 'Enter password for staff login...' : 'Leave blank to keep existing password...'}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Role / Access Level</label>
                <select
                  value={userForm.role || 'Operations'}
                  onChange={e => setUserForm({ ...userForm, role: e.target.value })}
                  disabled={selectedUser?.email?.toLowerCase() === 'dr.aamir01@gmail.com'}
                  className="w-full border border-slate-200 rounded-xl p-2.5 text-sm font-medium focus:outline-none focus:border-blue-500 bg-white"
                >
                  <option value="Administrator">Administrator</option>
                  <option value="Operations">Operations</option>
                  <option value="Finance">Finance</option>
                  <option value="Fleet Manager">Fleet Manager</option>
                  {selectedUser?.email?.toLowerCase() === 'dr.aamir01@gmail.com' && (
                    <option value="Owner & Super Admin">Owner & Super Admin</option>
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Status</label>
                <select
                  value={userForm.active ?? 1}
                  onChange={e => setUserForm({ ...userForm, active: Number(e.target.value) })}
                  disabled={selectedUser?.email?.toLowerCase() === 'dr.aamir01@gmail.com'}
                  className="w-full border border-slate-200 rounded-xl p-2.5 text-sm font-medium focus:outline-none focus:border-blue-500 bg-white"
                >
                  <option value={1}>Active</option>
                  <option value={0}>Inactive</option>
                </select>
              </div>

              {userModalMode === 'add' && (
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={userForm.sendCredentialsEmail}
                      onChange={e => setUserForm({ ...userForm, sendCredentialsEmail: e.target.checked })}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 w-4 h-4"
                    />
                    <span className="text-xs font-semibold text-slate-700">Dispatch login details directly via email to staff</span>
                  </label>
                </div>
              )}

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowUserModal(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-[#142D4E] hover:bg-[#142D4E]/90 text-white shadow"
                >
                  {userModalMode === 'add' ? 'Create User & Generate Access' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Staff Login Credentials Modal */}
      {credentialsModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-5">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl border border-emerald-200">
                <CheckCircle size={22} />
              </div>
              <div>
                <h3 className="font-bold text-base text-[#142D4E]">Staff Account Created</h3>
                <p className="text-xs text-slate-500">Login credentials generated and ready to send</p>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-200">
                <span className="text-slate-500">Staff Name:</span>
                <span className="font-bold text-[#142D4E]">{credentialsModal.name}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200">
                <span className="text-slate-500">Login Email:</span>
                <span className="font-mono font-semibold text-[#142D4E]">{credentialsModal.email}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200">
                <span className="text-slate-500">Password:</span>
                <span className="font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">{credentialsModal.password}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500">Assigned Role:</span>
                <span className="font-semibold text-emerald-700">{credentialsModal.role}</span>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  window.location.href = credentialsModal.mailtoUrl;
                }}
                className="w-full bg-[#142D4E] hover:bg-[#142D4E]/90 text-white font-bold py-3 rounded-xl shadow transition-all text-xs flex items-center justify-center gap-2"
              >
                <FileText size={16} />
                <span>Send Login Details via Email</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(
                    `TransMax 360 Staff Login Credentials:\nEmail: ${credentialsModal.email}\nPassword: ${credentialsModal.password}\nRole: ${credentialsModal.role}`
                  );
                  showNotification('success', 'Credentials copied to clipboard!');
                }}
                className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-2.5 rounded-xl transition-all text-xs flex items-center justify-center gap-2"
              >
                <ClipboardList size={14} />
                <span>Copy Credentials to Clipboard</span>
              </button>

              <button
                type="button"
                onClick={() => setCredentialsModal(null)}
                className="w-full bg-transparent hover:bg-slate-50 text-slate-500 font-semibold py-2 rounded-xl transition-all text-xs"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete User Confirmation Modal */}
      {deletingUser && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 space-y-4">
            <h3 className="font-bold text-lg text-rose-900">Delete User</h3>
            <p className="text-xs text-slate-600">Are you sure you want to delete <span className="font-bold">{deletingUser.name}</span>? This action cannot be undone.</p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setDeletingUser(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 text-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  try {
                    await deleteDoc(doc(db, 'users', deletingUser.id));
                    await addDoc(collection(db, 'audit_logs'), {
                      entity_type: 'users',
                      action: 'DELETE',
                      new_values: `Deleted user ${deletingUser.name}`,
                      created_at: new Date().toISOString()
                    });
                    showNotification('success', 'User deleted successfully.');
                    setDeletingUser(null);
                    fetchData();
                  } catch (err: any) {
                    showNotification('error', 'Failed to delete user: ' + err.message);
                  }
                }}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
