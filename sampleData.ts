import { useState, useMemo } from 'react';
import {
  Download,
  FileSpreadsheet,
  FileText,
  Calendar,
  TrendingUp,
  TrendingDown,
  BarChart3,
  PieChart,
  Filter,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { format, startOfMonth, endOfMonth, parseISO, subMonths } from 'date-fns';
import { fr } from 'date-fns/locale';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
} from 'recharts';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import toast from 'react-hot-toast';

const COLORS = ['#f97316', '#06b6d4', '#10b981', '#8b5cf6', '#ef4444', '#f59e0b'];

export default function Reports() {
  const { invoices, clients, suppliers, stats } = useData();
  const [reportType, setReportType] = useState<'sales' | 'purchases' | 'tva' | 'all'>('all');
  const [dateRange, setDateRange] = useState({
    start: format(subMonths(new Date(), 5), 'yyyy-MM-dd'),
    end: format(new Date(), 'yyyy-MM-dd'),
  });

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('fr-MA', {
      style: 'currency',
      currency: 'MAD',
      minimumFractionDigits: 2,
    }).format(value);
  };

  const filteredInvoices = useMemo(() => {
    return invoices.filter(inv => {
      const invDate = new Date(inv.date);
      const start = new Date(dateRange.start);
      const end = new Date(dateRange.end);
      const matchesDate = invDate >= start && invDate <= end;
      const matchesType = reportType === 'all' ||
        (reportType === 'sales' && inv.type === 'sales') ||
        (reportType === 'purchases' && inv.type === 'purchase');
      return matchesDate && matchesType;
    });
  }, [invoices, dateRange, reportType]);

  const reportStats = useMemo(() => {
    const salesInvoices = filteredInvoices.filter(inv => inv.type === 'sales');
    const purchaseInvoices = filteredInvoices.filter(inv => inv.type === 'purchase');

    return {
      totalSales: salesInvoices.reduce((sum, inv) => sum + inv.totalHT, 0),
      totalPurchases: purchaseInvoices.reduce((sum, inv) => sum + inv.totalHT, 0),
      tvaCollectee: salesInvoices.reduce((sum, inv) => sum + inv.totalTVA, 0),
      tvaDeductible: purchaseInvoices.reduce((sum, inv) => sum + inv.totalTVA, 0),
      salesCount: salesInvoices.length,
      purchaseCount: purchaseInvoices.length,
    };
  }, [filteredInvoices]);

  const clientRevenue = useMemo(() => {
    const clientMap = new Map<string, number>();
    filteredInvoices
      .filter(inv => inv.type === 'sales')
      .forEach(inv => {
        const current = clientMap.get(inv.clientName || '') || 0;
        clientMap.set(inv.clientName || '', current + inv.totalHT);
      });
    return Array.from(clientMap.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
  }, [filteredInvoices]);

  const supplierExpenses = useMemo(() => {
    const supplierMap = new Map<string, number>();
    filteredInvoices
      .filter(inv => inv.type === 'purchase')
      .forEach(inv => {
        const current = supplierMap.get(inv.supplierName || '') || 0;
        supplierMap.set(inv.supplierName || '', current + inv.totalHT);
      });
    return Array.from(supplierMap.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
  }, [filteredInvoices]);

  const exportToExcel = () => {
    const salesData = filteredInvoices
      .filter(inv => inv.type === 'sales')
      .map(inv => ({
        'N° Facture': inv.invoiceNumber,
        'Date': format(new Date(inv.date), 'dd/MM/yyyy'),
        'Client': inv.clientName,
        'Total HT': inv.totalHT,
        'TVA': inv.totalTVA,
        'Total TTC': inv.totalTTC,
        'Statut': inv.status === 'paid' ? 'Payée' : inv.status === 'sent' ? 'Envoyée' : 'Brouillon',
      }));

    const purchaseData = filteredInvoices
      .filter(inv => inv.type === 'purchase')
      .map(inv => ({
        'N° Facture': inv.invoiceNumber,
        'Date': format(new Date(inv.date), 'dd/MM/yyyy'),
        'Fournisseur': inv.supplierName,
        'Total HT': inv.totalHT,
        'TVA': inv.totalTVA,
        'Total TTC': inv.totalTTC,
        'Statut': inv.status === 'paid' ? 'Payée' : 'Reçue',
      }));

    const tvaData = [{
      'TVA Collectée': reportStats.tvaCollectee,
      'TVA Déductible': reportStats.tvaDeductible,
      'TVA à Payer': reportStats.tvaCollectee - reportStats.tvaDeductible,
    }];

    const wb = XLSX.utils.book_new();

    if (reportType === 'all' || reportType === 'sales') {
      const ws1 = XLSX.utils.json_to_sheet(salesData);
      XLSX.utils.book_append_sheet(wb, ws1, 'Ventes');
    }

    if (reportType === 'all' || reportType === 'purchases') {
      const ws2 = XLSX.utils.json_to_sheet(purchaseData);
      XLSX.utils.book_append_sheet(wb, ws2, 'Achats');
    }

    if (reportType === 'all' || reportType === 'tva') {
      const ws3 = XLSX.utils.json_to_sheet(tvaData);
      XLSX.utils.book_append_sheet(wb, ws3, 'TVA');
    }

    XLSX.writeFile(wb, `PLUMAX_Rapport_${format(new Date(), 'yyyy-MM-dd')}.xlsx`);
    toast.success('Rapport Excel exporté avec succès!');
  };

  const exportToPDF = () => {
    const doc = new jsPDF();

    // Header
    doc.setFillColor(249, 115, 22);
    doc.rect(0, 0, 210, 35, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22);
    doc.setFont('helvetica', 'bold');
    doc.text('PLUMAX ENERGIE', 20, 20);

    doc.setFontSize(12);
    doc.text('Rapport Financier', 20, 28);

    // Report info
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`Période: ${format(new Date(dateRange.start), 'dd/MM/yyyy')} - ${format(new Date(dateRange.end), 'dd/MM/yyyy')}`, 20, 45);
    doc.text(`Généré le: ${format(new Date(), 'dd/MM/yyyy HH:mm')}`, 20, 52);

    // Summary
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Résumé', 20, 65);

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    const summaryData = [
      ['Total Ventes HT', formatCurrency(reportStats.totalSales)],
      ['Total Achats HT', formatCurrency(reportStats.totalPurchases)],
      ['Bénéfice Net', formatCurrency(reportStats.totalSales - reportStats.totalPurchases)],
      ['TVA Collectée', formatCurrency(reportStats.tvaCollectee)],
      ['TVA Déductible', formatCurrency(reportStats.tvaDeductible)],
      ['TVA à Payer', formatCurrency(reportStats.tvaCollectee - reportStats.tvaDeductible)],
    ];

    (doc as any).autoTable({
      startY: 70,
      head: [['Description', 'Montant']],
      body: summaryData,
      theme: 'striped',
      headStyles: { fillColor: [249, 115, 22] },
      styles: { fontSize: 10 },
    });

    // Sales invoices
    if (reportType === 'all' || reportType === 'sales') {
      const salesInvoices = filteredInvoices.filter(inv => inv.type === 'sales');
      if (salesInvoices.length > 0) {
        doc.addPage();
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.text('Factures de Vente', 20, 20);

        const salesData = salesInvoices.map(inv => [
          inv.invoiceNumber,
          format(new Date(inv.date), 'dd/MM/yyyy'),
          inv.clientName?.substring(0, 25) || '',
          formatCurrency(inv.totalHT),
          formatCurrency(inv.totalTVA),
          formatCurrency(inv.totalTTC),
        ]);

        (doc as any).autoTable({
          startY: 25,
          head: [['N° Facture', 'Date', 'Client', 'HT', 'TVA', 'TTC']],
          body: salesData,
          theme: 'striped',
          headStyles: { fillColor: [249, 115, 22] },
          styles: { fontSize: 8 },
        });
      }
    }

    // Purchase invoices
    if (reportType === 'all' || reportType === 'purchases') {
      const purchaseInvoices = filteredInvoices.filter(inv => inv.type === 'purchase');
      if (purchaseInvoices.length > 0) {
        doc.addPage();
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.text('Factures d\'Achat', 20, 20);

        const purchaseData = purchaseInvoices.map(inv => [
          inv.invoiceNumber,
          format(new Date(inv.date), 'dd/MM/yyyy'),
          inv.supplierName?.substring(0, 25) || '',
          formatCurrency(inv.totalHT),
          formatCurrency(inv.totalTVA),
          formatCurrency(inv.totalTTC),
        ]);

        (doc as any).autoTable({
          startY: 25,
          head: [['N° Facture', 'Date', 'Fournisseur', 'HT', 'TVA', 'TTC']],
          body: purchaseData,
          theme: 'striped',
          headStyles: { fillColor: [6, 182, 212] },
          styles: { fontSize: 8 },
        });
      }
    }

    doc.save(`PLUMAX_Rapport_${format(new Date(), 'yyyy-MM-dd')}.pdf`);
    toast.success('Rapport PDF exporté avec succès!');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Rapports Financiers</h1>
          <p className="text-slate-400">Analysez et exportez vos données</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={exportToExcel}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-xl hover:bg-emerald-500/30 transition-colors"
          >
            <FileSpreadsheet className="w-5 h-5" />
            Excel
          </button>
          <button
            onClick={exportToPDF}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-xl hover:opacity-90 transition-opacity"
          >
            <FileText className="w-5 h-5" />
            PDF
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-gradient-to-br from-slate-800/50 to-slate-900/50 rounded-2xl border border-slate-700/50 p-6">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <label className="block text-sm font-medium text-slate-400 mb-2">Type de rapport</label>
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value as any)}
              className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700/50 rounded-xl text-white focus:outline-none focus:border-orange-500/50"
            >
              <option value="all">Tous les rapports</option>
              <option value="sales">Ventes uniquement</option>
              <option value="purchases">Achats uniquement</option>
              <option value="tva">Rapport TVA</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-400 mb-2">Date début</label>
            <input
              type="date"
              value={dateRange.start}
              onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))}
              className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700/50 rounded-xl text-white focus:outline-none focus:border-orange-500/50"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-400 mb-2">Date fin</label>
            <input
              type="date"
              value={dateRange.end}
              onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))}
              className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700/50 rounded-xl text-white focus:outline-none focus:border-orange-500/50"
            />
          </div>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-emerald-500/10 rounded-xl border border-emerald-500/30 p-4">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp className="w-5 h-5 text-emerald-400" />
            <span className="text-sm text-slate-400">Ventes HT</span>
          </div>
          <p className="text-xl font-bold text-emerald-400">{formatCurrency(reportStats.totalSales)}</p>
          <p className="text-xs text-slate-500">{reportStats.salesCount} factures</p>
        </div>
        <div className="bg-red-500/10 rounded-xl border border-red-500/30 p-4">
          <div className="flex items-center gap-2 mb-2">
            <TrendingDown className="w-5 h-5 text-red-400" />
            <span className="text-sm text-slate-400">Achats HT</span>
          </div>
          <p className="text-xl font-bold text-red-400">{formatCurrency(reportStats.totalPurchases)}</p>
          <p className="text-xs text-slate-500">{reportStats.purchaseCount} factures</p>
        </div>
        <div className="bg-cyan-500/10 rounded-xl border border-cyan-500/30 p-4">
          <div className="flex items-center gap-2 mb-2">
            <BarChart3 className="w-5 h-5 text-cyan-400" />
            <span className="text-sm text-slate-400">Bénéfice net</span>
          </div>
          <p className="text-xl font-bold text-cyan-400">
            {formatCurrency(reportStats.totalSales - reportStats.totalPurchases)}
          </p>
        </div>
        <div className="bg-orange-500/10 rounded-xl border border-orange-500/30 p-4">
          <div className="flex items-center gap-2 mb-2">
            <PieChart className="w-5 h-5 text-orange-400" />
            <span className="text-sm text-slate-400">TVA à payer</span>
          </div>
          <p className="text-xl font-bold text-orange-400">
            {formatCurrency(reportStats.tvaCollectee - reportStats.tvaDeductible)}
          </p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Clients */}
        <div className="bg-gradient-to-br from-slate-800/50 to-slate-900/50 rounded-2xl border border-slate-700/50 p-6">
          <h3 className="text-lg font-semibold text-white mb-6">Top Clients (CA)</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={clientRevenue} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis type="number" stroke="#94a3b8" fontSize={10} tickFormatter={(v) => `${v / 1000}k`} />
                <YAxis type="category" dataKey="name" stroke="#94a3b8" fontSize={10} width={100} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    border: '1px solid #475569',
                    borderRadius: '12px',
                  }}
                  formatter={(value: number) => [formatCurrency(value), 'CA']}
                />
                <Bar dataKey="value" fill="#10b981" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Suppliers */}
        <div className="bg-gradient-to-br from-slate-800/50 to-slate-900/50 rounded-2xl border border-slate-700/50 p-6">
          <h3 className="text-lg font-semibold text-white mb-6">Top Fournisseurs (Dépenses)</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <RechartsPieChart>
                <Pie
                  data={supplierExpenses}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                  label={({ name, percent }) => `${name.substring(0, 10)}... ${(percent * 100).toFixed(0)}%`}
                >
                  {supplierExpenses.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    border: '1px solid #475569',
                    borderRadius: '12px',
                  }}
                  formatter={(value: number) => [formatCurrency(value), 'Dépenses']}
                />
              </RechartsPieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Invoice List */}
      <div className="bg-gradient-to-br from-slate-800/50 to-slate-900/50 rounded-2xl border border-slate-700/50 overflow-hidden">
        <div className="p-6 border-b border-slate-700/50">
          <h3 className="text-lg font-semibold text-white">Détail des factures</h3>
          <p className="text-sm text-slate-400">{filteredInvoices.length} factures pour la période sélectionnée</p>
        </div>
        <div className="overflow-x-auto max-h-[400px] overflow-y-auto">
          <table className="w-full">
            <thead className="sticky top-0 bg-slate-900">
              <tr className="border-b border-slate-700/50">
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400">N° Facture</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400">Type</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400">Date</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400">Tiers</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-slate-400">HT</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-slate-400">TVA</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-slate-400">TTC</th>
              </tr>
            </thead>
            <tbody>
              {filteredInvoices.map((inv) => (
                <tr key={inv.id} className="border-b border-slate-700/30 hover:bg-slate-800/30">
                  <td className="px-4 py-3 font-medium text-white">{inv.invoiceNumber}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      inv.type === 'sales'
                        ? 'bg-emerald-500/20 text-emerald-400'
                        : 'bg-cyan-500/20 text-cyan-400'
                    }`}>
                      {inv.type === 'sales' ? 'Vente' : 'Achat'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-300">{format(new Date(inv.date), 'dd/MM/yyyy')}</td>
                  <td className="px-4 py-3 text-slate-300">{inv.clientName || inv.supplierName}</td>
                  <td className="px-4 py-3 text-right text-white">{formatCurrency(inv.totalHT)}</td>
                  <td className="px-4 py-3 text-right text-orange-400">{formatCurrency(inv.totalTVA)}</td>
                  <td className="px-4 py-3 text-right font-semibold text-white">{formatCurrency(inv.totalTTC)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
