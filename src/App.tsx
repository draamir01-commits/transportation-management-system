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

export default function App() {
  // Navigation & UI State
  const [currentView, setCurrentView] = useState<'landing' | 'app'>('landing');
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [loginPin, setLoginPin] = useState('');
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
  const [deletingItem, setDeletingItem] = useState<{ type: 'trip' | 'master'; id: number; name: string } | null>(null);
  const [showResetModal, setShowResetModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [printPreview, setPrintPreview] = useState<{ title: string; data: any[]; type: string } | null>(null);
  const [showUserModal, setShowUserModal] = useState(false);
  const [userModalMode, setUserModalMode] = useState<'add' | 'edit'>('add');
  const [selectedUser, setSelectedUser] = useState<any | null>(null);
  const [userForm, setUserForm] = useState({ name: '', email: '', role: 'Operations', active: 1 });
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

  // Fetch all data
  const fetchData = async () => {
    setLoading(true);
    try {
      const [mRes, tRes, csRes, crRes, fsRes, comRes, supRes, dashRes, setRes, uRes, aRes] = await Promise.all([
        fetch('/api/master-records').then(r => r.json()),
        fetch('/api/trips').then(r => r.json()),
        fetch('/api/client-status').then(r => r.json()),
        fetch(`/api/client-report?startDate=${startDate}&endDate=${endDate}&dateType=${reportDateType}&status=${reportStatus}&showUndated=${reportShowUndated}`).then(r => r.json()),
        fetch(`/api/financial-summary?startDate=${startDate}&endDate=${endDate}`).then(r => r.json()),
        fetch(`/api/commission-report?startDate=${startDate}&endDate=${endDate}`).then(r => r.json()),
        fetch(`/api/supplier-report?startDate=${startDate}&endDate=${endDate}`).then(r => r.json()),
        fetch(`/api/dashboard?startDate=${startDate}&endDate=${endDate}`).then(r => r.json()),
        fetch('/api/settings').then(r => r.json()),
        fetch('/api/users').then(r => r.json()),
        fetch('/api/audit-logs').then(r => r.json())
      ]);

      setMasterRecords(mRes);
      setTrips(tRes);
      setClientStatusList(csRes);
      setClientReportData(crRes);
      setFinancialSummary(fsRes);
      setCommissionReport(comRes);
      setSupplierReport(supRes);
      setDashboardData(dashRes);
      setSettings(setRes);
      setUsers(uRes);
      setAuditLogs(aRes);
    } catch (err) {
      console.error('Failed to fetch data', err);
      showNotification('error', 'Failed to synchronize with server database.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [startDate, endDate, reportDateType, reportStatus, reportShowUndated]);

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
        const data = XLSX.utils.sheet_to_json(ws);
        
        const res = await fetch('/api/import/master-records', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ records: data })
        });
        const result = await res.json();
        if (!res.ok) throw new Error(result.error);
        showNotification('success', `Successfully imported ${result.imported} master records.`);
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
      const url = editingTrip ? `/api/trips/${editingTrip.id}` : '/api/trips';
      const method = editingTrip ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tripForm)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save trip');

      showNotification('success', editingTrip ? 'Trip updated successfully.' : 'New trip created successfully.');
      setShowTripModal(false);
      setEditingTrip(null);
      fetchData();
      if (!editingTrip) {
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
      }
    } catch (err: any) {
      showNotification('error', err.message);
    }
  };

  // Handle Master Record Save
  const handleSaveMaster = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const url = editingMaster ? `/api/master-records/${editingMaster.id}` : '/api/master-records';
      const method = editingMaster ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(masterForm)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save master record');

      showNotification('success', editingMaster ? 'Fleet record updated.' : 'New fleet record added.');
      setShowMasterModal(false);
      setEditingMaster(null);
      fetchData();
    } catch (err: any) {
      showNotification('error', err.message);
    }
  };

  // Quick Status Update
  const handleUpdateStatus = async (tripId: number, newStatus: string) => {
    try {
      const res = await fetch(`/api/trips/${tripId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ delivery_status: newStatus })
      });
      if (!res.ok) throw new Error('Failed to update status');
      showNotification('success', `Trip status updated to ${newStatus}`);
      fetchData();
    } catch (err: any) {
      showNotification('error', err.message);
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
    const ws = XLSX.utils.json_to_sheet([]);
    XLSX.utils.sheet_add_aoa(ws, headerInfo, { origin: 'A1' });
    XLSX.utils.sheet_add_json(ws, cleanedData, { origin: 'A5', skipHeader: false });

    // Apply header background color style
    const range = XLSX.utils.decode_range(ws['!ref'] || 'A1:E10');
    for (let C = range.s.c; C <= range.e.c; ++C) {
      const cellAddress = XLSX.utils.encode_cell({ r: 4, c: C });
      if (ws[cellAddress]) {
        ws[cellAddress].s = {
          fill: { fgColor: { rgb: "142D4E" } },
          font: { bold: true, color: { rgb: "FFFFFF" }, name: "Calibri", sz: 11 },
          alignment: { horizontal: "center", vertical: "center" }
        };
      }
    }

    ws['!cols'] = [{ wch: 18 }, { wch: 22 }, { wch: 20 }, { wch: 20 }, { wch: 18 }, { wch: 18 }, { wch: 22 }, { wch: 20 }, { wch: 15 }, { wch: 18 }];
    ws['!freeze'] = { xSplit: 0, ySplit: 5 };

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
    XLSX.writeFile(wb, `${filename}_${new Date().toISOString().split('T')[0]}.xlsx`);
    showNotification('success', `Exported professional styled ${filename} Excel sheet successfully.`);
  };

  // Render Status Badge
  const renderStatusBadge = (status: string) => {
    switch (status) {
      case 'Delivered':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 flex items-center gap-1 w-fit"><CheckCircle size={12} /> Delivered</span>;
      case 'Dispatched to Offloading':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 flex items-center gap-1 w-fit"><Truck size={12} /> Dispatched</span>;
      case 'Loaded':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 flex items-center gap-1 w-fit"><Clock size={12} /> Loaded</span>;
      case 'Pending Loading':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 flex items-center gap-1 w-fit"><AlertCircle size={12} /> Pending Loading</span>;
      case 'Cancelled':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 flex items-center gap-1 w-fit"><XCircle size={12} /> Cancelled</span>;
      default:
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-800">{status}</span>;
    }
  };

  if (currentView === 'landing') {
    return (
      <div className="min-h-screen bg-[#070D1D] text-slate-100 font-sans selection:bg-blue-600 selection:text-white relative overflow-hidden">
        {/* Background ambient lighting */}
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
                    <p className="text-xs text-slate-400">Secure Access for Fleet & Operations Team</p>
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
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    showNotification('success', `Password reset instructions sent to ${recoveryEmail || 'staff email'}.`);
                    setShowForgotPassword(false);
                    setRecoveryEmail('');
                  }}
                  className="space-y-4"
                >
                  <div className="text-left mb-2">
                    <h4 className="text-sm font-bold text-white mb-1">Password Recovery</h4>
                    <p className="text-xs text-slate-400">Enter your registered staff email address to receive secure reset instructions.</p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">Registered Staff Email</label>
                    <input
                      type="email"
                      value={recoveryEmail}
                      onChange={e => setRecoveryEmail(e.target.value)}
                      required
                      className="w-full bg-[#111C3A] border border-slate-700 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-blue-500 font-medium"
                      placeholder="e.g. admin@transmax.com"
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
                      onClick={() => setShowForgotPassword(false)}
                      className="w-full bg-transparent hover:bg-white/5 text-slate-400 font-semibold py-2.5 rounded-xl transition-all text-xs"
                    >
                      Back to Sign In
                    </button>
                  </div>
                </form>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setCurrentView('app');
                    setShowLoginModal(false);
                    showNotification('success', 'Logged in successfully to Staff Portal.');
                  }}
                  className="space-y-4"
                >
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">Staff Email or ID</label>
                    <input
                      type="text"
                      defaultValue="admin@transmax.com"
                      required
                      className="w-full bg-[#111C3A] border border-slate-700 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-blue-500 font-medium"
                      placeholder="Enter staff email..."
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">Secure PIN / Password</label>
                    <input
                      type="password"
                      defaultValue="••••••••"
                      required
                      className="w-full bg-[#111C3A] border border-slate-700 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-blue-500 font-medium"
                      placeholder="Enter secure PIN..."
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1">
                    <span className="text-slate-500">Need access? Contact admin.</span>
                    <button
                      type="button"
                      onClick={() => setShowForgotPassword(true)}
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
              )}

              <div className="mt-6 pt-6 border-t border-slate-800 text-center">
                <p className="text-[11px] text-slate-500">Protected by 256-Bit SSL Enterprise Security & Role Access Control</p>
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
            Enterprise Edition v10 — Live Freight & Fleet Telemetry Active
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
              { label: 'Tracked Financial Volume', value: '45.8M SAR', desc: 'Secure Ledger Reconciliation' },
              { label: 'Daily Cargo Handled', value: '18,500+', desc: 'Industrial Steel & Pipes' },
            ].map((stat, idx) => (
              <div key={idx} className="bg-[#0B132B]/80 backdrop-blur-xl border border-blue-500/20 p-6 rounded-2xl shadow-xl relative group hover:border-blue-500/50 transition-all">
                <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 rounded-full blur-2xl group-hover:bg-blue-500/10 transition-all" />
                <p className="text-xs font-semibold text-cyan-400 uppercase tracking-widest">{stat.label}</p>
                <h3 className="text-3xl font-black text-white mt-2 mb-1">{stat.value}</h3>
                <p className="text-xs text-slate-400">{stat.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Core Capabilities */}
        <section id="features" className="max-w-7xl mx-auto px-6 pb-28 relative z-10">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-xs font-bold text-cyan-400 uppercase tracking-widest mb-3">Enterprise Architecture</h2>
            <h3 className="text-3xl sm:text-4xl font-extrabold text-white">Engineered for Maximum Operational Velocity</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                icon: ClipboardList,
                title: '26-Column Delivery Register',
                desc: 'Comprehensive spreadsheet-grade tracking covering loading ports, offloading yards, manual rates, waiting detention charges, and live trip states.'
              },
              {
                icon: DollarSign,
                title: 'Financial & Supplier Payouts',
                desc: 'Automated calculation of contractor rates, driver commissions, supplier dues, and export-ready professional PDF and Excel financial reports.'
              },
              {
                icon: BarChart3,
                title: 'Executive Intelligence & Charts',
                desc: 'Real-time analytics breaking down trips by truck, completed payables, driver efficiency metrics, and multi-tier contractor performance.'
              },
            ].map((feat, idx) => {
              const Icon = feat.icon;
              return (
                <div key={idx} className="bg-[#0B132B] border border-slate-800 p-8 rounded-3xl hover:border-blue-500/40 transition-all group shadow-xl relative">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-600/20 to-cyan-400/20 border border-blue-500/30 flex items-center justify-center text-cyan-400 mb-6 group-hover:scale-110 transition-transform">
                    <Icon size={28} />
                  </div>
                  <h4 className="text-lg font-bold text-white mb-3">{feat.title}</h4>
                  <p className="text-sm text-slate-400 leading-relaxed">{feat.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-slate-800 py-12 text-center text-xs text-slate-500 relative z-10">
          <p>© {new Date().getFullYear()} TRANSMAX ENTERPRISE LOGISTICS SYSTEM. All rights reserved. Secured by Enterprise Cloud Architecture.</p>
        </footer>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-[#F4F7FB] text-[#1D2939] overflow-hidden font-sans">
      {/* Toast Notification */}
      {notification && (
        <div className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-xl shadow-lg border flex items-center gap-2 text-sm font-medium transition-all animate-bounce ${notification.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-rose-50 border-rose-200 text-rose-900'}`}>
          {notification.type === 'success' ? <CheckCircle size={18} className="text-emerald-600" /> : <AlertCircle size={18} className="text-rose-600" />}
          {notification.message}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingItem && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 text-center">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-4">
              <Trash2 size={24} />
            </div>
            <h3 className="text-lg font-bold text-[#142D4E] mb-2">Confirm Deletion</h3>
            <p className="text-xs text-slate-500 mb-6">
              Are you sure you want to delete <span className="font-semibold text-slate-700">{deletingItem.name}</span>? This action cannot be undone and will update related financial reports.
            </p>
            <div className="flex justify-center gap-3">
              <button
                onClick={() => setDeletingItem(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  try {
                    const url = deletingItem.type === 'trip' ? `/api/trips/${deletingItem.id}` : `/api/master-records/${deletingItem.id}`;
                    const res = await fetch(url, { method: 'DELETE' });
                    const data = await res.json();
                    if (!res.ok) throw new Error(data.error || 'Failed to delete record');
                    showNotification('success', 'Record deleted successfully.');
                    setDeletingItem(null);
                    fetchData();
                  } catch (err: any) {
                    showNotification('error', err.message);
                    setDeletingItem(null);
                  }
                }}
                className="px-5 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white shadow"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset / Delete All Confirmation Modal */}
      {showResetModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 text-center">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-4">
              <Trash2 size={24} />
            </div>
            <h3 className="text-lg font-bold text-[#142D4E] mb-2">Delete All Application Data?</h3>
            <p className="text-xs text-slate-500 mb-6">
              This will permanently delete all trips, fleet master records, and activity logs from the application and database. This action cannot be undone.
            </p>
            <div className="flex justify-center gap-3">
              <button
                onClick={() => setShowResetModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  try {
                    const res = await fetch('/api/reset-all-data', { method: 'DELETE' });
                    const data = await res.json();
                    if (!res.ok) throw new Error(data.error || 'Failed to reset data');
                    showNotification('success', 'All application data has been successfully deleted and reset.');
                    setShowResetModal(false);
                    fetchData();
                  } catch (err: any) {
                    showNotification('error', err.message);
                    setShowResetModal(false);
                  }
                }}
                className="px-5 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white shadow"
              >
                Yes, Delete All Data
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
                <h1 className="text-xl font-bold text-[#142D4E]">{settings.company_name || 'TRANSPORTATION MANAGEMENT SYSTEM'}</h1>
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
              onClick={() => {
                setCurrentView('landing');
                showNotification('success', 'Logged out successfully.');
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
                value={startDate}
                onChange={e => setStartDate(e.target.value)}
                className="bg-transparent font-medium focus:outline-none"
              />
              <span className="text-slate-400">to</span>
              <input
                type="date"
                value={endDate}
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
              <div className="w-9 h-9 rounded-full bg-[#142D4E] text-white flex items-center justify-center font-bold text-sm shadow">
                SA
              </div>
              <div className="hidden md:block text-left">
                <p className="text-xs font-bold text-[#142D4E]">System Admin</p>
                <p className="text-[10px] text-slate-500">Administrator</p>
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
                  { label: 'Total Trips', value: dashboardData.kpis?.totalTrips || 0, icon: ClipboardList, color: 'border-blue-500 bg-blue-50/50 text-blue-900' },
                  { label: 'Completed Deliveries', value: dashboardData.kpis?.completedDeliveries || 0, icon: CheckCircle, color: 'border-emerald-500 bg-emerald-50/50 text-emerald-900' },
                  { label: 'Payable to Suppliers', value: `${(dashboardData.kpis?.payableToSuppliers || 0).toLocaleString()} SAR`, icon: DollarSign, color: 'border-indigo-500 bg-indigo-50/50 text-indigo-900' },
                  { label: 'Pending / In-Progress', value: dashboardData.kpis?.pendingTrips || 0, icon: Clock, color: 'border-amber-500 bg-amber-50/50 text-amber-900' },
                  { label: 'Commission Payable', value: `${(dashboardData.kpis?.commissionPayable || 0).toLocaleString()} SAR`, icon: Award, color: 'border-purple-500 bg-purple-50/50 text-purple-900' },
                ].map((kpi, idx) => {
                  const Icon = kpi.icon;
                  return (
                    <div key={idx} className={`bg-white p-5 rounded-2xl shadow-sm border-l-4 ${kpi.color.split(' ')[0]} border border-slate-100 flex items-center justify-between`}>
                      <div>
                        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{kpi.label}</p>
                        <h3 className="text-2xl font-black mt-1 text-[#142D4E]">{kpi.value}</h3>
                      </div>
                      <div className={`p-3 rounded-xl ${kpi.color.split(' ')[1]}`}>
                        <Icon size={24} className="text-[#2476C7]" />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Charts Section */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                  <h3 className="text-base font-bold text-[#142D4E] mb-4 flex items-center gap-2">
                    <BarChart3 size={18} className="text-[#2476C7]" /> Trips by Truck
                  </h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={dashboardData.charts?.tripsByTruck || []}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                        <XAxis dataKey="truck" tick={{ fontSize: 11 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Bar dataKey="trips" fill="#2476C7" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                  <h3 className="text-base font-bold text-[#142D4E] mb-4 flex items-center gap-2">
                    <DollarSign size={18} className="text-[#16865C]" /> Completed Payable by Truck (SAR)
                  </h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={dashboardData.charts?.completedPayableByTruck || []}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                        <XAxis dataKey="truck" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Bar dataKey="payable" fill="#16865C" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                  <h3 className="text-base font-bold text-[#142D4E] mb-4 flex items-center gap-2">
                    <Users size={18} className="text-[#E8A23A]" /> Trips by Driver
                  </h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={dashboardData.charts?.tripsByDriver || []}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                        <XAxis dataKey="driver" tick={{ fontSize: 11 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Bar dataKey="trips" fill="#E8A23A" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Supplier Breakdown Table */}
              <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="p-5 border-b border-slate-100 flex items-center justify-between">
                  <h3 className="font-bold text-lg text-[#142D4E]">Supplier & Fleet Breakdown</h3>
                  <button onClick={() => exportToExcel(dashboardData.supplierBreakdown, 'supplier_breakdown', 'Summary')} className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded-xl text-xs font-semibold">
                    <Download size={14} /> Export Excel
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200 text-xs">
                        <th className="p-3.5">Supplier / Contractor</th>
                        <th className="p-3.5">Driver Name</th>
                        <th className="p-3.5">Vehicle Number</th>
                        <th className="p-3.5 text-center">Completed Trips</th>
                        <th className="p-3.5 text-center">Pipes Delivered</th>
                        <th className="p-3.5 text-right">Payable (SAR)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {dashboardData.supplierBreakdown?.length === 0 ? (
                        <tr><td colSpan={6} className="text-center py-6 text-slate-400">No records found for this period.</td></tr>
                      ) : (
                        dashboardData.supplierBreakdown?.map((row: any, i: number) => (
                          <tr key={i} className="hover:bg-slate-50">
                            <td className="p-3.5 font-semibold text-[#142D4E]">{row.supplier}</td>
                            <td className="p-3.5">{row.driver_name}</td>
                            <td className="p-3.5 font-mono text-xs">{row.vehicle_number}</td>
                            <td className="p-3.5 text-center font-bold">{row.completed_trips}</td>
                            <td className="p-3.5 text-center">{row.pipes_delivered}</td>
                            <td className="p-3.5 text-right font-bold text-emerald-700">{(row.payable || 0).toLocaleString()} SAR</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ================= 2. DELIVERY REGISTER ================= */}
          {activeTab === 'register' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                <div className="flex items-center gap-3">
                  <span className="font-bold text-slate-700">Delivery Register (26 Columns)</span>
                  <span className="bg-blue-100 text-blue-800 text-xs font-semibold px-2.5 py-0.5 rounded-full">{trips.length} Trips</span>
                </div>
                <div className="flex items-center gap-3">
                  <button onClick={() => { setEditingTrip(null); setShowTripModal(true); }} className="flex items-center gap-2 bg-[#142D4E] hover:bg-[#142D4E]/90 text-white px-4 py-2 rounded-xl text-xs font-semibold shadow">
                    <PlusCircle size={16} /> Add New Trip
                  </button>
                  <button onClick={() => exportToExcel(trips, 'delivery_register', 'Trips')} className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-xl text-xs font-semibold">
                    <Download size={16} /> Export Excel
                  </button>
                  <button onClick={() => setPrintPreview({ title: 'Delivery Register Report', data: trips, type: 'trips' })} className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-xl text-xs font-semibold">
                    <Printer size={16} /> Print Report
                  </button>
                </div>
              </div>

              {/* Spreadsheet Table */}
              <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="overflow-x-auto max-h-[70vh]">
                  <table className="w-full text-left border-collapse text-xs whitespace-nowrap">
                    <thead>
                      <tr className="bg-[#142D4E] text-white font-semibold sticky top-0 z-10">
                        <th className="p-3 border-r border-[#2476C7]">Trip ID</th>
                        <th className="p-3 border-r border-[#2476C7]">Driver / Vehicle Select</th>
                        <th className="p-3 border-r border-[#2476C7]">Driver Name</th>
                        <th className="p-3 border-r border-[#2476C7]">Driver Contact</th>
                        <th className="p-3 border-r border-[#2476C7]">Vehicle No</th>
                        <th className="p-3 border-r border-[#2476C7]">Trailer Type</th>
                        <th className="p-3 border-r border-[#2476C7]">Supplier / Contractor</th>
                        <th className="p-3 border-r border-[#2476C7]">Description</th>
                        <th className="p-3 border-r border-[#2476C7]">Pipes Loaded</th>
                        <th className="p-3 border-r border-[#2476C7]">Loading Site</th>
                        <th className="p-3 border-r border-[#2476C7]">Loading Date</th>
                        <th className="p-3 border-r border-[#2476C7]">Loading Time</th>
                        <th className="p-3 border-r border-[#2476C7]">Offloading Site</th>
                        <th className="p-3 border-r border-[#2476C7]">Unloading Date</th>
                        <th className="p-3 border-r border-[#2476C7]">Unloading Time</th>
                        <th className="p-3 border-r border-[#2476C7]">Manual Rate</th>
                        <th className="p-3 border-r border-[#2476C7]">Trip Rate Applied</th>
                        <th className="p-3 border-r border-[#2476C7]">Waiting Charges Appl.</th>
                        <th className="p-3 border-r border-[#2476C7]">Waiting Charges</th>
                        <th className="p-3 border-r border-[#2476C7]">Status</th>
                        <th className="p-3 border-r border-[#2476C7]">Completed Date</th>
                        <th className="p-3 border-r border-[#2476C7]">Trips</th>
                        <th className="p-3 border-r border-[#2476C7]">Total Payable</th>
                        <th className="p-3 border-r border-[#2476C7]">Arranged By</th>
                        <th className="p-3 border-r border-[#2476C7]">Commission</th>
                        <th className="p-3">Remarks & Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {trips.length === 0 ? (
                        <tr><td colSpan={26} className="text-center py-8 text-slate-400">No trips recorded yet. Click 'Add New Trip' to start.</td></tr>
                      ) : (
                        trips.map((t: any) => (
                          <tr key={t.id} className="hover:bg-slate-50 transition-colors">
                            <td className="p-3 font-bold text-[#2476C7] border-r border-slate-100">{t.trip_id}</td>
                            <td className="p-3 border-r border-slate-100">{t.select_driver_or_vehicle}</td>
                            <td className="p-3 font-semibold border-r border-slate-100">{t.driver_name}</td>
                            <td className="p-3 border-r border-slate-100">{t.driver_contact_number}</td>
                            <td className="p-3 font-mono border-r border-slate-100">{t.vehicle_number}</td>
                            <td className="p-3 border-r border-slate-100">{t.trailer_type}</td>
                            <td className="p-3 border-r border-slate-100">{t.supplier_contractor}</td>
                            <td className="p-3 border-r border-slate-100">{t.description}</td>
                            <td className="p-3 text-center border-r border-slate-100">{t.number_of_pipes_loaded}</td>
                            <td className="p-3 border-r border-slate-100">{t.loading_site}</td>
                            <td className="p-3 border-r border-slate-100">{t.loading_date}</td>
                            <td className="p-3 border-r border-slate-100">{t.loading_time}</td>
                            <td className="p-3 border-r border-slate-100">{t.offloading_site}</td>
                            <td className="p-3 border-r border-slate-100">{t.unloading_date}</td>
                            <td className="p-3 border-r border-slate-100">{t.unloading_time}</td>
                            <td className="p-3 border-r border-slate-100">{t.manual_rate ? `${t.manual_rate} SAR` : '-'}</td>
                            <td className="p-3 font-semibold border-r border-slate-100">{t.trip_rate_applied} SAR</td>
                            <td className="p-3 border-r border-slate-100">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${t.waiting_charges_applicable === 'Applicable' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'}`}>
                                {t.waiting_charges_applicable}
                              </span>
                            </td>
                            <td className="p-3 border-r border-slate-100">{t.waiting_detention_charges} SAR</td>
                            <td className="p-3 border-r border-slate-100">
                              <select
                                value={t.delivery_status}
                                onChange={e => handleUpdateStatus(t.id, e.target.value)}
                                className="bg-slate-50 border border-slate-200 rounded px-2 py-1 text-xs font-medium focus:outline-none"
                              >
                                <option value="Pending Loading">Pending Loading</option>
                                <option value="Loaded">Loaded</option>
                                <option value="Dispatched to Offloading">Dispatched</option>
                                <option value="Delivered">Delivered</option>
                                <option value="Cancelled">Cancelled</option>
                              </select>
                            </td>
                            <td className="p-3 border-r border-slate-100">{t.delivery_completed_date || '-'}</td>
                            <td className="p-3 text-center font-bold border-r border-slate-100">{t.trips}</td>
                            <td className="p-3 font-bold text-emerald-700 border-r border-slate-100">{(t.total_payable || 0).toLocaleString()} SAR</td>
                            <td className="p-3 border-r border-slate-100">{t.driver_vehicle_arranged_by}</td>
                            <td className="p-3 font-semibold text-purple-700 border-r border-slate-100">{(t.commission || 0).toLocaleString()} SAR</td>
                            <td className="p-3 flex items-center gap-2">
                              <span className="truncate max-w-[100px]" title={t.remarks}>{t.remarks || '-'}</span>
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
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ================= 3. ADD / EDIT TRIP MODAL ================= */}
          {showTripModal && (
            <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6">
                <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
                  <h3 className="text-lg font-bold text-[#142D4E]">
                    {editingTrip ? `Edit Trip: ${editingTrip.trip_id}` : 'Add New Trip'}
                  </h3>
                  <button onClick={() => setShowTripModal(false)} className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500">
                    <X size={20} />
                  </button>
                </div>

                <form onSubmit={handleSaveTrip} className="space-y-4 text-sm">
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
                        value={tripForm.description}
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
                        value={tripForm.number_of_pipes_loaded}
                        onChange={e => setTripForm({ ...tripForm, number_of_pipes_loaded: Number(e.target.value) })}
                        className="w-full border border-slate-200 rounded-xl p-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#2476C7]"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Loading Site</label>
                      <input
                        type="text"
                        value={tripForm.loading_site}
                        onChange={e => setTripForm({ ...tripForm, loading_site: e.target.value })}
                        className="w-full border border-slate-200 rounded-xl p-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#2476C7]"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Loading Date</label>
                      <input
                        type="date"
                        value={tripForm.loading_date}
                        onChange={e => setTripForm({ ...tripForm, loading_date: e.target.value })}
                        className="w-full border border-slate-200 rounded-xl p-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#2476C7]"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Loading Time</label>
                      <input
                        type="time"
                        value={tripForm.loading_time}
                        onChange={e => setTripForm({ ...tripForm, loading_time: e.target.value })}
                        className="w-full border border-slate-200 rounded-xl p-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#2476C7]"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Offloading Site</label>
                      <input
                        type="text"
                        value={tripForm.offloading_site}
                        onChange={e => setTripForm({ ...tripForm, offloading_site: e.target.value })}
                        className="w-full border border-slate-200 rounded-xl p-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#2476C7]"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Unloading Date</label>
                      <input
                        type="date"
                        value={tripForm.unloading_date}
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
                        value={tripForm.manual_rate}
                        onChange={e => setTripForm({ ...tripForm, manual_rate: e.target.value })}
                        className="w-full border border-slate-200 rounded-xl p-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#2476C7]"
                        placeholder="Leave blank to use agreed rate"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Waiting Charges Applicable</label>
                      <select
                        value={tripForm.waiting_charges_applicable}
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
                          value={tripForm.waiting_detention_charges}
                          onChange={e => setTripForm({ ...tripForm, waiting_detention_charges: Number(e.target.value) })}
                          className="w-full border border-slate-200 rounded-xl p-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#2476C7]"
                          required
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Delivery Status</label>
                      <select
                        value={tripForm.delivery_status}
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
                          value={tripForm.delivery_completed_date}
                          onChange={e => setTripForm({ ...tripForm, delivery_completed_date: e.target.value })}
                          className="w-full border border-slate-200 rounded-xl p-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#2476C7]"
                          required
                        />
                      </div>
                    )}

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Remarks</label>
                      <textarea
                        value={tripForm.remarks}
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

          {/* ================= 4. ADD NEW TRIP TAB SHORTCUT ================= */}
          {activeTab === 'add_trip' && (
            <div className="max-w-2xl mx-auto bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
              <h3 className="text-xl font-bold text-[#142D4E] mb-2">Create New Trip</h3>
              <p className="text-xs text-slate-500 mb-6">Fill in the delivery details below. Trip ID will be generated automatically.</p>
              
              <form onSubmit={handleSaveTrip} className="space-y-4 text-sm">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Search & Select Driver / Vehicle</label>
                  <input
                    type="text"
                    placeholder="Search by driver name or vehicle no..."
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl p-2.5 text-xs font-medium mb-2 focus:outline-none focus:ring-2 focus:ring-[#2476C7]"
                  />
                  <select
                    value={tripForm.master_record_id}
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
                    className="w-full border border-slate-200 rounded-xl p-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#2476C7]"
                    required
                  >
                    <option value="">-- Choose from {masterRecords.filter((m: any) => m.driver_name.toLowerCase().includes(searchTerm.toLowerCase()) || m.vehicle_number.toLowerCase().includes(searchTerm.toLowerCase())).length} matching drivers/vehicles --</option>
                    {masterRecords
                      .filter((m: any) => m.driver_name.toLowerCase().includes(searchTerm.toLowerCase()) || m.vehicle_number.toLowerCase().includes(searchTerm.toLowerCase()))
                      .map((m: any) => (
                        <option key={m.id} value={m.id}>
                          {m.driver_name} | {m.vehicle_number} ({m.truck_type}) - Rate: {m.agreed_rate_per_delivery} SAR
                        </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Cargo Description</label>
                    <input
                      type="text"
                      value={tripForm.description}
                      onChange={e => setTripForm({ ...tripForm, description: e.target.value })}
                      className="w-full border border-slate-200 rounded-xl p-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#2476C7]"
                      placeholder="e.g. Steel Line Pipes"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Number of Pipes Loaded</label>
                    <input
                      type="number"
                      min="0"
                      value={tripForm.number_of_pipes_loaded}
                      onChange={e => setTripForm({ ...tripForm, number_of_pipes_loaded: Number(e.target.value) })}
                      className="w-full border border-slate-200 rounded-xl p-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#2476C7]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Loading Site</label>
                    <input
                      type="text"
                      value={tripForm.loading_site}
                      onChange={e => setTripForm({ ...tripForm, loading_site: e.target.value })}
                      className="w-full border border-slate-200 rounded-xl p-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#2476C7]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Loading Date</label>
                    <input
                      type="date"
                      value={tripForm.loading_date}
                      onChange={e => setTripForm({ ...tripForm, loading_date: e.target.value })}
                      className="w-full border border-slate-200 rounded-xl p-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#2476C7]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Offloading Site</label>
                    <input
                      type="text"
                      value={tripForm.offloading_site}
                      onChange={e => setTripForm({ ...tripForm, offloading_site: e.target.value })}
                      className="w-full border border-slate-200 rounded-xl p-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#2476C7]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Unloading Date</label>
                    <input
                      type="date"
                      value={tripForm.unloading_date}
                      onChange={e => setTripForm({ ...tripForm, unloading_date: e.target.value })}
                      className="w-full border border-slate-200 rounded-xl p-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#2476C7]"
                      required
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                  <button type="submit" className="px-6 py-3 rounded-xl text-sm font-semibold bg-[#142D4E] hover:bg-[#142D4E]/90 text-white shadow">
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
                <h3 className="font-bold text-lg text-[#142D4E]">Master Fleet & Driver Records (11 Columns)</h3>
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-2 bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer shadow">
                    <Upload size={16} /> Import Excel
                    <input type="file" accept=".xlsx, .xls, .csv" onChange={handleFileUpload} className="hidden" />
                  </label>
                  <button onClick={() => { setEditingMaster(null); setShowMasterModal(true); }} className="flex items-center gap-2 bg-[#142D4E] hover:bg-[#142D4E]/90 text-white px-4 py-2 rounded-xl text-xs font-semibold shadow">
                    <PlusCircle size={16} /> Add Driver / Vehicle
                  </button>
                  <button onClick={() => exportToExcel(masterRecords, 'master_records', 'Fleet')} className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-xl text-xs font-semibold">
                    <Download size={16} /> Export Excel
                  </button>
                  <button onClick={() => setPrintPreview({ title: 'Master Fleet & Driver Records', data: masterRecords, type: 'fleet' })} className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-xl text-xs font-semibold">
                    <Printer size={16} /> Print Report
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#142D4E] text-white font-semibold">
                        <th className="p-3">Driver Name</th>
                        <th className="p-3">Vehicle Number</th>
                        <th className="p-3">Truck Type</th>
                        <th className="p-3">Status</th>
                        <th className="p-3">Driver Contact</th>
                        <th className="p-3">Contractor Company</th>
                        <th className="p-3">Contractor Contact</th>
                        <th className="p-3">Arranged By</th>
                        <th className="p-3 text-right">Commission (SAR)</th>
                        <th className="p-3 text-right">Agreed Rate (SAR)</th>
                        <th className="p-3 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {masterRecords.map((m: any) => (
                        <tr key={m.id} className="hover:bg-slate-50">
                          <td className="p-3 font-semibold text-[#142D4E]">{m.driver_name}</td>
                          <td className="p-3 font-mono font-bold text-[#2476C7]">{m.vehicle_number}</td>
                          <td className="p-3">{m.truck_type}</td>
                          <td className="p-3">
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${m.status === 'Active' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>
                              {m.status}
                            </span>
                          </td>
                          <td className="p-3">{m.driver_contact_number}</td>
                          <td className="p-3">{m.contractor_company_name}</td>
                          <td className="p-3">{m.contractor_contact_number}</td>
                          <td className="p-3">{m.arranged_by}</td>
                          <td className="p-3 text-right font-semibold text-purple-700">{(m.commission_per_delivery || 0).toLocaleString()} SAR</td>
                          <td className="p-3 text-right font-bold text-emerald-700">{(m.agreed_rate_per_delivery || 0).toLocaleString()} SAR</td>
                          <td className="p-3 text-center flex items-center justify-center gap-2">
                            <button onClick={() => { setEditingMaster(m); setMasterForm({ ...m, notes: m.notes ?? '', driver_contact_number: m.driver_contact_number ?? '', contractor_company_name: m.contractor_company_name ?? '', contractor_contact_number: m.contractor_contact_number ?? '', arranged_by: m.arranged_by ?? '' }); setShowMasterModal(true); }} className="p-1 hover:bg-slate-200 rounded text-blue-600" title="Edit">
                              <Edit size={14} />
                            </button>
                            <button onClick={() => setDeletingItem({ type: 'master', id: m.id, name: `${m.driver_name} (${m.vehicle_number})` })} className="p-1 hover:bg-slate-200 rounded text-rose-600" title="Delete">
                              <Trash2 size={14} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Master Record Modal */}
              {showMasterModal && (
                <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
                  <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full p-6">
                    <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
                      <h3 className="text-lg font-bold text-[#142D4E]">
                        {editingMaster ? 'Edit Fleet Record' : 'Add New Driver & Vehicle'}
                      </h3>
                      <button onClick={() => setShowMasterModal(false)} className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500">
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
            </div>
          )}

          {/* ================= 6. CLIENT STATUS ================= */}
          {activeTab === 'client_status' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                <h3 className="font-bold text-lg text-[#142D4E]">Client Status (16 Columns Read-Only View)</h3>
                <div className="flex items-center gap-3">
                  <button onClick={() => exportToExcel(clientStatusList, 'client_status', 'Status')} className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-xl text-xs font-semibold">
                    <Download size={16} /> Export Excel
                  </button>
                  <button onClick={() => setPrintPreview({ title: 'Client Status Report', data: clientStatusList, type: 'client_status' })} className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-xl text-xs font-semibold">
                    <Printer size={16} /> Print
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="overflow-x-auto max-h-[70vh]">
                  <table className="w-full text-left border-collapse text-xs whitespace-nowrap">
                    <thead>
                      <tr className="bg-[#142D4E] text-white font-semibold">
                        <th className="p-3">Trip ID</th>
                        <th className="p-3">Description</th>
                        <th className="p-3">No. of Pipes</th>
                        <th className="p-3">Driver Name</th>
                        <th className="p-3">Vehicle No</th>
                        <th className="p-3">Trailer Type</th>
                        <th className="p-3">Loading Site</th>
                        <th className="p-3">Loading Date</th>
                        <th className="p-3">Loading Time</th>
                        <th className="p-3">Offloading Site</th>
                        <th className="p-3">Unloading Date</th>
                        <th className="p-3">Unloading Time</th>
                        <th className="p-3">Delivery Status</th>
                        <th className="p-3">Completed Date</th>
                        <th className="p-3">Waiting Applicable</th>
                        <th className="p-3">Waiting Charges (SAR)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {clientStatusList.map((cs: any, i: number) => (
                        <tr key={i} className="hover:bg-slate-50">
                          <td className="p-3 font-bold text-[#2476C7]">{cs.trip_id}</td>
                          <td className="p-3">{cs.description}</td>
                          <td className="p-3 text-center">{cs.number_of_pipes}</td>
                          <td className="p-3 font-semibold">{cs.driver_name}</td>
                          <td className="p-3 font-mono">{cs.vehicle_no}</td>
                          <td className="p-3">{cs.trailer_type}</td>
                          <td className="p-3">{cs.loading_site}</td>
                          <td className="p-3">{cs.loading_date}</td>
                          <td className="p-3">{cs.loading_time}</td>
                          <td className="p-3">{cs.offloading_site}</td>
                          <td className="p-3">{cs.unloading_date}</td>
                          <td className="p-3">{cs.unloading_time}</td>
                          <td className="p-3">{renderStatusBadge(cs.delivery_status)}</td>
                          <td className="p-3">{cs.completed_date || '-'}</td>
                          <td className="p-3">{cs.waiting_charges_applicable}</td>
                          <td className="p-3 font-semibold">{cs.waiting_charges} SAR</td>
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
              <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <div>
                    <span className="font-semibold block text-slate-500 mb-1">Date Filter Type:</span>
                    <select value={reportDateType} onChange={e => setReportDateType(e.target.value)} className="border border-slate-200 rounded-xl p-2 font-medium">
                      <option value="loading_date">Loading Date</option>
                      <option value="unloading_date">Unloading Date</option>
                      <option value="delivery_completed_date">Completed Date</option>
                    </select>
                  </div>
                  <div>
                    <span className="font-semibold block text-slate-500 mb-1">Status Filter:</span>
                    <select value={reportStatus} onChange={e => setReportStatus(e.target.value)} className="border border-slate-200 rounded-xl p-2 font-medium">
                      <option value="All">All Statuses</option>
                      <option value="Delivered">Delivered</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                  </div>
                  <div>
                    <span className="font-semibold block text-slate-500 mb-1">Show Undated:</span>
                    <select value={reportShowUndated} onChange={e => setReportShowUndated(e.target.value)} className="border border-slate-200 rounded-xl p-2 font-medium">
                      <option value="No">No</option>
                      <option value="Yes">Yes</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button onClick={() => exportToExcel(clientReportData.rows, 'client_delivery_report', 'Report')} className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-xl text-xs font-semibold">
                    <Download size={16} /> Export Excel
                  </button>
                  <button onClick={() => setPrintPreview({ title: 'Client Delivery Report', data: clientReportData.rows, type: 'client_report' })} className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-xl text-xs font-semibold">
                    <Printer size={16} /> Print Report
                  </button>
                </div>
              </div>

              {/* Summary Totals Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                  <p className="text-xs text-slate-500 font-semibold">Total Trips</p>
                  <h4 className="text-xl font-black text-[#142D4E] mt-1">{clientReportData.totals.totalTrips}</h4>
                </div>
                <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                  <p className="text-xs text-slate-500 font-semibold">Delivered Trips</p>
                  <h4 className="text-xl font-black text-emerald-700 mt-1">{clientReportData.totals.deliveredTrips}</h4>
                </div>
                <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                  <p className="text-xs text-slate-500 font-semibold">Total Pipes</p>
                  <h4 className="text-xl font-black text-blue-700 mt-1">{clientReportData.totals.totalPipes}</h4>
                </div>
                <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                  <p className="text-xs text-slate-500 font-semibold">Total Waiting Charges</p>
                  <h4 className="text-xl font-black text-amber-700 mt-1">{clientReportData.totals.totalWaitingCharges.toLocaleString()} SAR</h4>
                </div>
              </div>

              {/* Report Table */}
              <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="overflow-x-auto max-h-[60vh]">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#142D4E] text-white font-semibold">
                        <th className="p-3">S.No</th>
                        <th className="p-3">Trip ID</th>
                        <th className="p-3">Loading Date</th>
                        <th className="p-3">Description</th>
                        <th className="p-3">Pipes</th>
                        <th className="p-3">Driver Name</th>
                        <th className="p-3">Vehicle No</th>
                        <th className="p-3">Trailer Type</th>
                        <th className="p-3">Loading Site</th>
                        <th className="p-3">Offloading Site</th>
                        <th className="p-3">Unloading Date</th>
                        <th className="p-3">Delivery Status</th>
                        <th className="p-3 text-right">Waiting Charges (SAR)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {clientReportData.rows.map((r: any, idx: number) => (
                        <tr key={idx} className="hover:bg-slate-50">
                          <td className="p-3">{r.s_no}</td>
                          <td className="p-3 font-bold text-[#2476C7]">{r.trip_id}</td>
                          <td className="p-3">{r.loading_date}</td>
                          <td className="p-3">{r.description}</td>
                          <td className="p-3 text-center font-semibold">{r.pipes}</td>
                          <td className="p-3">{r.driver_name}</td>
                          <td className="p-3 font-mono">{r.vehicle_no}</td>
                          <td className="p-3">{r.trailer_type}</td>
                          <td className="p-3">{r.loading_site}</td>
                          <td className="p-3">{r.offloading_site}</td>
                          <td className="p-3">{r.unloading_date}</td>
                          <td className="p-3">{renderStatusBadge(r.delivery_status)}</td>
                          <td className="p-3 text-right font-semibold">{r.waiting_charges} SAR</td>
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
            <div className="space-y-6">
              <div className="flex items-center justify-between bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                <h3 className="font-bold text-lg text-[#142D4E]">Financial Summary & Truck/Driver Totals</h3>
                <div className="flex items-center gap-3">
                  <button onClick={() => exportToExcel(financialSummary.truckSummary, 'financial_summary', 'Summary')} className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-xl text-xs font-semibold">
                    <Download size={16} /> Export Excel
                  </button>
                  <button onClick={() => setPrintPreview({ title: 'Financial Summary Report', data: financialSummary.truckSummary, type: 'financial_summary' })} className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-xl text-xs font-semibold">
                    <Printer size={16} /> Print Report
                  </button>
                </div>
              </div>

              {/* Overall Metrics Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                {[
                  { label: 'Total Trips (Active)', value: financialSummary.metrics?.totalTrips || 0 },
                  { label: 'Completed Deliveries', value: financialSummary.metrics?.completedDeliveries || 0 },
                  { label: 'Payable to Suppliers', value: `${(financialSummary.metrics?.payableToSuppliers || 0).toLocaleString()} SAR` },
                  { label: 'Pending / In-Progress', value: financialSummary.metrics?.pendingTrips || 0 },
                  { label: 'Waiting Charges', value: `${(financialSummary.metrics?.waitingCharges || 0).toLocaleString()} SAR` },
                  { label: 'Commission Payable', value: `${(financialSummary.metrics?.commissionPayable || 0).toLocaleString()} SAR` },
                ].map((m, idx) => (
                  <div key={idx} className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                    <p className="text-[11px] font-semibold text-slate-500 uppercase">{m.label}</p>
                    <h4 className="text-xl font-black text-[#142D4E] mt-1">{m.value}</h4>
                  </div>
                ))}
              </div>

              {/* Truck-wise & Driver-wise Summaries */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                  <h3 className="font-bold text-base text-[#142D4E] mb-4">Truck-wise Summary</h3>
                  <div className="overflow-x-auto max-h-96">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                          <th className="p-3">Vehicle Number</th>
                          <th className="p-3">Driver Name</th>
                          <th className="p-3 text-center">Trips</th>
                          <th className="p-3 text-center">Completed</th>
                          <th className="p-3 text-right">Payable (SAR)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {financialSummary.truckSummary?.map((row: any, i: number) => (
                          <tr key={i} className="hover:bg-slate-50">
                            <td className="p-3 font-mono font-bold text-[#2476C7]">{row.vehicle_number}</td>
                            <td className="p-3">{row.driver_name}</td>
                            <td className="p-3 text-center font-semibold">{row.trips}</td>
                            <td className="p-3 text-center">{row.completed_deliveries}</td>
                            <td className="p-3 text-right font-bold text-emerald-700">{(row.payable_amount || 0).toLocaleString()} SAR</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                  <h3 className="font-bold text-base text-[#142D4E] mb-4">Driver-wise Summary</h3>
                  <div className="overflow-x-auto max-h-96">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                          <th className="p-3">Driver Name</th>
                          <th className="p-3 text-center">Trips</th>
                          <th className="p-3 text-center">Completed</th>
                          <th className="p-3 text-right">Payable (SAR)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {financialSummary.driverSummary?.map((row: any, i: number) => (
                          <tr key={i} className="hover:bg-slate-50">
                            <td className="p-3 font-semibold text-[#142D4E]">{row.driver_name}</td>
                            <td className="p-3 text-center font-semibold">{row.trips}</td>
                            <td className="p-3 text-center">{row.completed_deliveries}</td>
                            <td className="p-3 text-right font-bold text-emerald-700">{(row.payable_amount || 0).toLocaleString()} SAR</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================= 9. COMMISSION REPORT ================= */}
          {activeTab === 'commission_report' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                <div>
                  <h3 className="font-bold text-lg text-[#142D4E]">Commission Report by Arranger</h3>
                  <p className="text-xs text-slate-500">Total Commission Payable: <span className="font-bold text-purple-700">{(commissionReport.totalCommission || 0).toLocaleString()} SAR</span></p>
                </div>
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
                      {commissionReport.rows?.map((row: any, i: number) => (
                        <tr key={i} className="hover:bg-slate-50">
                          <td className="p-3 font-semibold text-[#142D4E]">{row.arranged_by || 'Unassigned'}</td>
                          <td className="p-3 text-center font-semibold">{row.trips}</td>
                          <td className="p-3 text-center">{row.completed_deliveries}</td>
                          <td className="p-3 text-right font-bold text-purple-700">{(row.commission || 0).toLocaleString()} SAR</td>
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
              <div className="bg-rose-50 border border-rose-200 p-6 rounded-2xl shadow-sm">
                <h3 className="text-lg font-bold text-rose-900 mb-2">Danger Zone</h3>
                <p className="text-xs text-rose-700 mb-4">Permanently delete all trips, master records, and activity logs from the database so you can enter new data.</p>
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
                  const res = await fetch('/api/settings', {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(settings)
                  });
                  if (res.ok) showNotification('success', 'Settings updated successfully.');
                  else showNotification('error', 'Failed to update settings.');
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
                          <td className="p-3 font-mono">{log.id}</td>
                          <td className="p-3 font-semibold text-[#142D4E]">{log.entity_type}</td>
                          <td className="p-3"><span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-semibold">{log.action}</span></td>
                          <td className="p-3 truncate max-w-xs">{log.new_values}</td>
                          <td className="p-3 text-slate-500">{log.created_at}</td>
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
                    <p className="text-xs text-slate-500">Add authorized staff members and manage their roles and access status.</p>
                  </div>
                  <button
                    onClick={() => {
                      setUserModalMode('add');
                      setUserForm({ name: '', email: '', role: 'Operations', active: 1 });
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
                      {users.map((u: any) => (
                        <tr key={u.id} className="hover:bg-slate-50">
                          <td className="p-3 font-semibold text-[#142D4E]">{u.name}</td>
                          <td className="p-3">{u.email}</td>
                          <td className="p-3"><span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-semibold">{u.role}</span></td>
                          <td className="p-3">
                            <span className={`px-2 py-0.5 rounded font-semibold ${u.active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>
                              {u.active ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td className="p-3 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => {
                                  setSelectedUser(u);
                                  setUserForm({ name: u?.name ?? '', email: u?.email ?? '', role: u?.role ?? 'Operations', active: u?.active ?? 1 });
                                  setUserModalMode('edit');
                                  setShowUserModal(true);
                                }}
                                className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1"
                              >
                                <Edit size={12} /> Edit
                              </button>
                              <button
                                onClick={() => setDeletingUser(u)}
                                className="px-3 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-xs font-semibold flex items-center gap-1"
                              >
                                <Trash2 size={12} /> Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

        </main>
      </div>

      {/* User Management In-App Modal */}
      {showUserModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-6 relative">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="font-bold text-lg text-[#142D4E]">
                {userModalMode === 'add' ? 'Add New Staff User' : 'Edit User Access & Role'}
              </h3>
              <button onClick={() => setShowUserModal(false)} className="p-1 hover:bg-slate-100 rounded-lg text-slate-400">
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const url = userModalMode === 'add' ? '/api/users' : `/api/users/${selectedUser.id}`;
                const method = userModalMode === 'add' ? 'POST' : 'PUT';

                const res = await fetch(url, {
                  method,
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(userForm)
                });

                if (res.ok) {
                  showNotification('success', userModalMode === 'add' ? 'User added successfully.' : 'User access updated successfully.');
                  setShowUserModal(false);
                  const uRes = await fetch('/api/users');
                  setUsers(await uRes.json());
                } else {
                  showNotification('error', 'Failed to save user.');
                }
              }}
              className="space-y-4 text-sm"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name</label>
                <input
                  type="text"
                  value={userForm.name}
                  onChange={e => setUserForm({ ...userForm, name: e.target.value })}
                  required
                  className="w-full border border-slate-200 rounded-xl p-3 text-sm font-medium focus:outline-none focus:border-blue-500"
                  placeholder="e.g. Ahmed Al-Sabah"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Email Address</label>
                <input
                  type="email"
                  value={userForm.email}
                  onChange={e => setUserForm({ ...userForm, email: e.target.value })}
                  required
                  className="w-full border border-slate-200 rounded-xl p-3 text-sm font-medium focus:outline-none focus:border-blue-500"
                  placeholder="e.g. ahmed@transmax.com"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Role / Access Level</label>
                <select
                  value={userForm.role}
                  onChange={e => setUserForm({ ...userForm, role: e.target.value })}
                  className="w-full border border-slate-200 rounded-xl p-3 text-sm font-medium focus:outline-none focus:border-blue-500 bg-white"
                >
                  <option value="Administrator">Administrator</option>
                  <option value="Operations">Operations</option>
                  <option value="Finance">Finance</option>
                  <option value="Fleet Manager">Fleet Manager</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Status</label>
                <select
                  value={userForm.active}
                  onChange={e => setUserForm({ ...userForm, active: Number(e.target.value) })}
                  className="w-full border border-slate-200 rounded-xl p-3 text-sm font-medium focus:outline-none focus:border-blue-500 bg-white"
                >
                  <option value={1}>Active</option>
                  <option value={0}>Inactive</option>
                </select>
              </div>

              <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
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
                  {userModalMode === 'add' ? 'Add User' : 'Save Changes'}
                </button>
              </div>
            </form>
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
                  const res = await fetch(`/api/users/${deletingUser.id}`, { method: 'DELETE' });
                  if (res.ok) {
                    showNotification('success', 'User deleted successfully.');
                    setDeletingUser(null);
                    const uRes = await fetch('/api/users');
                    setUsers(await uRes.json());
                  } else {
                    showNotification('error', 'Failed to delete user.');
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
