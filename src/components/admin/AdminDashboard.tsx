import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  LogOut,
  ExternalLink,
  Plus,
  Edit,
  Trash2,
  DollarSign,
  ShoppingBag,
  Layers,
  FileText,
  Settings,
  Check,
  X,
  Search,
  Filter,
  Eye,
  RefreshCw,
  Download,
  Upload,
  AlertCircle,
  Database,
  ArrowRightLeft,
  Clock,
  Printer,
  Mail,
  Send,
  CheckCircle2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { OrderInvoiceModal } from './OrderInvoiceModal';
import { EmailPreviewModal } from './EmailPreviewModal';
import { ServerHealthPanel } from './ServerHealthPanel';
import {
  Product,
  Category,
  Order,
  OrderStatus,
  WebsiteContent,
  ConversionMergeSource,
  AdminAccount,
  EmailNotificationLog,
  EmailServiceStatus,
} from '../../types';
import { StorageService } from '../../services/storage';
import { fetchEmailServiceStatusApi } from '../../services/emailApi';
import { validateEmail } from '../../utils/validation';
import { downloadOrderInvoicePdf } from '../../utils/invoicePdf';
import {
  computeTaxBreakdown,
  formatTaxRateLabel,
  normalizeTaxRatePercent,
  resolveOrderTaxRate,
  validateTaxRateInput,
} from '../../utils/tax';
import { useTaxCalculation } from '../../hooks/useTaxCalculation';
import {
  getSupabaseConfig,
  saveSupabaseConfig,
  isSupabaseConfigured,
  testSupabaseConnection,
  syncCatalogToSupabase,
  syncAdminToSupabase,
  deleteAdminFromSupabase,
} from '../../services/supabase';

export const AdminDashboard: React.FC = () => {
  const {
    currentUser,
    logoutAdmin,
    navigate,
    products,
    categories,
    orders,
    conversionLogs,
    emailLogs,
    sendingEmailOrderIds,
    isSendingTestEmail,
    isSendingHelloWorld,
    content,
    saveProduct,
    deleteProduct,
    saveCategory,
    deleteCategory,
    updateOrderStatus,
    resendOrderConfirmationEmail,
    sendTestConfirmationEmail,
    sendHelloWorldEmail,
    clearEmailLogs,
    saveContent,
    refreshData,
    addToast,
  } = useApp();

  const { taxRateLabel: activeTaxRateLabel, calculateForOrder } = useTaxCalculation();

  const [activeTab, setActiveTab] = useState<'overview' | 'products' | 'categories' | 'orders' | 'emails' | 'cms' | 'settings'>('overview');

  // Product Modal State
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);

  // Category Modal State
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);

  // Selected Order Detail Modal, Invoice Preview Modal & Email Preview Modal
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);
  const [previewEmailLog, setPreviewEmailLog] = useState<EmailNotificationLog | null>(null);
  const [isDownloadingOrderPdf, setIsDownloadingOrderPdf] = useState<boolean>(false);

  // Order status filter & search filters
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('all');
  const [productSearch, setProductSearch] = useState<string>('');
  const [conversionSearch, setConversionSearch] = useState<string>('');
  const [emailStatusFilter, setEmailStatusFilter] = useState<'all' | 'sent' | 'preview' | 'failed'>('all');
  const [emailSearch, setEmailSearch] = useState<string>('');
  const [emailServiceStatus, setEmailServiceStatus] = useState<EmailServiceStatus | null>(null);
  const [isLoadingEmailStatus, setIsLoadingEmailStatus] = useState<boolean>(false);
  const [testEmailRecipient, setTestEmailRecipient] = useState<string>(
    () => currentUser?.email || content.contactEmail || ''
  );
  const [testEmailError, setTestEmailError] = useState<string | null>(null);

  const loadEmailServiceStatus = async () => {
    setIsLoadingEmailStatus(true);
    try {
      const status = await fetchEmailServiceStatusApi(content.contactEmail);
      setEmailServiceStatus(status);
    } finally {
      setIsLoadingEmailStatus(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'emails') {
      loadEmailServiceStatus();
    }
  }, [activeTab, content.contactEmail]);

  // Editable CMS State
  const [cmsForm, setCmsForm] = useState<WebsiteContent>({ ...content });
  const [taxRateInput, setTaxRateInput] = useState<string>(() =>
    String(normalizeTaxRatePercent(content.taxRatePercent))
  );
  const [taxRateError, setTaxRateError] = useState<string | null>(null);

  useEffect(() => {
    setCmsForm({ ...content });
    setTaxRateInput(String(normalizeTaxRatePercent(content.taxRatePercent)));
    setTaxRateError(null);
  }, [content]);

  // JSON Import state
  const [importJsonText, setImportJsonText] = useState('');

  // Supabase Configuration State
  const [supabaseUrl, setSupabaseUrl] = useState(() => getSupabaseConfig().url);
  const [supabaseAnonKey, setSupabaseAnonKey] = useState(() => getSupabaseConfig().anonKey);

  // Admin Accounts State
  const [adminAccounts, setAdminAccounts] = useState(() => StorageService.getAdminAccounts());
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminPass, setNewAdminPass] = useState('');
  const [newAdminRole, setNewAdminRole] = useState<'admin' | 'barista'>('admin');
  const [isAddingAdmin, setIsAddingAdmin] = useState(false);
  const [pendingDeleteAdmin, setPendingDeleteAdmin] = useState<AdminAccount | null>(null);
  const [isRevokingAdmin, setIsRevokingAdmin] = useState(false);

  const handleAddAdmin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdminEmail.trim() || !newAdminPass.trim()) return;
    const created = StorageService.addAdminAccount({
      email: newAdminEmail.trim().toLowerCase(),
      name: newAdminName.trim() || 'Café Team Member',
      role: newAdminRole,
      password: newAdminPass.trim(),
    });
    setAdminAccounts(StorageService.getAdminAccounts());
    // Asynchronously push to Supabase admins table
    syncAdminToSupabase(created).catch(console.warn);
    setNewAdminEmail('');
    setNewAdminName('');
    setNewAdminPass('');
    setIsAddingAdmin(false);
    addToast(`Added authorized ${newAdminRole}: ${newAdminEmail}`, 'success');
  };

  const handleDeleteAdmin = (account: AdminAccount) => {
    if (adminAccounts.length <= 1) {
      addToast('Cannot delete the last remaining administrator account.', 'error');
      return;
    }

    const isSelfAccount =
      Boolean(currentUser) &&
      (account.id === currentUser!.id ||
        account.email.trim().toLowerCase() === currentUser!.email.trim().toLowerCase());

    if (isSelfAccount) {
      addToast('You cannot revoke your own currently signed-in administrator account.', 'error');
      return;
    }

    setPendingDeleteAdmin(account);
  };

  const handleConfirmDeleteAdmin = async () => {
    if (!pendingDeleteAdmin || isRevokingAdmin) return;

    setIsRevokingAdmin(true);
    try {
      StorageService.deleteAdminAccount(pendingDeleteAdmin.id);
      setAdminAccounts(StorageService.getAdminAccounts());

      if (isSupabaseConfigured()) {
        const remoteRes = await deleteAdminFromSupabase(
          pendingDeleteAdmin.id,
          pendingDeleteAdmin.email
        );
        if (!remoteRes.success && remoteRes.error) {
          addToast(
            `Removed locally, but Supabase cleanup warned: ${remoteRes.error}`,
            'info'
          );
        } else {
          addToast(`Revoked admin access for ${pendingDeleteAdmin.email}`, 'info');
        }
      } else {
        addToast(`Revoked admin access for ${pendingDeleteAdmin.email}`, 'info');
      }

      setPendingDeleteAdmin(null);
    } finally {
      setIsRevokingAdmin(false);
    }
  };

  const [testResult, setTestResult] = useState<{
    tested: boolean;
    loading: boolean;
    connected: boolean;
    message: string;
    tablesFound?: boolean;
  } | null>(null);

  const handleSaveSupabaseConfig = (e: React.FormEvent) => {
    e.preventDefault();
    saveSupabaseConfig({ url: supabaseUrl.trim(), anonKey: supabaseAnonKey.trim() });
    addToast('Supabase configuration updated', 'success');
  };

  const handleTestConnection = async () => {
    setTestResult({ tested: false, loading: true, connected: false, message: 'Testing Supabase connection...' });
    const res = await testSupabaseConnection(supabaseUrl, supabaseAnonKey);
    setTestResult({
      tested: true,
      loading: false,
      connected: res.connected,
      message: res.message,
      tablesFound: res.tablesFound,
    });
  };

  const [isSyncingCatalog, setIsSyncingCatalog] = useState(false);
  const [syncStatus, setSyncStatus] = useState<{ success: boolean; message: string } | null>(null);

  const handleSyncCatalog = async () => {
    setIsSyncingCatalog(true);
    setSyncStatus(null);
    const result = await syncCatalogToSupabase();
    setIsSyncingCatalog(false);
    if (result.success) {
      setSyncStatus({
        success: true,
        message: `Successfully populated Supabase with ${result.categoriesCount} categories, ${result.productsCount} products, ${result.customersCount} customer accounts, and ${result.adminsCount} admin accounts!`,
      });
      addToast(`Synced ${result.productsCount} products, ${result.customersCount} customers, and ${result.adminsCount} admins to Supabase!`, 'success');

    } else {
      setSyncStatus({
        success: false,
        message: result.error || 'Failed to sync catalog. Ensure tables and RLS are created via src/supabase_schema.sql',
      });
      addToast(result.error ? 'Catalog sync error' : 'Failed to sync catalog to Supabase', 'error');
    }
  };

  // Derived KPI Stats
  const totalRevenue = orders.reduce((sum, o) => (o.orderStatus !== 'cancelled' ? sum + o.totalAmount : sum), 0);
  const activeProductsCount = products.filter((p) => p.isAvailable).length;
  const featuredProductsCount = products.filter((p) => p.isFeatured).length;

  // Filtered Orders
  const filteredOrders = orders.filter((o) => {
    if (orderStatusFilter === 'all') return true;
    return o.orderStatus === orderStatusFilter;
  });

  // Filtered Recent Conversions
  const filteredConversionLogs = conversionLogs.filter((log) => {
    if (!conversionSearch.trim()) return true;
    const q = conversionSearch.trim().toLowerCase();
    return (
      log.customerEmail.toLowerCase().includes(q) ||
      log.customerName.toLowerCase().includes(q) ||
      log.orderId.toLowerCase().includes(q) ||
      log.customerId.toLowerCase().includes(q)
    );
  });

  // Filtered Email Notification Logs
  const filteredEmailLogs = emailLogs.filter((log) => {
    if (emailStatusFilter !== 'all' && log.status !== emailStatusFilter) return false;
    if (!emailSearch.trim()) return true;
    const q = emailSearch.trim().toLowerCase();
    return (
      log.recipientEmail.toLowerCase().includes(q) ||
      log.recipientName.toLowerCase().includes(q) ||
      log.orderId.toLowerCase().includes(q)
    );
  });

  const handleResendConfirmationEmail = async (orderId: string) => {
    const newLog = await resendOrderConfirmationEmail(orderId);
    if (newLog && previewEmailLog && previewEmailLog.orderId === orderId) {
      setPreviewEmailLog(newLog);
    }
    return newLog;
  };

  const handleDownloadOrderPdf = (order: Order) => {
    if (isDownloadingOrderPdf) return;
    setIsDownloadingOrderPdf(true);
    try {
      const taxSummary = calculateForOrder(order);
      const result = downloadOrderInvoicePdf(order, content, { taxSummary });
      addToast(`Downloaded PDF invoice ${result.invoiceNumber}`, 'success');
    } catch (err: any) {
      console.error('Order PDF invoice download error:', err);
      addToast('Could not generate PDF file. Try opening Print Invoice instead.', 'error');
    } finally {
      setIsDownloadingOrderPdf(false);
    }
  };

  const handleSendTestEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateEmail(testEmailRecipient, true);
    if (err) {
      setTestEmailError(err);
      return;
    }
    setTestEmailError(null);
    const log = await sendTestConfirmationEmail(testEmailRecipient);
    if (log) {
      setPreviewEmailLog(log);
    }
  };

  const getConversionSourceLabel = (source: ConversionMergeSource) => {
    switch (source) {
      case 'checkout-conversion':
        return 'Checkout Sign-Up';
      case 'guest-lookup':
        return 'Guest Lookup';
      case 'admin-confirm':
        return 'Admin Confirm';
      case 'member-login':
        return 'Member Sign-In';
      default:
        return 'Post-Reg Sync';
    }
  };

  // Filtered Products
  const filteredProducts = products.filter((p) => {
    if (!productSearch) return true;
    const q = productSearch.toLowerCase();
    return p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q) || p.origin?.toLowerCase().includes(q);
  });

  // Handle Product Save
  const handleSaveProductSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);

    const updatedProduct: Product = {
      id: editingProduct ? editingProduct.id : `prod-${Date.now()}`,
      name: formData.get('name') as string,
      slug: (formData.get('name') as string).toLowerCase().replace(/\s+/g, '-'),
      category: formData.get('category') as string,
      price: parseFloat(formData.get('price') as string) || 0,
      imageUrl: formData.get('imageUrl') as string,
      description: formData.get('description') as string,
      roastLevel: formData.get('roastLevel') as any,
      origin: formData.get('origin') as string,
      tastingNotes: (formData.get('tastingNotes') as string)
        ? (formData.get('tastingNotes') as string).split(',').map((s) => s.trim())
        : [],
      ingredients: (formData.get('ingredients') as string)
        ? (formData.get('ingredients') as string).split(',').map((s) => s.trim())
        : [],
      isFeatured: formData.get('isFeatured') === 'on',
      isAvailable: formData.get('isAvailable') === 'on',
      displayOrder: parseInt(formData.get('displayOrder') as string) || 1,
      badge: (formData.get('badge') as string) || undefined,
    };

    saveProduct(updatedProduct);
    setIsProductModalOpen(false);
    setEditingProduct(null);
  };

  // Handle Category Save
  const handleSaveCategorySubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);

    const updatedCat: Category = {
      id: editingCategory ? editingCategory.id : `cat-${Date.now()}`,
      name: formData.get('name') as string,
      slug: (formData.get('name') as string).toLowerCase().replace(/\s+/g, '-'),
      description: formData.get('description') as string,
      displayOrder: parseInt(formData.get('displayOrder') as string) || 1,
      isActive: formData.get('isActive') === 'on',
    };

    saveCategory(updatedCat);
    setIsCategoryModalOpen(false);
    setEditingCategory(null);
  };

  // Handle CMS Save
  const handleSaveCmsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const taxValidation = validateTaxRateInput(taxRateInput);
    if (!taxValidation.valid || taxValidation.value === undefined) {
      setTaxRateError(taxValidation.error || 'Please enter a valid tax rate between 0% and 100%.');
      addToast(taxValidation.error || 'Please enter a valid tax rate.', 'error');
      return;
    }
    setTaxRateError(null);
    const updatedContent: WebsiteContent = {
      ...cmsForm,
      taxRatePercent: taxValidation.value,
    };
    setCmsForm(updatedContent);
    setTaxRateInput(String(taxValidation.value));
    saveContent(updatedContent);
  };

  // Export JSON Backup
  const handleExportBackup = () => {
    const jsonStr = StorageService.exportDatabaseBackup();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aroma_house_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    addToast('Catalog & Settings exported as JSON', 'success');
  };

  // Import JSON Backup
  const handleImportBackup = () => {
    if (!importJsonText.trim()) return;
    const ok = StorageService.importDatabaseBackup(importJsonText);
    if (ok) {
      refreshData();
      setImportJsonText('');
      addToast('Backup restored successfully', 'success');
    } else {
      addToast('Invalid JSON backup file format', 'error');
    }
  };

  // Reset to Factory Defaults
  const handleResetDefaults = () => {
    if (window.confirm('Reset all catalog and CMS content back to factory default presets?')) {
      StorageService.resetToDefaults();
      refreshData();
      addToast('Reset to factory defaults completed', 'info');
    }
  };

  return (
    <div className="min-h-screen bg-[#180D09] text-[#F5EFE6] flex flex-col text-left">
      {/* Top Header */}
      <header className="glass-nav py-4 px-6 border-b border-[#D6A66A]/20 sticky top-0 z-30 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-[#D6A66A]/20 text-[#D6A66A] border border-[#D6A66A]/30">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-serif text-lg sm:text-xl font-semibold tracking-wide text-[#F5EFE6]">
              Aroma House Management Console
            </h1>
            <p className="text-[11px] text-[#D9C5AE]/70 font-mono">
              Signed in as {currentUser?.email || 'admin@aromahouse.com'} (Master Admin)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('home')}
            className="px-3 py-1.5 glass-card text-xs text-[#D9C5AE] hover:text-[#D6A66A] rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <span>View Public Store</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={logoutAdmin}
            className="px-3 py-1.5 bg-rose-950/60 hover:bg-rose-900 border border-rose-500/30 text-rose-200 text-xs rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      {/* Main Body */}
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 w-full flex-1">
        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 border-b border-[#D6A66A]/15 pb-4 mb-8 overflow-x-auto scrollbar-none font-mono text-xs">
          {[
            { id: 'overview', label: 'Overview', icon: DollarSign },
            { id: 'products', label: `Products (${products.length})`, icon: ShoppingBag },
            { id: 'categories', label: `Categories (${categories.length})`, icon: Layers },
            { id: 'orders', label: `Orders (${orders.length})`, icon: RefreshCw },
            { id: 'emails', label: `Email Logs (${emailLogs.length})`, icon: Mail },
            { id: 'cms', label: 'Website CMS', icon: FileText },
            { id: 'settings', label: 'Backup & Settings', icon: Settings },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-4 py-2 rounded-lg flex items-center gap-2 transition-all shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-[#D6A66A] text-[#180D09] font-bold shadow-md'
                    : 'glass-card text-[#D9C5AE] hover:text-[#F5EFE6] border border-[#D6A66A]/15'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            {/* KPI Cards Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="glass-panel p-5 rounded-2xl border border-[#D6A66A]/20 space-y-2">
                <span className="text-[11px] uppercase font-mono tracking-wider text-[#D9C5AE]/70">
                  Gross Revenue
                </span>
                <div className="font-serif text-3xl font-semibold text-[#D6A66A]">
                  ${totalRevenue.toFixed(2)}
                </div>
                <div className="text-xs text-[#D9C5AE]/60 font-mono">From verified orders</div>
              </div>

              <div className="glass-panel p-5 rounded-2xl border border-[#D6A66A]/20 space-y-2">
                <span className="text-[11px] uppercase font-mono tracking-wider text-[#D9C5AE]/70">
                  Total Orders
                </span>
                <div className="font-serif text-3xl font-semibold text-[#F5EFE6]">
                  {orders.length}
                </div>
                <div className="text-xs text-amber-400 font-mono">
                  {orders.filter((o) => o.orderStatus === 'pending' || o.orderStatus === 'preparing').length} in active preparation
                </div>
              </div>

              <div className="glass-panel p-5 rounded-2xl border border-[#D6A66A]/20 space-y-2">
                <span className="text-[11px] uppercase font-mono tracking-wider text-[#D9C5AE]/70">
                  Active Products
                </span>
                <div className="font-serif text-3xl font-semibold text-[#F5EFE6]">
                  {activeProductsCount} / {products.length}
                </div>
                <div className="text-xs text-[#D9C5AE]/60 font-mono">{featuredProductsCount} on 3D Turntable</div>
              </div>

              <div className="glass-panel p-5 rounded-2xl border border-[#D6A66A]/20 space-y-2">
                <span className="text-[11px] uppercase font-mono tracking-wider text-[#D9C5AE]/70">
                  Menu Categories
                </span>
                <div className="font-serif text-3xl font-semibold text-[#F5EFE6]">
                  {categories.length}
                </div>
                <div className="text-xs text-[#D9C5AE]/60 font-mono">Active departments</div>
              </div>
            </div>

            {/* Server Health & Quick Admin Hello World Test */}
            <ServerHealthPanel
              adminEmail={currentUser?.email || content.contactEmail || ''}
              adminName={currentUser?.name}
              storeContent={content}
              isSendingHelloWorld={isSendingHelloWorld}
              onSendHelloWorld={sendHelloWorldEmail}
              onOpenEmailLogs={() => setActiveTab('emails')}
              onPreviewLog={(log) => setPreviewEmailLog(log)}
            />

            {/* Recent Orders Overview */}
            <div className="glass-panel p-6 rounded-2xl border border-[#D6A66A]/20 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-xl text-[#F5EFE6]">Recent Café Orders</h3>
                <button
                  onClick={() => setActiveTab('orders')}
                  className="text-xs font-mono text-[#D6A66A] hover:underline cursor-pointer"
                >
                  View All Orders →
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="text-[#D9C5AE]/60 uppercase tracking-wider font-mono border-b border-[#D6A66A]/15 pb-2">
                    <tr>
                      <th className="py-2.5 px-3">Order ID</th>
                      <th className="py-2.5 px-3">Customer</th>
                      <th className="py-2.5 px-3">Items</th>
                      <th className="py-2.5 px-3">Type</th>
                      <th className="py-2.5 px-3">Amount</th>
                      <th className="py-2.5 px-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D6A66A]/10 font-mono">
                    {orders.slice(0, 5).map((order) => (
                      <tr key={order.id} className="hover:bg-[#38251D]/30 transition-colors">
                        <td className="py-3 px-3 font-bold text-[#D6A66A]">{order.id}</td>
                        <td className="py-3 px-3 text-[#F5EFE6]">{order.customerName}</td>
                        <td className="py-3 px-3 text-[#D9C5AE]/80">
                          {order.items.reduce((s, i) => s + i.quantity, 0)} items
                        </td>
                        <td className="py-3 px-3 capitalize">{order.deliveryType}</td>
                        <td className="py-3 px-3 font-semibold text-[#F5EFE6] tabular-nums">
                          ${calculateForOrder(order).grandTotal.toFixed(2)}
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`px-2.5 py-1 rounded-md text-[10px] uppercase font-bold ${
                              order.orderStatus === 'completed'
                                ? 'bg-emerald-950 text-emerald-400 border border-emerald-500/30'
                                : order.orderStatus === 'preparing'
                                ? 'bg-amber-950 text-amber-400 border border-amber-500/30'
                                : order.orderStatus === 'confirmed'
                                ? 'bg-blue-950 text-blue-400 border border-blue-500/30'
                                : 'bg-stone-900 text-stone-300 border border-stone-700'
                            }`}
                          >
                            {order.orderStatus}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Recent Conversions Log */}
            <div className="glass-panel p-6 rounded-2xl border border-[#D6A66A]/20 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <ArrowRightLeft className="w-4 h-4 text-[#D6A66A]" />
                    <h3 className="font-serif text-xl text-[#F5EFE6]">Recent Conversions</h3>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-950/80 text-emerald-300 border border-emerald-500/35">
                      {conversionLogs.length} Merged
                    </span>
                  </div>
                  <p className="text-xs text-[#D9C5AE]/70 font-light">
                    Audit log of guest orders automatically merged into registered Member accounts.
                  </p>
                </div>

                {conversionLogs.length > 0 && (
                  <div className="relative w-full sm:w-64">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#D9C5AE]/40" />
                    <input
                      type="text"
                      placeholder="Filter by email or order #..."
                      value={conversionSearch}
                      onChange={(e) => setConversionSearch(e.target.value)}
                      className="w-full text-xs pl-8 pr-3 py-1.5 bg-[#24150F] border border-[#D6A66A]/25 rounded-lg text-[#F5EFE6] placeholder-[#D9C5AE]/40 focus:outline-none focus:border-[#D6A66A]"
                    />
                  </div>
                )}
              </div>

              {filteredConversionLogs.length === 0 ? (
                <div className="p-6 rounded-xl bg-[#180D09]/50 border border-[#D6A66A]/10 text-center space-y-1">
                  <p className="text-xs font-mono text-[#D9C5AE]/70">
                    {conversionLogs.length === 0
                      ? 'No guest-to-member order conversions recorded yet.'
                      : `No conversion entries match "${conversionSearch}".`}
                  </p>
                  <p className="text-[11px] text-[#D9C5AE]/50 font-light">
                    Entries appear here automatically whenever a guest signs up, converts at checkout, or links historical orders.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="text-[#D9C5AE]/60 uppercase tracking-wider font-mono border-b border-[#D6A66A]/15">
                      <tr>
                        <th className="py-2.5 px-3">Merged Order</th>
                        <th className="py-2.5 px-3">Customer Email & Name</th>
                        <th className="py-2.5 px-3">Member Profile ID</th>
                        <th className="py-2.5 px-3">Sync Source</th>
                        <th className="py-2.5 px-3">Amount</th>
                        <th className="py-2.5 px-3 text-right">Converted Timestamp</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#D6A66A]/10 font-mono">
                      {filteredConversionLogs.slice(0, 15).map((log) => {
                        const matchedOrder = orders.find((o) => o.id === log.orderId);
                        return (
                          <tr key={log.id} className="hover:bg-[#38251D]/30 transition-colors">
                            <td className="py-3 px-3">
                              {matchedOrder ? (
                                <button
                                  type="button"
                                  onClick={() => setSelectedOrder(matchedOrder)}
                                  className="font-bold text-[#D6A66A] hover:underline cursor-pointer"
                                >
                                  #{log.orderId}
                                </button>
                              ) : (
                                <span className="font-bold text-[#D6A66A]">#{log.orderId}</span>
                              )}
                            </td>
                            <td className="py-3 px-3">
                              <div className="text-[#F5EFE6] font-semibold">{log.customerEmail}</div>
                              <div className="text-[10px] text-[#D9C5AE]/60">{log.customerName}</div>
                            </td>
                            <td className="py-3 px-3 text-[#D9C5AE]/80 text-[11px]">
                              {log.customerId}
                            </td>
                            <td className="py-3 px-3">
                              <span className="px-2 py-0.5 rounded text-[10px] uppercase font-bold bg-emerald-950/80 text-emerald-300 border border-emerald-500/30">
                                {getConversionSourceLabel(log.source)}
                              </span>
                            </td>
                            <td className="py-3 px-3 font-semibold text-[#F5EFE6]">
                              ${log.orderTotal.toFixed(2)}
                            </td>
                            <td className="py-3 px-3 text-right text-[#D9C5AE]/80 whitespace-nowrap">
                              <span className="inline-flex items-center gap-1.5">
                                <Clock className="w-3 h-3 text-[#D6A66A]/70" />
                                <span>
                                  {new Date(log.convertedAt).toLocaleDateString()} ·{' '}
                                  {new Date(log.convertedAt).toLocaleTimeString([], {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                    second: '2-digit',
                                  })}
                                </span>
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: PRODUCTS CRUD */}
        {activeTab === 'products' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="relative w-full sm:w-72">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#D9C5AE]/40" />
                <input
                  type="text"
                  placeholder="Search products..."
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  className="w-full text-xs pl-9 pr-4 py-2 bg-[#24150F] border border-[#D6A66A]/20 rounded-xl text-[#F5EFE6] focus:outline-none focus:border-[#D6A66A]"
                />
              </div>

              <button
                onClick={() => {
                  setEditingProduct(null);
                  setIsProductModalOpen(true);
                }}
                className="px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#180D09] bg-[#D6A66A] hover:bg-[#c99557] rounded-xl flex items-center gap-2 cursor-pointer shadow-md active:scale-95"
              >
                <Plus className="w-4 h-4" />
                <span>Add New Product</span>
              </button>
            </div>

            {/* Product Table */}
            <div className="glass-panel rounded-2xl border border-[#D6A66A]/20 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#24150F]/80 text-[#D9C5AE]/70 font-mono uppercase tracking-wider border-b border-[#D6A66A]/15">
                    <tr>
                      <th className="py-3 px-4">Item</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4">Origin</th>
                      <th className="py-3 px-4">Price</th>
                      <th className="py-3 px-4">Featured (3D)</th>
                      <th className="py-3 px-4">Available</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D6A66A]/10 font-mono">
                    {filteredProducts.map((p) => (
                      <tr key={p.id} className="hover:bg-[#38251D]/30 transition-colors">
                        <td className="py-3 px-4 flex items-center gap-3">
                          <img
                            src={p.imageUrl}
                            alt={p.name}
                            className="w-10 h-10 rounded-lg object-cover bg-[#24150F] shrink-0"
                          />
                          <div>
                            <span className="font-serif text-sm font-medium text-[#F5EFE6] block">
                              {p.name}
                            </span>
                            {p.roastLevel && (
                              <span className="text-[10px] text-[#D6A66A]">{p.roastLevel} Roast</span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 capitalize text-[#D9C5AE]">{p.category.replace('-', ' ')}</td>
                        <td className="py-3 px-4 text-[#D9C5AE]/80">{p.origin || '—'}</td>
                        <td className="py-3 px-4 font-bold text-[#F5EFE6]">${p.price.toFixed(2)}</td>
                        <td className="py-3 px-4">
                          <button
                            onClick={() => saveProduct({ ...p, isFeatured: !p.isFeatured })}
                            className={`px-2.5 py-1 rounded text-[10px] uppercase font-bold cursor-pointer ${
                              p.isFeatured
                                ? 'bg-[#D6A66A]/20 text-[#D6A66A] border border-[#D6A66A]/40'
                                : 'bg-stone-900/60 text-stone-500'
                            }`}
                          >
                            {p.isFeatured ? '★ Featured' : 'Standard'}
                          </button>
                        </td>
                        <td className="py-3 px-4">
                          <button
                            onClick={() => saveProduct({ ...p, isAvailable: !p.isAvailable })}
                            className={`px-2.5 py-1 rounded text-[10px] uppercase font-bold cursor-pointer ${
                              p.isAvailable
                                ? 'bg-emerald-950 text-emerald-400 border border-emerald-500/30'
                                : 'bg-rose-950 text-rose-400 border border-rose-500/30'
                            }`}
                          >
                            {p.isAvailable ? 'In Stock' : 'Sold Out'}
                          </button>
                        </td>
                        <td className="py-3 px-4 text-right space-x-2">
                          <button
                            onClick={() => {
                              setEditingProduct(p);
                              setIsProductModalOpen(true);
                            }}
                            className="p-1.5 glass-card text-[#D9C5AE] hover:text-[#D6A66A] rounded-md transition-colors cursor-pointer"
                            title="Edit Product"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              if (window.confirm(`Delete product "${p.name}"?`)) {
                                deleteProduct(p.id);
                              }
                            }}
                            className="p-1.5 bg-rose-950/60 hover:bg-rose-900 text-rose-300 rounded-md transition-colors cursor-pointer"
                            title="Delete Product"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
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

        {/* TAB 3: CATEGORIES CRUD */}
        {activeTab === 'categories' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <p className="text-xs text-[#D9C5AE] font-light">
                Organize menu categories for public storefront filtering.
              </p>
              <button
                onClick={() => {
                  setEditingCategory(null);
                  setIsCategoryModalOpen(true);
                }}
                className="px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#180D09] bg-[#D6A66A] rounded-xl flex items-center gap-1.5 cursor-pointer shadow-md"
              >
                <Plus className="w-4 h-4" />
                <span>New Category</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className="glass-panel p-5 rounded-2xl border border-[#D6A66A]/20 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] text-[#D6A66A] uppercase tracking-wider">
                        Order #{cat.displayOrder}
                      </span>
                      <span
                        className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded ${
                          cat.isActive ? 'bg-emerald-950 text-emerald-400' : 'bg-stone-900 text-stone-500'
                        }`}
                      >
                        {cat.isActive ? 'Active' : 'Disabled'}
                      </span>
                    </div>
                    <h3 className="font-serif text-lg text-[#F5EFE6] font-medium">{cat.name}</h3>
                    <p className="text-xs text-[#D9C5AE]/80 font-light">{cat.description || 'No description'}</p>
                    <div className="text-[11px] font-mono text-[#D9C5AE]/50">Slug: /{cat.slug}</div>
                  </div>

                  <div className="pt-3 border-t border-[#D6A66A]/10 flex justify-end gap-2">
                    <button
                      onClick={() => {
                        setEditingCategory(cat);
                        setIsCategoryModalOpen(true);
                      }}
                      className="px-2.5 py-1 glass-card text-xs text-[#D9C5AE] hover:text-[#D6A66A] rounded-md transition-colors"
                    >
                      Edit
                    </button>
                    {cat.slug !== 'all' && (
                      <button
                        onClick={() => {
                          if (window.confirm(`Delete category "${cat.name}"?`)) {
                            deleteCategory(cat.id);
                          }
                        }}
                        className="px-2.5 py-1 bg-rose-950/60 hover:bg-rose-900 text-rose-300 text-xs rounded-md transition-colors"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: ORDERS MANAGEMENT */}
        {activeTab === 'orders' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              {/* Filter Tabs */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1 font-mono text-xs">
                {['all', 'pending', 'confirmed', 'preparing', 'completed', 'cancelled'].map((status) => (
                  <button
                    key={status}
                    onClick={() => setOrderStatusFilter(status)}
                    className={`px-3 py-1.5 rounded-lg uppercase tracking-wider transition-all cursor-pointer ${
                      orderStatusFilter === status
                        ? 'bg-[#D6A66A] text-[#180D09] font-bold'
                        : 'glass-card text-[#D9C5AE] hover:text-[#F5EFE6]'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>

              <span className="text-xs font-mono text-[#D9C5AE]/70">
                Showing {filteredOrders.length} orders
              </span>
            </div>

            {/* Orders Table */}
            <div className="glass-panel rounded-2xl border border-[#D6A66A]/20 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#24150F]/80 text-[#D9C5AE]/70 font-mono uppercase tracking-wider border-b border-[#D6A66A]/15">
                    <tr>
                      <th className="py-3 px-4">Order Reference</th>
                      <th className="py-3 px-4">Customer</th>
                      <th className="py-3 px-4">Contact</th>
                      <th className="py-3 px-4">Type</th>
                      <th className="py-3 px-4">Items</th>
                      <th className="py-3 px-4">Total</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions &amp; Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D6A66A]/10 font-mono">
                    {filteredOrders.map((ord) => (
                      <tr key={ord.id} className="hover:bg-[#38251D]/30 transition-colors">
                        <td className="py-3 px-4">
                          <button
                            onClick={() => setSelectedOrder(ord)}
                            className="font-bold text-[#D6A66A] hover:underline cursor-pointer"
                          >
                            #{ord.id}
                          </button>
                          <div className="text-[10px] text-[#D9C5AE]/50">
                            {new Date(ord.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        </td>
                        <td className="py-3 px-4 font-medium text-[#F5EFE6]">
                          <div className="flex items-center gap-2">
                            <span>{ord.customerName}</span>
                            <span
                              className={`px-1.5 py-0.5 rounded text-[9px] uppercase font-bold border ${
                                ord.customerRole === 'Member' || ord.isGuest === false || Boolean(ord.customerId)
                                  ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500/30'
                                  : 'bg-amber-950/70 text-[#D6A66A] border-[#D6A66A]/30'
                              }`}
                            >
                              {ord.customerRole === 'Member' || ord.isGuest === false || Boolean(ord.customerId)
                                ? 'Member'
                                : 'Guest'}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-[#D9C5AE]/80">
                          <div>{ord.customerPhone}</div>
                          <div className="text-[10px] text-[#D9C5AE]/50">{ord.customerEmail}</div>
                        </td>
                        <td className="py-3 px-4 capitalize">{ord.deliveryType}</td>
                        <td className="py-3 px-4">
                          {ord.items.map((i) => (
                            <div key={i.product.id} className="text-[11px] truncate max-w-[140px]">
                              {i.quantity}× {i.product.name}
                            </div>
                          ))}
                        </td>
                        <td className="py-3 px-4 font-bold text-[#F5EFE6] tabular-nums">
                          ${calculateForOrder(ord).grandTotal.toFixed(2)}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold ${
                              ord.orderStatus === 'completed'
                                ? 'bg-emerald-950 text-emerald-400'
                                : ord.orderStatus === 'preparing'
                                ? 'bg-amber-950 text-amber-400'
                                : ord.orderStatus === 'confirmed'
                                ? 'bg-blue-950 text-blue-400'
                                : ord.orderStatus === 'cancelled'
                                ? 'bg-rose-950 text-rose-400'
                                : 'bg-stone-900 text-stone-300'
                            }`}
                          >
                            {ord.orderStatus}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setInvoiceOrder(ord)}
                              title={`Print Invoice for #${ord.id}`}
                              className="px-2.5 py-1 text-[11px] font-mono text-[#D6A66A] hover:text-[#180D09] bg-[#24150F] hover:bg-[#D6A66A] border border-[#D6A66A]/35 rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
                            >
                              <Printer className="w-3 h-3" />
                              <span>Print Invoice</span>
                            </button>
                            <select
                              value={ord.orderStatus}
                              onChange={(e) => updateOrderStatus(ord.id, e.target.value as OrderStatus)}
                              className="bg-[#24150F] border border-[#D6A66A]/30 text-xs rounded-lg px-2 py-1 text-[#F5EFE6] focus:outline-none focus:border-[#D6A66A] cursor-pointer"
                            >
                              <option value="pending">Pending</option>
                              <option value="confirmed">Confirmed</option>
                              <option value="preparing">Preparing</option>
                              <option value="completed">Completed</option>
                              <option value="cancelled">Cancelled</option>
                            </select>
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

        {/* TAB 5: CONFIRMATION EMAIL NOTIFICATION LOGS */}
        {activeTab === 'emails' && (
          <div className="space-y-6">
            {/* Resend Delivery Readiness & Test Email Verification Panel */}
            <div className="glass-panel p-6 rounded-2xl border border-[#D6A66A]/20 space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="font-serif text-xl text-[#F5EFE6]">
                      Resend Delivery Readiness
                    </h3>

                    {isLoadingEmailStatus && !emailServiceStatus ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[11px] font-mono bg-[#24150F] text-[#D9C5AE] border border-[#D6A66A]/20">
                        <RefreshCw className="w-3 h-3 animate-spin" />
                        <span>Checking Server...</span>
                      </span>
                    ) : emailServiceStatus?.resendConfigured ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[11px] font-mono font-semibold bg-emerald-950/80 text-emerald-300 border border-emerald-500/35 whitespace-nowrap">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Active via Resend</span>
                      </span>
                    ) : emailServiceStatus?.smtpConfigured ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[11px] font-mono font-semibold bg-emerald-950/80 text-emerald-300 border border-emerald-500/35 whitespace-nowrap">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Active via SMTP</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[11px] font-mono font-semibold bg-amber-950/80 text-[#D6A66A] border border-[#D6A66A]/35 whitespace-nowrap">
                        <Eye className="w-3.5 h-3.5" />
                        <span>Preview Mode (Server Key Not Set)</span>
                      </span>
                    )}
                  </div>

                  <p className="text-xs font-mono text-[#D9C5AE]/75">
                    Sender Identity:{' '}
                    <span className="text-[#F5EFE6]">
                      {emailServiceStatus?.fromAddress || `Aroma House Roasters <${content.contactEmail}>`}
                    </span>
                  </p>
                </div>

                {/* Test Confirmation Email Dispatch Form */}
                <form
                  noValidate
                  onSubmit={handleSendTestEmail}
                  className="flex flex-col sm:flex-row items-stretch sm:items-start gap-2.5 w-full lg:w-auto"
                >
                  <div className="flex-1 sm:w-64">
                    <input
                      type="email"
                      value={testEmailRecipient}
                      onChange={(e) => {
                        setTestEmailRecipient(e.target.value);
                        if (testEmailError) setTestEmailError(null);
                      }}
                      placeholder="admin@yourdomain.com"
                      aria-label="Test email recipient address"
                      className={`w-full text-xs px-3.5 py-2 bg-[#24150F] border rounded-xl text-[#F5EFE6] placeholder-[#D9C5AE]/40 focus:outline-none transition-colors ${
                        testEmailError
                          ? 'border-rose-500/80 focus:border-rose-400'
                          : 'border-[#D6A66A]/25 focus:border-[#D6A66A]'
                      }`}
                    />
                    {testEmailError && (
                      <p className="mt-1 text-[11px] font-mono text-rose-400">
                        {testEmailError}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={isSendingTestEmail}
                    className="px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#180D09] bg-[#D6A66A] hover:bg-[#c99557] disabled:opacity-60 rounded-xl transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    {isSendingTestEmail ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                    <span>{isSendingTestEmail ? 'Sending Test...' : 'Send Test Email'}</span>
                  </button>
                </form>
              </div>

              {emailServiceStatus?.warning && (
                <div className="p-3 rounded-xl bg-[#24150F]/80 border border-[#D6A66A]/20 text-xs text-[#D9C5AE]/85 flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-[#D6A66A] shrink-0 mt-0.5" />
                  <span>{emailServiceStatus.warning}</span>
                </div>
              )}
            </div>

            {/* Summary Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="glass-panel p-5 rounded-2xl border border-[#D6A66A]/20 space-y-1.5">
                <span className="text-[11px] uppercase font-mono tracking-wider text-[#D9C5AE]/70">
                  Total Notifications
                </span>
                <div className="font-serif text-3xl font-semibold text-[#F5EFE6] tabular-nums">
                  {emailLogs.length}
                </div>
                <div className="text-xs text-[#D9C5AE]/60 font-mono">
                  Order confirmations recorded
                </div>
              </div>

              <div className="glass-panel p-5 rounded-2xl border border-[#D6A66A]/20 space-y-1.5">
                <span className="text-[11px] uppercase font-mono tracking-wider text-[#D9C5AE]/70">
                  Sent Live
                </span>
                <div className="font-serif text-3xl font-semibold text-emerald-300 tabular-nums">
                  {emailLogs.filter((l) => l.status === 'sent').length}
                </div>
                <div className="text-xs text-[#D9C5AE]/60 font-mono">
                  Dispatched via SMTP / Resend
                </div>
              </div>

              <div className="glass-panel p-5 rounded-2xl border border-[#D6A66A]/20 space-y-1.5">
                <span className="text-[11px] uppercase font-mono tracking-wider text-[#D9C5AE]/70">
                  Preview Captures
                </span>
                <div className="font-serif text-3xl font-semibold text-[#D6A66A] tabular-nums">
                  {emailLogs.filter((l) => l.status === 'preview').length}
                </div>
                <div className="text-xs text-[#D9C5AE]/60 font-mono">
                  Inspectable HTML templates
                </div>
              </div>

              <div className="glass-panel p-5 rounded-2xl border border-[#D6A66A]/20 space-y-1.5">
                <span className="text-[11px] uppercase font-mono tracking-wider text-[#D9C5AE]/70">
                  Failed Attempts
                </span>
                <div className="font-serif text-3xl font-semibold text-rose-300 tabular-nums">
                  {emailLogs.filter((l) => l.status === 'failed').length}
                </div>
                <div className="text-xs text-[#D9C5AE]/60 font-mono">
                  Eligible for manual resend
                </div>
              </div>
            </div>

            {/* Filter & Search Toolbar */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                {(['all', 'sent', 'preview', 'failed'] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setEmailStatusFilter(status)}
                    className={`px-3 py-1.5 rounded-lg uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                      emailStatusFilter === status
                        ? 'bg-[#D6A66A] text-[#180D09] font-bold'
                        : 'glass-card text-[#D9C5AE] hover:text-[#F5EFE6]'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#D9C5AE]/40" />
                  <input
                    type="text"
                    placeholder="Filter by email, name, or order #..."
                    value={emailSearch}
                    onChange={(e) => setEmailSearch(e.target.value)}
                    className="w-full text-xs pl-8 pr-3 py-2 bg-[#24150F] border border-[#D6A66A]/25 rounded-lg text-[#F5EFE6] placeholder-[#D9C5AE]/40 focus:outline-none focus:border-[#D6A66A]"
                  />
                </div>

                {emailLogs.length > 0 && (
                  <button
                    type="button"
                    onClick={clearEmailLogs}
                    className="px-3 py-2 text-xs font-mono text-[#D9C5AE] hover:text-rose-300 glass-card border border-[#D6A66A]/20 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Clear Log
                  </button>
                )}
              </div>
            </div>

            {/* Notification Table / Empty States */}
            {emailLogs.length === 0 ? (
              <div className="glass-panel p-10 rounded-2xl border border-[#D6A66A]/20 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-[#D6A66A]/15 border border-[#D6A66A]/30 text-[#D6A66A] flex items-center justify-center mx-auto">
                  <Mail className="w-5 h-5" />
                </div>
                <h3 className="font-serif text-xl text-[#F5EFE6]">No Confirmation Emails Dispatched Yet</h3>
                <p className="text-xs text-[#D9C5AE]/75 max-w-md mx-auto leading-relaxed">
                  Confirmation emails trigger automatically when an administrator updates an order status to{' '}
                  <span className="text-[#D6A66A] font-semibold">Confirmed</span>, including itemized drinks,{' '}
                  {activeTaxRateLabel} tax, and grand total.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('orders')}
                  className="px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#180D09] bg-[#D6A66A] hover:bg-[#c99557] rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                >
                  Go to Orders Queue
                </button>
              </div>
            ) : filteredEmailLogs.length === 0 ? (
              <div className="glass-panel p-8 rounded-2xl border border-[#D6A66A]/20 text-center space-y-3">
                <p className="text-xs font-mono text-[#D9C5AE]/80">
                  No email notifications match your current filter or search query.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setEmailStatusFilter('all');
                    setEmailSearch('');
                  }}
                  className="px-4 py-2 text-xs font-mono text-[#D6A66A] hover:underline cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="glass-panel rounded-2xl border border-[#D6A66A]/20 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-[#24150F]/80 text-[#D9C5AE]/70 font-mono uppercase tracking-wider border-b border-[#D6A66A]/15">
                      <tr>
                        <th className="py-3 px-4">Order</th>
                        <th className="py-3 px-4">Recipient</th>
                        <th className="py-3 px-4">Trigger &amp; Mode</th>
                        <th className="py-3 px-4 text-right">Order Summary</th>
                        <th className="py-3 px-4">Delivery Status</th>
                        <th className="py-3 px-4">Sent Timestamp</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#D6A66A]/10 font-mono">
                      {filteredEmailLogs.map((log) => {
                        const matchedOrder = orders.find((o) => o.id === log.orderId);
                        const isResendingRow = sendingEmailOrderIds.includes(log.orderId);

                        return (
                          <tr key={log.id} className="hover:bg-[#38251D]/30 transition-colors">
                            <td className="py-3 px-4">
                              {matchedOrder ? (
                                <button
                                  type="button"
                                  onClick={() => setSelectedOrder(matchedOrder)}
                                  className="font-bold text-[#D6A66A] hover:underline cursor-pointer tabular-nums"
                                >
                                  #{log.orderId}
                                </button>
                              ) : (
                                <span className="font-bold text-[#D6A66A] tabular-nums">#{log.orderId}</span>
                              )}
                            </td>

                            <td className="py-3 px-4">
                              <div className="text-[#F5EFE6] font-semibold">{log.recipientName}</div>
                              <div className="text-[11px] text-[#D9C5AE]/70">{log.recipientEmail}</div>
                            </td>

                            <td className="py-3 px-4">
                              <div className="text-[#F5EFE6]">
                                {log.triggerSource === 'auto-confirm'
                                  ? 'Auto on Confirm'
                                  : log.triggerSource === 'test-dispatch'
                                  ? 'Test Email'
                                  : 'Manual Resend'}
                              </div>
                              <div className="text-[10px] uppercase text-[#D9C5AE]/60 truncate max-w-[200px]">
                                Via {log.deliveryMode}
                                {log.providerMessageId ? ` · ${log.providerMessageId}` : ''}
                              </div>
                            </td>

                            <td className="py-3 px-4 text-right tabular-nums">
                              <div className="font-bold text-[#F5EFE6]">${log.grandTotal.toFixed(2)}</div>
                              <div className="text-[10px] text-[#D9C5AE]/60">
                                {log.itemCount} {log.itemCount === 1 ? 'item' : 'items'} · incl.{' '}
                                {formatTaxRateLabel(
                                  resolveOrderTaxRate(
                                    matchedOrder || { taxRatePercent: log.taxRatePercent },
                                    content
                                  )
                                )}{' '}
                                tax
                              </div>
                            </td>

                            <td className="py-3 px-4">
                              {log.status === 'sent' ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] uppercase font-bold bg-emerald-950/80 text-emerald-300 border border-emerald-500/30 whitespace-nowrap">
                                  <CheckCircle2 className="w-3 h-3" />
                                  <span>Sent</span>
                                </span>
                              ) : log.status === 'failed' ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] uppercase font-bold bg-rose-950/80 text-rose-300 border border-rose-500/30 whitespace-nowrap">
                                  <AlertCircle className="w-3 h-3" />
                                  <span>Failed</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] uppercase font-bold bg-amber-950/70 text-[#D6A66A] border border-[#D6A66A]/30 whitespace-nowrap">
                                  <Eye className="w-3 h-3" />
                                  <span>Preview</span>
                                </span>
                              )}
                            </td>

                            <td className="py-3 px-4 text-[11px] text-[#D9C5AE]/75 tabular-nums whitespace-nowrap">
                              {new Date(log.sentAt).toLocaleString(undefined, {
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </td>

                            <td className="py-3 px-4 text-right">
                              <div className="inline-flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => setPreviewEmailLog(log)}
                                  className="px-2.5 py-1 text-[11px] font-mono text-[#D6A66A] hover:text-[#180D09] bg-[#24150F] hover:bg-[#D6A66A] border border-[#D6A66A]/35 rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
                                >
                                  <Eye className="w-3 h-3" />
                                  <span>Preview</span>
                                </button>

                                <button
                                  type="button"
                                  disabled={isResendingRow || !matchedOrder}
                                  onClick={() => handleResendConfirmationEmail(log.orderId)}
                                  title={matchedOrder ? `Resend confirmation email for #${log.orderId}` : 'Order record unavailable'}
                                  className="px-2.5 py-1 text-[11px] font-mono text-[#F5EFE6] hover:text-[#180D09] bg-[#24150F] hover:bg-[#D6A66A] disabled:opacity-50 border border-[#D6A66A]/25 rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
                                >
                                  {isResendingRow ? (
                                    <RefreshCw className="w-3 h-3 animate-spin" />
                                  ) : (
                                    <Send className="w-3 h-3" />
                                  )}
                                  <span>{isResendingRow ? 'Sending' : 'Resend'}</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 6: WEBSITE CMS */}
        {activeTab === 'cms' && (
          <form onSubmit={handleSaveCmsSubmit} className="glass-panel p-6 sm:p-8 rounded-3xl border border-[#D6A66A]/20 space-y-6">
            <div className="flex items-center justify-between border-b border-[#D6A66A]/15 pb-4">
              <div>
                <h3 className="font-serif text-xl sm:text-2xl text-[#F5EFE6]">Live Website Copy & Details</h3>
                <p className="text-xs text-[#D9C5AE]/80 font-light">
                  Changes saved here immediately update the public storefront in real time.
                </p>
              </div>
              <button
                type="submit"
                className="px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#180D09] bg-[#D6A66A] hover:bg-[#c99557] rounded-xl shadow-lg cursor-pointer"
              >
                Save CMS Updates
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Hero Settings */}
              <div className="space-y-4">
                <h4 className="text-xs font-mono uppercase tracking-widest text-[#D6A66A]">
                  Hero Banner Content
                </h4>

                <div>
                  <label className="block text-[11px] font-mono text-[#D9C5AE] mb-1">Hero Heading</label>
                  <input
                    type="text"
                    value={cmsForm.heroHeading}
                    onChange={(e) => setCmsForm({ ...cmsForm, heroHeading: e.target.value })}
                    className="w-full text-xs px-3.5 py-2.5 bg-[#24150F] border border-[#D6A66A]/25 rounded-xl text-[#F5EFE6]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono text-[#D9C5AE] mb-1">Hero Supporting Subtitle</label>
                  <textarea
                    rows={3}
                    value={cmsForm.heroSubheading}
                    onChange={(e) => setCmsForm({ ...cmsForm, heroSubheading: e.target.value })}
                    className="w-full text-xs px-3.5 py-2.5 bg-[#24150F] border border-[#D6A66A]/25 rounded-xl text-[#F5EFE6]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono text-[#D9C5AE] mb-1">Hero Badge Text</label>
                  <input
                    type="text"
                    value={cmsForm.heroBadge}
                    onChange={(e) => setCmsForm({ ...cmsForm, heroBadge: e.target.value })}
                    className="w-full text-xs px-3.5 py-2.5 bg-[#24150F] border border-[#D6A66A]/25 rounded-xl text-[#F5EFE6]"
                  />
                </div>
              </div>

              {/* About & Craft Story */}
              <div className="space-y-4">
                <h4 className="text-xs font-mono uppercase tracking-widest text-[#D6A66A]">
                  Our Story & Philosophy
                </h4>

                <div>
                  <label className="block text-[11px] font-mono text-[#D9C5AE] mb-1">About Section Title</label>
                  <input
                    type="text"
                    value={cmsForm.aboutHeading}
                    onChange={(e) => setCmsForm({ ...cmsForm, aboutHeading: e.target.value })}
                    className="w-full text-xs px-3.5 py-2.5 bg-[#24150F] border border-[#D6A66A]/25 rounded-xl text-[#F5EFE6]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono text-[#D9C5AE] mb-1">About Story Paragraph</label>
                  <textarea
                    rows={4}
                    value={cmsForm.aboutStory}
                    onChange={(e) => setCmsForm({ ...cmsForm, aboutStory: e.target.value })}
                    className="w-full text-xs px-3.5 py-2.5 bg-[#24150F] border border-[#D6A66A]/25 rounded-xl text-[#F5EFE6]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono text-[#D9C5AE] mb-1">Founder's Quote</label>
                  <input
                    type="text"
                    value={cmsForm.aboutQuote}
                    onChange={(e) => setCmsForm({ ...cmsForm, aboutQuote: e.target.value })}
                    className="w-full text-xs px-3.5 py-2.5 bg-[#24150F] border border-[#D6A66A]/25 rounded-xl text-[#F5EFE6]"
                  />
                </div>
              </div>

              {/* Operating Hours & Contact */}
              <div className="space-y-4 md:col-span-2 pt-4 border-t border-[#D6A66A]/15">
                <h4 className="text-xs font-mono uppercase tracking-widest text-[#D6A66A]">
                  Contact & Atelier Hours
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[11px] font-mono text-[#D9C5AE] mb-1">Email</label>
                    <input
                      type="email"
                      value={cmsForm.contactEmail}
                      onChange={(e) => setCmsForm({ ...cmsForm, contactEmail: e.target.value })}
                      className="w-full text-xs px-3.5 py-2 bg-[#24150F] border border-[#D6A66A]/25 rounded-xl text-[#F5EFE6]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono text-[#D9C5AE] mb-1">Phone</label>
                    <input
                      type="text"
                      value={cmsForm.contactPhone}
                      onChange={(e) => setCmsForm({ ...cmsForm, contactPhone: e.target.value })}
                      className="w-full text-xs px-3.5 py-2 bg-[#24150F] border border-[#D6A66A]/25 rounded-xl text-[#F5EFE6]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono text-[#D9C5AE] mb-1">Physical Address</label>
                    <input
                      type="text"
                      value={cmsForm.address}
                      onChange={(e) => setCmsForm({ ...cmsForm, address: e.target.value })}
                      className="w-full text-xs px-3.5 py-2 bg-[#24150F] border border-[#D6A66A]/25 rounded-xl text-[#F5EFE6]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-mono text-[#D9C5AE] mb-1">Weekday Hours</label>
                    <input
                      type="text"
                      value={cmsForm.openingHoursWeekdays}
                      onChange={(e) => setCmsForm({ ...cmsForm, openingHoursWeekdays: e.target.value })}
                      className="w-full text-xs px-3.5 py-2 bg-[#24150F] border border-[#D6A66A]/25 rounded-xl text-[#F5EFE6]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono text-[#D9C5AE] mb-1">Weekend Hours</label>
                    <input
                      type="text"
                      value={cmsForm.openingHoursWeekends}
                      onChange={(e) => setCmsForm({ ...cmsForm, openingHoursWeekends: e.target.value })}
                      className="w-full text-xs px-3.5 py-2 bg-[#24150F] border border-[#D6A66A]/25 rounded-xl text-[#F5EFE6]"
                    />
                  </div>
                </div>
              </div>

              {/* Pricing & Tax Settings */}
              <div className="space-y-4 md:col-span-2 pt-4 border-t border-[#D6A66A]/15">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-mono uppercase tracking-widest text-[#D6A66A]">
                      Pricing &amp; Tax Settings
                    </h4>
                    <p className="text-xs text-[#D9C5AE]/75 font-light mt-0.5">
                      Set the storewide tax percentage used across Cart, Checkout, PDF Invoices, and Order Confirmation Emails.
                    </p>
                  </div>
                </div>

                {(() => {
                  const previewCheck = validateTaxRateInput(taxRateInput);
                  const previewRate =
                    previewCheck.valid && previewCheck.value !== undefined
                      ? previewCheck.value
                      : normalizeTaxRatePercent(cmsForm.taxRatePercent);
                  const sample = computeTaxBreakdown(10, previewRate);

                  return (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                      <div>
                        <label
                          htmlFor="cms-tax-rate-percent"
                          className="block text-[11px] font-mono text-[#D9C5AE] mb-1"
                        >
                          Store Tax Rate (%) — Enter 0 for tax-free pricing
                        </label>
                        <div className="relative">
                          <input
                            id="cms-tax-rate-percent"
                            type="number"
                            min="0"
                            max="100"
                            step="0.01"
                            placeholder="8"
                            value={taxRateInput}
                            onChange={(e) => {
                              const nextVal = e.target.value;
                              setTaxRateInput(nextVal);
                              const check = validateTaxRateInput(nextVal);
                              if (check.valid && check.value !== undefined) {
                                setTaxRateError(null);
                                setCmsForm((prev) => ({ ...prev, taxRatePercent: check.value! }));
                              } else {
                                setTaxRateError(check.error || 'Enter a value between 0 and 100.');
                              }
                            }}
                            aria-invalid={Boolean(taxRateError)}
                            aria-describedby={taxRateError ? 'cms-tax-rate-error' : undefined}
                            className={`w-full text-xs pl-3.5 pr-9 py-2.5 bg-[#24150F] border rounded-xl text-[#F5EFE6] font-mono tabular-nums focus:outline-none transition-colors ${
                              taxRateError
                                ? 'border-rose-500/80 focus:border-rose-400'
                                : 'border-[#D6A66A]/25 focus:border-[#D6A66A]'
                            }`}
                          />
                          <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-mono text-[#D6A66A]">
                            %
                          </span>
                        </div>
                        {taxRateError && (
                          <p
                            id="cms-tax-rate-error"
                            role="alert"
                            className="mt-1.5 text-[11px] font-mono text-rose-400 flex items-center gap-1"
                          >
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>{taxRateError}</span>
                          </p>
                        )}
                      </div>

                      <div className="p-3.5 rounded-xl bg-[#24150F]/70 border border-[#D6A66A]/15 space-y-1.5 font-mono text-xs tabular-nums">
                        <div className="text-[11px] uppercase tracking-wider text-[#D9C5AE]/70">
                          Live Sample Calculation ($10.00 Order)
                        </div>
                        <div className="flex items-center justify-between text-[#D9C5AE]/85">
                          <span>Subtotal</span>
                          <span>${sample.subtotal.toFixed(2)}</span>
                        </div>
                        <div className="flex items-center justify-between text-[#D9C5AE]/85">
                          <span>Tax ({formatTaxRateLabel(sample.taxRatePercent)})</span>
                          <span>${sample.taxAmount.toFixed(2)}</span>
                        </div>
                        <div className="flex items-center justify-between font-bold text-[#F5EFE6] pt-1 border-t border-[#D6A66A]/15">
                          <span>Customer Total (incl. tax)</span>
                          <span className="text-[#D6A66A]">${sample.grandTotal.toFixed(2)}</span>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>

            <div className="pt-4 flex justify-end">
              <button
                type="submit"
                className="px-8 py-3 text-xs font-semibold uppercase tracking-wider text-[#180D09] bg-[#D6A66A] hover:bg-[#c99557] rounded-xl shadow-lg cursor-pointer"
              >
                Save All Changes
              </button>
            </div>
          </form>
        )}

        {/* TAB 6: BACKUP & SETTINGS */}
        {activeTab === 'settings' && (
          <div className="space-y-8 max-w-4xl">
            {/* Server Health & Quick Admin Hello World Test */}
            <ServerHealthPanel
              adminEmail={currentUser?.email || content.contactEmail || ''}
              adminName={currentUser?.name}
              storeContent={content}
              isSendingHelloWorld={isSendingHelloWorld}
              onSendHelloWorld={sendHelloWorldEmail}
              onOpenEmailLogs={() => setActiveTab('emails')}
              onPreviewLog={(log) => setPreviewEmailLog(log)}
            />

            {/* Supabase PostgreSQL Integration Card */}
            <form onSubmit={handleSaveSupabaseConfig} className="glass-panel p-6 rounded-2xl border border-[#D6A66A]/20 space-y-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <Database className="w-5 h-5 text-[#D6A66A]" />
                  <div>
                    <h3 className="font-serif text-lg text-[#F5EFE6]">Supabase PostgreSQL Connection</h3>
                    <p className="text-xs text-[#D9C5AE]/80 font-light">
                      Connect your external Supabase project for cross-device order persistence and real-time order tracking.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`px-2.5 py-1 rounded text-[10px] font-mono uppercase tracking-wider font-bold ${
                      isSupabaseConfigured()
                        ? 'bg-emerald-950 text-emerald-400 border border-emerald-500/40'
                        : 'bg-stone-900 text-[#D9C5AE]/70 border border-[#D6A66A]/20'
                    }`}
                  >
                    {isSupabaseConfigured() ? '● Live Supabase Active' : '○ Standalone Isomorphic Mode'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div>
                  <label className="block text-[11px] font-mono text-[#D9C5AE] mb-1">
                    Supabase Project URL
                  </label>
                  <input
                    type="url"
                    placeholder="https://your-project.supabase.co"
                    value={supabaseUrl}
                    onChange={(e) => setSupabaseUrl(e.target.value)}
                    className="w-full text-xs px-3.5 py-2.5 bg-[#24150F] border border-[#D6A66A]/25 rounded-xl text-[#F5EFE6] font-mono focus:outline-none focus:border-[#D6A66A]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono text-[#D9C5AE] mb-1">
                    Supabase Anon Public API Key
                  </label>
                  <input
                    type="password"
                    placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI..."
                    value={supabaseAnonKey}
                    onChange={(e) => setSupabaseAnonKey(e.target.value)}
                    className="w-full text-xs px-3.5 py-2.5 bg-[#24150F] border border-[#D6A66A]/25 rounded-xl text-[#F5EFE6] font-mono focus:outline-none focus:border-[#D6A66A]"
                  />
                </div>
              </div>

              {/* Real-time Connection Diagnostic Banner */}
              {testResult && (
                <div
                  className={`p-3.5 rounded-xl border text-xs flex items-center justify-between gap-3 ${
                    testResult.loading
                      ? 'bg-[#38251D]/60 border-[#D6A66A]/30 text-[#D9C5AE]'
                      : testResult.connected && testResult.tablesFound
                      ? 'bg-emerald-950/70 border-emerald-500/50 text-emerald-300'
                      : testResult.connected && !testResult.tablesFound
                      ? 'bg-amber-950/70 border-amber-500/50 text-amber-300'
                      : 'bg-rose-950/70 border-rose-500/50 text-rose-300'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Database className={`w-4 h-4 shrink-0 ${testResult.loading ? 'animate-spin text-[#D6A66A]' : ''}`} />
                    <span>{testResult.message}</span>
                  </div>
                  {testResult.connected && testResult.tablesFound && (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 uppercase shrink-0">
                      Live & Verified
                    </span>
                  )}
                </div>
              )}

              {/* Sync Status Banner */}
              {syncStatus && (
                <div
                  className={`p-3.5 rounded-xl border text-xs flex items-center justify-between gap-3 ${
                    syncStatus.success
                      ? 'bg-emerald-950/70 border-emerald-500/50 text-emerald-300'
                      : 'bg-rose-950/70 border-rose-500/50 text-rose-300'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Database className="w-4 h-4 shrink-0 text-[#D6A66A]" />
                    <span>{syncStatus.message}</span>
                  </div>
                  {syncStatus.success && (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 uppercase shrink-0">
                      Catalog Synced
                    </span>
                  )}
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[#D6A66A]/10 text-xs">
                <span className="text-[#D9C5AE]/60 text-[11px]">
                  Schema ready: See <code className="text-[#D6A66A]">src/supabase_schema.sql</code> for copy-paste into Supabase SQL editor.
                </span>

                <div className="flex flex-wrap items-center gap-2 self-end sm:self-auto">
                  <button
                    type="button"
                    onClick={handleTestConnection}
                    className="px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-[#D6A66A] hover:text-[#F5EFE6] bg-[#38251D]/60 hover:bg-[#38251D] border border-[#D6A66A]/30 rounded-xl transition-all cursor-pointer"
                  >
                    Test Connection
                  </button>
                  <button
                    type="button"
                    onClick={handleSyncCatalog}
                    disabled={isSyncingCatalog}
                    className="px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-[#D6A66A] hover:text-[#F5EFE6] bg-[#38251D]/60 hover:bg-[#38251D] border border-[#D6A66A]/30 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isSyncingCatalog ? 'animate-spin text-[#D6A66A]' : ''}`} />
                    <span>{isSyncingCatalog ? 'Syncing...' : 'Sync Catalog to Supabase'}</span>
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#180D09] bg-[#D6A66A] hover:bg-[#c99557] rounded-xl flex items-center gap-1.5 cursor-pointer shadow-md"
                  >
                    <span>Save Keys</span>
                  </button>
                </div>
              </div>
            </form>

            {/* Quick Database Seeder & Instructions Panel */}
            <div className="glass-panel p-6 rounded-2xl border border-[#D6A66A]/20 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Database className="w-4 h-4 text-[#D6A66A]" />
                    <h3 className="font-serif text-base text-[#F5EFE6]">Sync Schema & Dynamic Catalog to Supabase</h3>
                  </div>
                  <p className="text-xs text-[#D9C5AE]/80 font-light">
                    Run the schema script in Supabase SQL Editor first, then sync your dynamic catalog and accounts:
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleSyncCatalog}
                  disabled={isSyncingCatalog}
                  className="px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#180D09] bg-[#D6A66A] hover:bg-[#c99557] rounded-xl flex items-center gap-2 cursor-pointer shadow-md self-start sm:self-auto shrink-0 disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncingCatalog ? 'animate-spin' : ''}`} />
                  <span>{isSyncingCatalog ? 'Syncing...' : '1-Click Sync Catalog Now'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 text-xs">
                <div className="p-3.5 rounded-xl bg-[#24150F]/70 border border-[#D6A66A]/15 space-y-2">
                  <div className="font-semibold text-[#F5EFE6] flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded-full bg-[#D6A66A]/20 text-[#D6A66A] inline-flex items-center justify-center text-[10px] font-mono">1</span>
                    <span>SQL Editor Script (Schema & RLS Setup)</span>
                  </div>
                  <p className="text-[11px] text-[#D9C5AE]/70 leading-relaxed font-light">
                    Open your Supabase Dashboard &rarr; <strong>SQL Editor</strong> &rarr; Run <code className="text-[#D6A66A]">src/supabase_schema.sql</code>. It creates/migrates all tables (<code className="text-[#D6A66A]">admins</code>, <code className="text-[#D6A66A]">customers</code>, <code className="text-[#D6A66A]">profiles</code> with <code className="text-[#D6A66A]">user_row</code>) and RLS policies without hardcoded data.
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-[#24150F]/70 border border-[#D6A66A]/15 space-y-2">
                  <div className="font-semibold text-[#F5EFE6] flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded-full bg-[#D6A66A]/20 text-[#D6A66A] inline-flex items-center justify-center text-[10px] font-mono">2</span>
                    <span>Dynamic API Sync (Immediate)</span>
                  </div>
                  <p className="text-[11px] text-[#D9C5AE]/70 leading-relaxed font-light">
                    Click <strong>1-Click Sync Catalog Now</strong> above to dynamically push your current products, categories, registered customers, and admin accounts into Supabase.
                  </p>
                </div>
              </div>
            </div>


            {/* Authorized Admin Accounts Manager */}
            <div className="glass-panel p-6 rounded-2xl border border-[#D6A66A]/20 space-y-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <ShieldCheck className="w-5 h-5 text-[#D6A66A]" />
                  <div>
                    <h3 className="font-serif text-lg text-[#F5EFE6]">Authorized Administrators & Staff</h3>
                    <p className="text-xs text-[#D9C5AE]/80 font-light">
                      Only accounts listed here are permitted to access the admin dashboard. Customer emails will receive access denied.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsAddingAdmin(!isAddingAdmin)}
                  className="px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-[#180D09] bg-[#D6A66A] hover:bg-[#c99557] rounded-xl flex items-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Admin</span>
                </button>
              </div>

              {/* Add New Admin Form */}
              {isAddingAdmin && (
                <form
                  onSubmit={handleAddAdmin}
                  className="p-4 bg-[#24150F]/70 border border-[#D6A66A]/25 rounded-xl space-y-3 animate-in fade-in duration-200"
                >
                  <span className="block text-xs font-mono uppercase tracking-wider text-[#D6A66A]">
                    Register New Manager / Barista
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="block text-[11px] font-mono text-[#D9C5AE] mb-1">Email Address *</label>
                      <input
                        type="email"
                        required
                        placeholder="e.g. manager@aromahouse.com"
                        value={newAdminEmail}
                        onChange={(e) => setNewAdminEmail(e.target.value)}
                        className="w-full text-xs px-3 py-2 bg-[#180D09] border border-[#D6A66A]/20 rounded-lg text-[#F5EFE6] focus:outline-none focus:border-[#D6A66A]"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-mono text-[#D9C5AE] mb-1">Full Name</label>
                      <input
                        type="text"
                        placeholder="e.g. Liam Sterling"
                        value={newAdminName}
                        onChange={(e) => setNewAdminName(e.target.value)}
                        className="w-full text-xs px-3 py-2 bg-[#180D09] border border-[#D6A66A]/20 rounded-lg text-[#F5EFE6] focus:outline-none focus:border-[#D6A66A]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="block text-[11px] font-mono text-[#D9C5AE] mb-1">Password *</label>
                      <input
                        type="password"
                        required
                        placeholder="Create strong password"
                        value={newAdminPass}
                        onChange={(e) => setNewAdminPass(e.target.value)}
                        className="w-full text-xs px-3 py-2 bg-[#180D09] border border-[#D6A66A]/20 rounded-lg text-[#F5EFE6] focus:outline-none focus:border-[#D6A66A]"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-mono text-[#D9C5AE] mb-1">Role Permission</label>
                      <select
                        value={newAdminRole}
                        onChange={(e) => setNewAdminRole(e.target.value as any)}
                        className="w-full text-xs px-3 py-2 bg-[#180D09] border border-[#D6A66A]/20 rounded-lg text-[#F5EFE6] focus:outline-none focus:border-[#D6A66A] cursor-pointer"
                      >
                        <option value="admin">Admin (Full Access & CMS)</option>
                        <option value="barista">Barista (Orders & Menu only)</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setIsAddingAdmin(false)}
                      className="px-3 py-1.5 text-xs text-[#D9C5AE]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1.5 text-xs font-semibold uppercase text-[#180D09] bg-[#D6A66A] rounded-lg"
                    >
                      Save Authorized User
                    </button>
                  </div>
                </form>
              )}

              {/* Accounts Table */}
              <div className="divide-y divide-[#D6A66A]/10 font-mono text-xs">
                {adminAccounts.map((acc) => (
                  <div key={acc.id} className="py-2.5 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full glass-card border border-[#D6A66A]/30 flex items-center justify-center text-[#D6A66A] text-xs font-bold">
                        {acc.name[0]?.toUpperCase() || 'A'}
                      </div>
                      <div>
                        <span className="text-[#F5EFE6] font-semibold block">{acc.email}</span>
                        <span className="text-[10px] text-[#D9C5AE]/60">{acc.name}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-[#D6A66A]/20 text-[#D6A66A] border border-[#D6A66A]/30">
                        {acc.role}
                      </span>
                      {adminAccounts.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleDeleteAdmin(acc)}
                          className="p-1 text-[#D9C5AE]/50 hover:text-rose-400 cursor-pointer"
                          title={
                            currentUser &&
                            (acc.id === currentUser.id ||
                              acc.email.trim().toLowerCase() === currentUser.email.trim().toLowerCase())
                              ? 'Currently signed-in account cannot be revoked'
                              : 'Revoke Privileges'
                          }
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* JSON Export & Download */}
            <div className="glass-panel p-6 rounded-2xl border border-[#D6A66A]/20 space-y-4">
              <div className="flex items-center gap-3">
                <Download className="w-5 h-5 text-[#D6A66A]" />
                <div>
                  <h3 className="font-serif text-lg text-[#F5EFE6]">Export Database Snapshot</h3>
                  <p className="text-xs text-[#D9C5AE]/80 font-light">
                    Download a standalone JSON file containing all products, categories, orders, and CMS content for backup or migration to Hostinger / Vercel.
                  </p>
                </div>
              </div>

              <button
                onClick={handleExportBackup}
                className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#180D09] bg-[#D6A66A] hover:bg-[#c99557] rounded-xl flex items-center gap-2 cursor-pointer shadow-md"
              >
                <Download className="w-4 h-4" />
                <span>Export JSON Backup</span>
              </button>
            </div>

            {/* JSON Import & Restore */}
            <div className="glass-panel p-6 rounded-2xl border border-[#D6A66A]/20 space-y-4">
              <div className="flex items-center gap-3">
                <Upload className="w-5 h-5 text-[#D6A66A]" />
                <div>
                  <h3 className="font-serif text-lg text-[#F5EFE6]">Import Database Backup</h3>
                  <p className="text-xs text-[#D9C5AE]/80 font-light">
                    Paste previously exported JSON data to restore products, categories, and settings.
                  </p>
                </div>
              </div>

              <textarea
                rows={4}
                placeholder="Paste valid backup JSON here..."
                value={importJsonText}
                onChange={(e) => setImportJsonText(e.target.value)}
                className="w-full text-xs font-mono p-3 bg-[#24150F] border border-[#D6A66A]/25 rounded-xl text-[#F5EFE6] focus:outline-none focus:border-[#D6A66A]"
              />

              <button
                onClick={handleImportBackup}
                disabled={!importJsonText.trim()}
                className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#F5EFE6] bg-[#38251D] hover:bg-[#563426] disabled:opacity-50 rounded-xl flex items-center gap-2 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>Restore Catalog</span>
              </button>
            </div>

            {/* Factory Reset */}
            <div className="glass-panel p-6 rounded-2xl border border-rose-500/25 space-y-4">
              <div className="flex items-center gap-3 text-rose-300">
                <AlertCircle className="w-5 h-5" />
                <div>
                  <h3 className="font-serif text-lg text-rose-200">Reset to Factory Presets</h3>
                  <p className="text-xs text-[#D9C5AE]/80 font-light">
                    Restores the catalog with all 12 initial artisanal coffee items, standard categories, and seed orders.
                  </p>
                </div>
              </div>

              <button
                onClick={handleResetDefaults}
                className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-rose-200 bg-rose-950/60 hover:bg-rose-900 border border-rose-500/30 rounded-xl flex items-center gap-2 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Restore Factory Defaults</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* PRODUCT ADD / EDIT MODAL */}
      {isProductModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in"
          onClick={() => setIsProductModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl glass-panel rounded-3xl p-6 sm:p-8 border border-[#D6A66A]/30 max-h-[90vh] overflow-y-auto space-y-5"
          >
            <div className="flex items-center justify-between border-b border-[#D6A66A]/15 pb-3">
              <h3 className="font-serif text-xl text-[#F5EFE6]">
                {editingProduct ? 'Edit Coffee Offering' : 'Add New Coffee Offering'}
              </h3>
              <button
                onClick={() => setIsProductModalOpen(false)}
                className="p-1.5 text-[#D9C5AE] hover:text-[#D6A66A]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProductSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-mono text-[#D9C5AE] mb-1">Product Name *</label>
                  <input
                    type="text"
                    name="name"
                    required
                    defaultValue={editingProduct?.name || ''}
                    placeholder="e.g. Single Origin Geisha Pour-Over"
                    className="w-full text-xs px-3.5 py-2 bg-[#24150F] border border-[#D6A66A]/25 rounded-xl text-[#F5EFE6]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono text-[#D9C5AE] mb-1">Category *</label>
                  <select
                    name="category"
                    defaultValue={editingProduct?.category || 'hot-coffee'}
                    className="w-full text-xs px-3.5 py-2 bg-[#24150F] border border-[#D6A66A]/25 rounded-xl text-[#F5EFE6]"
                  >
                    {categories.filter((c) => c.slug !== 'all').map((c) => (
                      <option key={c.id} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-mono text-[#D9C5AE] mb-1">Price ($) *</label>
                  <input
                    type="number"
                    step="0.05"
                    name="price"
                    required
                    defaultValue={editingProduct?.price || 5.50}
                    className="w-full text-xs px-3.5 py-2 bg-[#24150F] border border-[#D6A66A]/25 rounded-xl text-[#F5EFE6]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono text-[#D9C5AE] mb-1">Roast Profile</label>
                  <select
                    name="roastLevel"
                    defaultValue={editingProduct?.roastLevel || 'Medium'}
                    className="w-full text-xs px-3.5 py-2 bg-[#24150F] border border-[#D6A66A]/25 rounded-xl text-[#F5EFE6]"
                  >
                    <option value="Light">Light Roast</option>
                    <option value="Medium">Medium Roast</option>
                    <option value="Medium-Dark">Medium-Dark Roast</option>
                    <option value="Dark">Dark Roast</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-mono text-[#D9C5AE] mb-1">Display Order</label>
                  <input
                    type="number"
                    name="displayOrder"
                    defaultValue={editingProduct?.displayOrder || 1}
                    className="w-full text-xs px-3.5 py-2 bg-[#24150F] border border-[#D6A66A]/25 rounded-xl text-[#F5EFE6]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-mono text-[#D9C5AE] mb-1">Origin & Terroir</label>
                <input
                  type="text"
                  name="origin"
                  defaultValue={editingProduct?.origin || 'Guji, Ethiopia (2,100m)'}
                  placeholder="e.g. Huila, Colombia"
                  className="w-full text-xs px-3.5 py-2 bg-[#24150F] border border-[#D6A66A]/25 rounded-xl text-[#F5EFE6]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono text-[#D9C5AE] mb-1">Image URL *</label>
                <input
                  type="url"
                  name="imageUrl"
                  required
                  defaultValue={editingProduct?.imageUrl || 'https://images.unsplash.com/photo-1510707577719-ae7c14805e3a?auto=format&fit=crop&w=800&q=80'}
                  className="w-full text-xs px-3.5 py-2 bg-[#24150F] border border-[#D6A66A]/25 rounded-xl text-[#F5EFE6]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono text-[#D9C5AE] mb-1">Description *</label>
                <textarea
                  name="description"
                  rows={3}
                  required
                  defaultValue={editingProduct?.description || ''}
                  placeholder="Flavor notes, mouthfeel, and extraction characteristics..."
                  className="w-full text-xs px-3.5 py-2 bg-[#24150F] border border-[#D6A66A]/25 rounded-xl text-[#F5EFE6]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-mono text-[#D9C5AE] mb-1">Tasting Notes (comma-separated)</label>
                  <input
                    type="text"
                    name="tastingNotes"
                    defaultValue={editingProduct?.tastingNotes?.join(', ') || 'Honey, Citrus, Bergamot'}
                    className="w-full text-xs px-3.5 py-2 bg-[#24150F] border border-[#D6A66A]/25 rounded-xl text-[#F5EFE6]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono text-[#D9C5AE] mb-1">Badge Tag</label>
                  <input
                    type="text"
                    name="badge"
                    defaultValue={editingProduct?.badge || ''}
                    placeholder="e.g. Atelier Signature, Limited Run"
                    className="w-full text-xs px-3.5 py-2 bg-[#24150F] border border-[#D6A66A]/25 rounded-xl text-[#F5EFE6]"
                  />
                </div>
              </div>

              <div className="flex items-center gap-6 pt-2">
                <label className="flex items-center gap-2 cursor-pointer text-xs">
                  <input
                    type="checkbox"
                    name="isFeatured"
                    defaultChecked={editingProduct ? editingProduct.isFeatured : false}
                    className="rounded border-[#D6A66A] text-[#D6A66A] focus:ring-[#D6A66A]"
                  />
                  <span>Show in 3D Cylindrical Carousel</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer text-xs">
                  <input
                    type="checkbox"
                    name="isAvailable"
                    defaultChecked={editingProduct ? editingProduct.isAvailable : true}
                    className="rounded border-[#D6A66A] text-[#D6A66A] focus:ring-[#D6A66A]"
                  />
                  <span>Available for Order</span>
                </label>
              </div>

              <div className="pt-4 border-t border-[#D6A66A]/15 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsProductModalOpen(false)}
                  className="px-4 py-2 text-xs text-[#D9C5AE] hover:text-[#F5EFE6]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#180D09] bg-[#D6A66A] hover:bg-[#c99557] rounded-xl"
                >
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CATEGORY ADD / EDIT MODAL */}
      {isCategoryModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in"
          onClick={() => setIsCategoryModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md glass-panel rounded-3xl p-6 border border-[#D6A66A]/30 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#D6A66A]/15 pb-3">
              <h3 className="font-serif text-lg text-[#F5EFE6]">
                {editingCategory ? 'Edit Category' : 'Create Category'}
              </h3>
              <button
                onClick={() => setIsCategoryModalOpen(false)}
                className="p-1 text-[#D9C5AE] hover:text-[#D6A66A]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCategorySubmit} className="space-y-4">
              <div>
                <label className="block text-[11px] font-mono text-[#D9C5AE] mb-1">Category Name *</label>
                <input
                  type="text"
                  name="name"
                  required
                  defaultValue={editingCategory?.name || ''}
                  placeholder="e.g. Seasonal Micro-Lots"
                  className="w-full text-xs px-3.5 py-2 bg-[#24150F] border border-[#D6A66A]/25 rounded-xl text-[#F5EFE6]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono text-[#D9C5AE] mb-1">Description</label>
                <input
                  type="text"
                  name="description"
                  defaultValue={editingCategory?.description || ''}
                  className="w-full text-xs px-3.5 py-2 bg-[#24150F] border border-[#D6A66A]/25 rounded-xl text-[#F5EFE6]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono text-[#D9C5AE] mb-1">Display Order</label>
                <input
                  type="number"
                  name="displayOrder"
                  defaultValue={editingCategory?.displayOrder || 1}
                  className="w-full text-xs px-3.5 py-2 bg-[#24150F] border border-[#D6A66A]/25 rounded-xl text-[#F5EFE6]"
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  name="isActive"
                  defaultChecked={editingCategory ? editingCategory.isActive : true}
                  className="rounded border-[#D6A66A] text-[#D6A66A]"
                />
                <span className="text-xs">Category Active</span>
              </div>

              <div className="pt-3 border-t border-[#D6A66A]/15 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsCategoryModalOpen(false)}
                  className="px-4 py-2 text-xs text-[#D9C5AE]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-semibold uppercase text-[#180D09] bg-[#D6A66A] rounded-xl"
                >
                  Save Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ORDER DETAILS MODAL */}
      {(() => {
        const activeSelectedOrder = selectedOrder
          ? orders.find((o) => o.id === selectedOrder.id) || selectedOrder
          : null;
        if (!activeSelectedOrder) return null;
        const isMemberOrder =
          activeSelectedOrder.customerRole === 'Member' ||
          activeSelectedOrder.isGuest === false ||
          Boolean(activeSelectedOrder.customerId);

        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in"
            onClick={() => setSelectedOrder(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg glass-panel rounded-3xl p-6 sm:p-7 border border-[#D6A66A]/30 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-[#D6A66A]/15 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-[#D6A66A] font-bold">Order Details</span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[9px] font-mono uppercase font-bold border ${
                        isMemberOrder
                          ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500/30'
                          : 'bg-amber-950/70 text-[#D6A66A] border-[#D6A66A]/30'
                      }`}
                    >
                      {isMemberOrder ? 'Member' : 'Guest'}
                    </span>
                  </div>
                  <h3 className="font-serif text-xl text-[#F5EFE6]">#{activeSelectedOrder.id}</h3>
                </div>
                <button
                  onClick={() => setSelectedOrder(null)}
                  className="p-1 text-[#D9C5AE] hover:text-[#D6A66A]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3 font-mono text-xs">
                <div className="flex justify-between border-b border-[#D6A66A]/10 pb-2">
                  <span className="text-[#D9C5AE]/70">Customer:</span>
                  <span className="text-[#F5EFE6] font-semibold">{activeSelectedOrder.customerName}</span>
                </div>

                <div className="flex justify-between border-b border-[#D6A66A]/10 pb-2">
                  <span className="text-[#D9C5AE]/70">Phone:</span>
                  <span className="text-[#F5EFE6]">{activeSelectedOrder.customerPhone}</span>
                </div>

                <div className="flex justify-between border-b border-[#D6A66A]/10 pb-2">
                  <span className="text-[#D9C5AE]/70">Email:</span>
                  <span className="text-[#F5EFE6]">{activeSelectedOrder.customerEmail}</span>
                </div>

                <div className="flex justify-between border-b border-[#D6A66A]/10 pb-2">
                  <span className="text-[#D9C5AE]/70">Fulfillment:</span>
                  <span className="capitalize text-[#D6A66A]">{activeSelectedOrder.deliveryType}</span>
                </div>

                {activeSelectedOrder.deliveryAddress && (
                  <div className="flex justify-between border-b border-[#D6A66A]/10 pb-2">
                    <span className="text-[#D9C5AE]/70">Address:</span>
                    <span className="text-[#F5EFE6] max-w-[200px] text-right">
                      {activeSelectedOrder.deliveryAddress}
                    </span>
                  </div>
                )}

                {activeSelectedOrder.specialNotes && (
                  <div className="p-3 bg-[#24150F] rounded-lg border border-[#D6A66A]/20">
                    <span className="block text-[10px] text-[#D6A66A] uppercase">Barista Instructions:</span>
                    <p className="text-xs text-[#D9C5AE] italic mt-0.5">"{activeSelectedOrder.specialNotes}"</p>
                  </div>
                )}

                {/* Items List */}
                <div className="space-y-2 pt-2">
                  <span className="text-[11px] text-[#D6A66A] uppercase">Ordered Items</span>
                  {activeSelectedOrder.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between items-center text-xs">
                      <div>
                        <span className="font-semibold text-[#F5EFE6]">
                          {item.quantity}× {item.product.name}
                        </span>
                        <span className="block text-[10px] text-[#D9C5AE]/60">
                          {item.size || 'Grande'} · {item.temperature || 'Hot'}
                        </span>
                      </div>
                      <span className="font-bold text-[#F5EFE6]">
                        ${(item.product.price * item.quantity).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>

                {(() => {
                  const breakdown = calculateForOrder(activeSelectedOrder);

                  return (
                    <div className="space-y-1.5 pt-3 border-t border-[#D6A66A]/20 tabular-nums">
                      <div className="flex justify-between text-xs text-[#D9C5AE]/80">
                        <span>Items Subtotal:</span>
                        <span>${breakdown.itemsSubtotal.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-xs text-[#D9C5AE]/80">
                        <span>Estimated Tax ({breakdown.taxRateLabel}):</span>
                        <span>${breakdown.taxAmount.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-sm font-bold text-[#F5EFE6] pt-1.5 border-t border-[#D6A66A]/10">
                        <span>Total (incl. tax):</span>
                        <span className="text-[#D6A66A]">${breakdown.grandTotal.toFixed(2)}</span>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {(() => {
                const isSendingEmail = sendingEmailOrderIds.includes(activeSelectedOrder.id);
                const latestOrderEmail = emailLogs.find((l) => l.orderId === activeSelectedOrder.id);

                return (
                  <div className="pt-2 flex flex-wrap items-center justify-end gap-2.5">
                    {latestOrderEmail && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedOrder(null);
                          setPreviewEmailLog(latestOrderEmail);
                        }}
                        className="px-3.5 py-2 text-xs font-mono text-[#D9C5AE] hover:text-[#D6A66A] bg-[#24150F] border border-[#D6A66A]/25 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View Email</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={isSendingEmail}
                      onClick={() => handleResendConfirmationEmail(activeSelectedOrder.id)}
                      className="px-4 py-2 text-xs uppercase font-semibold text-[#D6A66A] hover:text-[#180D09] bg-[#24150F] hover:bg-[#D6A66A] disabled:opacity-60 border border-[#D6A66A]/40 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
                    >
                      {isSendingEmail ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Mail className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {isSendingEmail
                          ? 'Sending...'
                          : latestOrderEmail
                          ? 'Resend Email'
                          : 'Send Email'}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={isDownloadingOrderPdf}
                      onClick={() => handleDownloadOrderPdf(activeSelectedOrder)}
                      className="px-4 py-2 text-xs uppercase font-semibold text-[#D6A66A] hover:text-[#180D09] bg-[#24150F] hover:bg-[#D6A66A] disabled:opacity-60 border border-[#D6A66A]/40 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      {isDownloadingOrderPdf ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Download className="w-3.5 h-3.5" />
                      )}
                      <span>{isDownloadingOrderPdf ? 'Generating PDF...' : 'Download PDF'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedOrder(null);
                        setInvoiceOrder(activeSelectedOrder);
                      }}
                      className="px-4 py-2 text-xs uppercase font-semibold text-[#D6A66A] hover:text-[#180D09] bg-[#24150F] hover:bg-[#D6A66A] border border-[#D6A66A]/40 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Print Invoice</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedOrder(null)}
                      className="px-5 py-2 text-xs uppercase font-semibold text-[#180D09] bg-[#D6A66A] rounded-xl cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Close View
                    </button>
                  </div>
                );
              })()}
            </div>
          </div>
        );
      })()}

      {/* ORDER INVOICE PREVIEW, PRINT & PDF MODAL */}
      <OrderInvoiceModal
        order={invoiceOrder ? orders.find((o) => o.id === invoiceOrder.id) || invoiceOrder : null}
        storeContent={content}
        onClose={() => setInvoiceOrder(null)}
        onNotify={addToast}
      />

      {/* CONFIRMATION EMAIL PREVIEW MODAL */}
      <EmailPreviewModal
        log={previewEmailLog}
        onClose={() => setPreviewEmailLog(null)}
        onResend={handleResendConfirmationEmail}
        isResending={Boolean(previewEmailLog && sendingEmailOrderIds.includes(previewEmailLog.orderId))}
        canResend={Boolean(previewEmailLog && orders.some((o) => o.id === previewEmailLog.orderId))}
      />
      {/* ADMIN ACCOUNT REVOKE CONFIRMATION MODAL */}
      {pendingDeleteAdmin && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => {
            if (!isRevokingAdmin) setPendingDeleteAdmin(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="revoke-admin-dialog-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md glass-panel rounded-3xl p-6 sm:p-7 border border-rose-500/35 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#D6A66A]/15 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-rose-950/80 border border-rose-500/40 flex items-center justify-center text-rose-300 shrink-0">
                  <AlertCircle className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-rose-300 font-bold">
                    Confirm Privilege Revocation
                  </span>
                  <h3 id="revoke-admin-dialog-title" className="font-serif text-xl text-[#F5EFE6]">
                    Revoke Admin Access?
                  </h3>
                </div>
              </div>
              <button
                type="button"
                disabled={isRevokingAdmin}
                onClick={() => setPendingDeleteAdmin(null)}
                className="p-1 text-[#D9C5AE] hover:text-[#D6A66A] cursor-pointer disabled:opacity-50"
                aria-label="Close confirmation dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <p className="text-[#D9C5AE]/90 leading-relaxed font-light">
                This action will permanently remove administrator privileges from this account
                {isSupabaseConfigured() ? ' locally and in Supabase' : ''}. This user will no longer
                be able to sign in to the Management Console.
              </p>

              <div className="p-3.5 rounded-xl bg-[#24150F]/80 border border-[#D6A66A]/20 font-mono space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#F5EFE6] font-semibold truncate">{pendingDeleteAdmin.email}</span>
                  <span className="px-2 py-0.5 rounded text-[10px] uppercase font-bold bg-[#D6A66A]/20 text-[#D6A66A] border border-[#D6A66A]/30 shrink-0">
                    {pendingDeleteAdmin.role}
                  </span>
                </div>
                <div className="text-[11px] text-[#D9C5AE]/70">{pendingDeleteAdmin.name}</div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={isRevokingAdmin}
                onClick={() => setPendingDeleteAdmin(null)}
                className="px-4 py-2 text-xs font-mono text-[#D9C5AE] hover:text-[#F5EFE6] bg-[#24150F] border border-[#D6A66A]/20 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isRevokingAdmin}
                onClick={handleConfirmDeleteAdmin}
                className="px-5 py-2 text-xs uppercase font-semibold tracking-wider text-rose-100 bg-rose-700 hover:bg-rose-600 rounded-xl transition-all shadow-md cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isRevokingAdmin ? 'Revoking...' : 'Revoke Access'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
