import { useState, useMemo } from 'react';
import {
  Plus,
  Search,
  Filter,
  Download,
  Eye,
  Edit2,
  Trash2,
  ShoppingCart,
  CheckCircle,
  Clock,
  AlertCircle,
  X,
  Upload,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { Invoice, InvoiceItem, TVA_RATES } from '../types';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import toast from 'react-hot-toast';

export default function PurchaseInvoices() {
  const { invoices, suppliers, addInvoice, updateInvoice, deleteInvoice } = useData();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [showModal, setShowModal] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
  const [viewingInvoice, setViewingInvoice] = useState<Invoice | null>(null);

  const purchaseInvoices = useMemo(() => {
    return invoices
      .filter(inv => inv.type === 'purchase')
      .filter(inv => {
        const matchesSearch =
          inv.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
          inv.supplierName?.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesStatus = statusFilter === 'all' || inv.status === statusFilter;
        return matchesSearch && matchesStatus;
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [invoices, searchTerm, statusFilter]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('fr-MA', {
      style: 'currency',
      currency: 'MAD',
      minimumFractionDigits: 2,
    }).format(value);
  };

  const getStatusBadge = (status: string) => {
    const styles = {
      paid: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
      sent: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
      draft: 'bg-slate-500/20 text-slate-400 border-slate-500/30',
      overdue: 'bg-red-500/20 text-red-400 border-red-500/30',
      cancelled: 'bg-gray-500/20 text-gray-400 border-gray-500/30',
    };
    const labels = {
      paid: 'Payée',
      sent: 'Reçue',
      draft: 'Brouillon',
      overdue: 'En retard',
      cancelled: 'Annulée',
    };
    return (
      <span className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-full border ${styles[status as keyof typeof styles]}`}>
        {status === 'paid' && <CheckCircle className="w-3 h-3" />}
        {status === 'sent' && <Clock className="w-3 h-3" />}
        {status === 'overdue' && <AlertCircle className="w-3 h-3" />}
        {labels[status as keyof typeof labels]}
      </span>
    );
  };

  const handleDelete = (id: string) => {
    if (confirm('Êtes-vous sûr de vouloir supprimer cette facture?')) {
      deleteInvoice(id);
      toast.success('Facture supprimée');
    }
  };

  const handleStatusChange = (id: string, newStatus: Invoice['status']) => {
    updateInvoice(id, { status: newStatus });
    toast.success('Statut mis à jour');
  };

  const totalTVADeductible = purchaseInvoices
    .filter(inv => inv.status === 'paid')
    .reduce((sum, inv) => sum + inv.totalTVA, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Factures d'achat</h1>
          <p className="text-slate-400">Gérez vos factures fournisseurs</p>
        </div>
        <div className="flex gap-3">
          <button className="flex items-center gap-2 px-4 py-2 border border-cyan-500/50 text-cyan-400 rounded-xl hover:bg-cyan-500/10 transition-colors">
            <Upload className="w-5 h-5" />
            Importer
          </button>
          <button
            onClick={() => {
              setEditingInvoice(null);
              setShowModal(true);
            }}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-cyan-500 to-blue-500 text-white rounded-xl hover:opacity-90 transition-opacity"
          >
            <Plus className="w-5 h-5" />
            Nouvelle facture
          </button>
        </div>
      </div>

      {/* TVA Summary */}
      <div className="bg-gradient-to-r from-cyan-500/10 to-blue-500/10 rounded-2xl border border-cyan-500/30 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-white">TVA Déductible</h3>
            <p className="text-sm text-slate-400">Sur factures payées</p>
          </div>
          <div className="text-right">
            <p className="text-3xl font-bold text-cyan-400">{formatCurrency(totalTVADeductible)}</p>
            <p className="text-sm text-slate-400">Récupérable</p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            placeholder="Rechercher par numéro ou fournisseur..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-slate-800/50 border border-slate-700/50 rounded-xl text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/50"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-5 h-5 text-slate-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-3 bg-slate-800/50 border border-slate-700/50 rounded-xl text-white focus:outline-none focus:border-cyan-500/50"
          >
            <option value="all">Tous les statuts</option>
            <option value="draft">Brouillon</option>
            <option value="sent">Reçue</option>
            <option value="paid">Payée</option>
            <option value="overdue">En retard</option>
          </select>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-800/30 rounded-xl border border-slate-700/30 p-4">
          <p className="text-sm text-slate-400">Total factures</p>
          <p className="text-2xl font-bold text-white">{purchaseInvoices.length}</p>
        </div>
        <div className="bg-emerald-500/10 rounded-xl border border-emerald-500/30 p-4">
          <p className="text-sm text-slate-400">Payées</p>
          <p className="text-2xl font-bold text-emerald-400">
            {purchaseInvoices.filter(i => i.status === 'paid').length}
          </p>
        </div>
        <div className="bg-cyan-500/10 rounded-xl border border-cyan-500/30 p-4">
          <p className="text-sm text-slate-400">En attente</p>
          <p className="text-2xl font-bold text-cyan-400">
            {purchaseInvoices.filter(i => i.status === 'sent').length}
          </p>
        </div>
        <div className="bg-red-500/10 rounded-xl border border-red-500/30 p-4">
          <p className="text-sm text-slate-400">Total dépenses</p>
          <p className="text-xl font-bold text-red-400">
            {formatCurrency(purchaseInvoices.reduce((sum, inv) => sum + inv.totalTTC, 0))}
          </p>
        </div>
      </div>

      {/* Table */}
      <div className="bg-gradient-to-br from-slate-800/50 to-slate-900/50 rounded-2xl border border-slate-700/50 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-700/50">
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Facture
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Fournisseur
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Montant TTC
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  TVA déductible
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Statut
                </th>
                <th className="px-6 py-4 text-right text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/30">
              {purchaseInvoices.map((invoice) => (
                <tr key={invoice.id} className="hover:bg-slate-800/30 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-cyan-500/20 rounded-lg">
                        <ShoppingCart className="w-5 h-5 text-cyan-400" />
                      </div>
                      <span className="font-medium text-white">{invoice.invoiceNumber}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-white">{invoice.supplierName}</p>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-slate-300">{format(new Date(invoice.date), 'dd MMM yyyy', { locale: fr })}</p>
                  </td>
                  <td className="px-6 py-4">
                    <p className="font-semibold text-white">{formatCurrency(invoice.totalTTC)}</p>
                  </td>
                  <td className="px-6 py-4">
                    <p className="font-semibold text-cyan-400">{formatCurrency(invoice.totalTVA)}</p>
                  </td>
                  <td className="px-6 py-4">
                    {getStatusBadge(invoice.status)}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => setViewingInvoice(invoice)}
                        className="p-2 hover:bg-slate-700/50 rounded-lg transition-colors"
                        title="Voir"
                      >
                        <Eye className="w-4 h-4 text-slate-400" />
                      </button>
                      <button
                        onClick={() => {
                          setEditingInvoice(invoice);
                          setShowModal(true);
                        }}
                        className="p-2 hover:bg-slate-700/50 rounded-lg transition-colors"
                        title="Modifier"
                      >
                        <Edit2 className="w-4 h-4 text-slate-400" />
                      </button>
                      <button
                        onClick={() => handleDelete(invoice.id)}
                        className="p-2 hover:bg-red-500/20 rounded-lg transition-colors"
                        title="Supprimer"
                      >
                        <Trash2 className="w-4 h-4 text-red-400" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {purchaseInvoices.length === 0 && (
          <div className="p-12 text-center">
            <ShoppingCart className="w-12 h-12 text-slate-600 mx-auto mb-4" />
            <p className="text-slate-400">Aucune facture d'achat trouvée</p>
          </div>
        )}
      </div>

      {/* View Invoice Modal */}
      {viewingInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-2xl bg-slate-900 rounded-2xl border border-slate-700/50 overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-slate-700/50 bg-gradient-to-r from-cyan-500/10 to-blue-500/10">
              <div>
                <h2 className="text-xl font-bold text-white">Facture {viewingInvoice.invoiceNumber}</h2>
                <p className="text-slate-400">{viewingInvoice.supplierName}</p>
              </div>
              <button
                onClick={() => setViewingInvoice(null)}
                className="p-2 hover:bg-slate-800 rounded-lg"
              >
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div className="p-6 space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-slate-400">Date</p>
                  <p className="text-white">{format(new Date(viewingInvoice.date), 'dd MMMM yyyy', { locale: fr })}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-400">Mode de paiement</p>
                  <p className="text-white">{viewingInvoice.paymentTerms}</p>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-slate-400 mb-3">Articles</h3>
                <div className="space-y-2">
                  {viewingInvoice.items.map((item) => (
                    <div key={item.id} className="flex justify-between p-3 bg-slate-800/50 rounded-lg">
                      <div>
                        <p className="text-white">{item.designation}</p>
                        <p className="text-sm text-slate-400">
                          {item.quantity} x {formatCurrency(item.unitPriceHT)} | TVA {item.tvaRate}%
                        </p>
                      </div>
                      <p className="font-semibold text-white">{formatCurrency(item.totalHT)}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-slate-700/50 pt-4 space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-400">Total HT</span>
                  <span className="text-white">{formatCurrency(viewingInvoice.totalHT)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">TVA déductible</span>
                  <span className="text-cyan-400">{formatCurrency(viewingInvoice.totalTVA)}</span>
                </div>
                <div className="flex justify-between text-lg font-bold">
                  <span className="text-cyan-400">Total TTC</span>
                  <span className="text-cyan-400">{formatCurrency(viewingInvoice.totalTTC)}</span>
                </div>
              </div>

              {viewingInvoice.status !== 'paid' && (
                <button
                  onClick={() => {
                    handleStatusChange(viewingInvoice.id, 'paid');
                    setViewingInvoice(null);
                  }}
                  className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-emerald-500 text-white rounded-xl hover:opacity-90"
                >
                  <CheckCircle className="w-5 h-5" />
                  Marquer comme payée
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Create/Edit Invoice Modal */}
      {showModal && (
        <PurchaseInvoiceModal
          invoice={editingInvoice}
          suppliers={suppliers}
          onClose={() => {
            setShowModal(false);
            setEditingInvoice(null);
          }}
          onSave={(invoice) => {
            if (editingInvoice) {
              updateInvoice(editingInvoice.id, invoice);
              toast.success('Facture mise à jour');
            } else {
              addInvoice(invoice);
              toast.success('Facture ajoutée');
            }
            setShowModal(false);
            setEditingInvoice(null);
          }}
        />
      )}
    </div>
  );
}

interface PurchaseInvoiceModalProps {
  invoice: Invoice | null;
  suppliers: any[];
  onClose: () => void;
  onSave: (invoice: Invoice) => void;
}

function PurchaseInvoiceModal({ invoice, suppliers, onClose, onSave }: PurchaseInvoiceModalProps) {
  const [formData, setFormData] = useState({
    invoiceNumber: invoice?.invoiceNumber || '',
    supplierId: invoice?.supplierId || '',
    date: invoice?.date || new Date().toISOString().split('T')[0],
    dueDate: invoice?.dueDate || new Date().toISOString().split('T')[0],
    paymentTerms: invoice?.paymentTerms || 'Espèces',
    status: invoice?.status || 'sent' as Invoice['status'],
    items: invoice?.items || [
      { id: '1', designation: '', tvaRate: 20, unitPriceHT: 0, quantity: 1, totalHT: 0 },
    ],
  });

  const addItem = () => {
    setFormData(prev => ({
      ...prev,
      items: [
        ...prev.items,
        { id: Date.now().toString(), designation: '', tvaRate: 20, unitPriceHT: 0, quantity: 1, totalHT: 0 },
      ],
    }));
  };

  const removeItem = (index: number) => {
    setFormData(prev => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index),
    }));
  };

  const updateItem = (index: number, field: string, value: any) => {
    setFormData(prev => {
      const newItems = [...prev.items];
      newItems[index] = { ...newItems[index], [field]: value };
      newItems[index].totalHT = newItems[index].unitPriceHT * newItems[index].quantity;
      return { ...prev, items: newItems };
    });
  };

  const totalHT = formData.items.reduce((sum, item) => sum + (item.unitPriceHT * item.quantity), 0);
  const totalTVA = formData.items.reduce((sum, item) => sum + ((item.unitPriceHT * item.quantity) * item.tvaRate / 100), 0);
  const totalTTC = totalHT + totalTVA;

  const handleSubmit = () => {
    const selectedSupplier = suppliers.find(s => s.id === formData.supplierId);
    const newInvoice: Invoice = {
      id: invoice?.id || `inv-p${Date.now()}`,
      invoiceNumber: formData.invoiceNumber || `ACH-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`,
      date: formData.date,
      dueDate: formData.dueDate,
      type: 'purchase',
      supplierId: formData.supplierId,
      supplierName: selectedSupplier?.name || '',
      items: formData.items.map(item => ({
        ...item,
        totalHT: item.unitPriceHT * item.quantity,
      })),
      totalHT,
      totalTVA,
      totalTTC,
      status: formData.status,
      paymentTerms: formData.paymentTerms,
      createdAt: invoice?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    onSave(newInvoice);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
      <div className="w-full max-w-3xl my-8 bg-slate-900 rounded-2xl border border-slate-700/50">
        <div className="flex items-center justify-between p-6 border-b border-slate-700/50">
          <h2 className="text-xl font-bold text-white">
            {invoice ? 'Modifier la facture' : 'Nouvelle facture d\'achat'}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-800 rounded-lg">
            <X className="w-5 h-5 text-slate-400" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-400 mb-2">N° Facture fournisseur</label>
              <input
                type="text"
                value={formData.invoiceNumber}
                onChange={(e) => setFormData(prev => ({ ...prev, invoiceNumber: e.target.value }))}
                placeholder="Ex: E01/25-1202"
                className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700/50 rounded-xl text-white focus:outline-none focus:border-cyan-500/50"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-400 mb-2">Fournisseur</label>
              <select
                value={formData.supplierId}
                onChange={(e) => setFormData(prev => ({ ...prev, supplierId: e.target.value }))}
                className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700/50 rounded-xl text-white focus:outline-none focus:border-cyan-500/50"
              >
                <option value="">Sélectionner un fournisseur</option>
                {suppliers.map(supplier => (
                  <option key={supplier.id} value={supplier.id}>{supplier.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-400 mb-2">Date</label>
              <input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData(prev => ({ ...prev, date: e.target.value }))}
                className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700/50 rounded-xl text-white focus:outline-none focus:border-cyan-500/50"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-400 mb-2">Mode de paiement</label>
              <select
                value={formData.paymentTerms}
                onChange={(e) => setFormData(prev => ({ ...prev, paymentTerms: e.target.value }))}
                className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700/50 rounded-xl text-white focus:outline-none focus:border-cyan-500/50"
              >
                <option value="Espèces">Espèces</option>
                <option value="Virement">Virement</option>
                <option value="Chèque">Chèque</option>
                <option value="30 jours">30 jours</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-400 mb-2">Statut</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value as Invoice['status'] }))}
                className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700/50 rounded-xl text-white focus:outline-none focus:border-cyan-500/50"
              >
                <option value="sent">Reçue</option>
                <option value="paid">Payée</option>
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-4">
              <label className="text-sm font-medium text-slate-400">Articles</label>
              <button
                onClick={addItem}
                className="flex items-center gap-1 px-3 py-1 text-sm bg-cyan-500/20 text-cyan-400 rounded-lg hover:bg-cyan-500/30"
              >
                <Plus className="w-4 h-4" />
                Ajouter
              </button>
            </div>

            <div className="space-y-3">
              {formData.items.map((item, index) => (
                <div key={item.id} className="p-4 bg-slate-800/30 rounded-xl border border-slate-700/30">
                  <div className="grid grid-cols-12 gap-3">
                    <div className="col-span-5">
                      <input
                        type="text"
                        value={item.designation}
                        onChange={(e) => updateItem(index, 'designation', e.target.value)}
                        placeholder="Désignation"
                        className="w-full px-3 py-2 bg-slate-800/50 border border-slate-700/50 rounded-lg text-white text-sm focus:outline-none focus:border-cyan-500/50"
                      />
                    </div>
                    <div className="col-span-2">
                      <select
                        value={item.tvaRate}
                        onChange={(e) => updateItem(index, 'tvaRate', Number(e.target.value))}
                        className="w-full px-3 py-2 bg-slate-800/50 border border-slate-700/50 rounded-lg text-white text-sm focus:outline-none focus:border-cyan-500/50"
                      >
                        {TVA_RATES.map(rate => (
                          <option key={rate.value} value={rate.value}>{rate.value}%</option>
                        ))}
                      </select>
                    </div>
                    <div className="col-span-2">
                      <input
                        type="number"
                        value={item.unitPriceHT}
                        onChange={(e) => updateItem(index, 'unitPriceHT', Number(e.target.value))}
                        placeholder="Prix HT"
                        className="w-full px-3 py-2 bg-slate-800/50 border border-slate-700/50 rounded-lg text-white text-sm focus:outline-none focus:border-cyan-500/50"
                      />
                    </div>
                    <div className="col-span-2">
                      <input
                        type="number"
                        value={item.quantity}
                        onChange={(e) => updateItem(index, 'quantity', Number(e.target.value))}
                        placeholder="Qté"
                        className="w-full px-3 py-2 bg-slate-800/50 border border-slate-700/50 rounded-lg text-white text-sm focus:outline-none focus:border-cyan-500/50"
                      />
                    </div>
                    <div className="col-span-1 flex items-center justify-end">
                      {formData.items.length > 1 && (
                        <button
                          onClick={() => removeItem(index)}
                          className="p-2 hover:bg-red-500/20 rounded-lg"
                        >
                          <Trash2 className="w-4 h-4 text-red-400" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-700/50 pt-4 space-y-2">
            <div className="flex justify-between text-slate-400">
              <span>Total HT</span>
              <span className="text-white">{totalHT.toFixed(2)} MAD</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>TVA déductible</span>
              <span className="text-cyan-400">{totalTVA.toFixed(2)} MAD</span>
            </div>
            <div className="flex justify-between text-lg font-bold">
              <span className="text-cyan-400">Total TTC</span>
              <span className="text-cyan-400">{totalTTC.toFixed(2)} MAD</span>
            </div>
          </div>
        </div>

        <div className="flex gap-3 p-6 border-t border-slate-700/50">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-3 border border-slate-700/50 text-slate-400 rounded-xl hover:bg-slate-800/50"
          >
            Annuler
          </button>
          <button
            onClick={handleSubmit}
            className="flex-1 px-4 py-3 bg-gradient-to-r from-cyan-500 to-blue-500 text-white rounded-xl hover:opacity-90"
          >
            {invoice ? 'Mettre à jour' : 'Ajouter la facture'}
          </button>
        </div>
      </div>
    </div>
  );
}
