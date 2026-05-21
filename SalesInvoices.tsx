import { useState, useMemo, useCallback } from 'react';
import {
  Plus,
  Search,
  Filter,
  Download,
  Eye,
  Trash2,
  CheckCircle,
  Clock,
  X,
  Loader2,
  Package,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import toast from 'react-hot-toast';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

// Company Information
const COMPANY_INFO = {
  name: 'PLUMAX ENERGIE',
  address: '17 RUE HAROUN ERRACHID RCE FIRDAOUSS BUR 3 KENITRA (M)',
  country: 'Maroc',
  phone: '0665111880',
  email: 'abdelhakimchouibi2@gmail.com',
  website: 'plumax-energie.com',
  ice: '003603133000007',
  capital: '100 000 MAD',
  rc: '75295',
  patente: '20123464',
  if: '66111203',
  cnss: '3801778',
};

interface BLItem {
  id: string;
  designation: string;
  quantity: number;
  unit: string;
}

interface BonLivraison {
  id: string;
  blNumber: string;
  clientId: string;
  clientName: string;
  date: string;
  deliveryAddress: string;
  items: BLItem[];
  status: 'pending' | 'delivered' | 'partial';
  notes?: string;
  reference?: string;
}

export default function BonLivraisonPage() {
  const { clients } = useData();
  const [blList, setBlList] = useState<BonLivraison[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [showCreator, setShowCreator] = useState(false);
  const [viewingBL, setViewingBL] = useState<BonLivraison | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    clientId: '',
    deliveryAddress: '',
    reference: '',
    notes: '',
  });
  const [items, setItems] = useState<BLItem[]>([
    { id: '1', designation: '', quantity: 1, unit: 'Unite' }
  ]);

  const filteredBL = useMemo(() => {
    return blList
      .filter(bl => {
        const matchesSearch =
          bl.blNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
          bl.clientName?.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesStatus = statusFilter === 'all' || bl.status === statusFilter;
        return matchesSearch && matchesStatus;
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [blList, searchTerm, statusFilter]);

  const getStatusBadge = (status: string) => {
    const styles = {
      delivered: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
      pending: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
      partial: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
    };
    const labels = {
      delivered: 'Livre',
      pending: 'En attente',
      partial: 'Partiel',
    };
    return (
      <span className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-full border ${styles[status as keyof typeof styles] || styles.pending}`}>
        {status === 'delivered' && <CheckCircle className="w-3 h-3" />}
        {status === 'pending' && <Clock className="w-3 h-3" />}
        {labels[status as keyof typeof labels] || 'En attente'}
      </span>
    );
  };

  const generateBLNumber = () => {
    const year = new Date().getFullYear();
    const count = blList.filter(bl => bl.blNumber.includes(String(year))).length + 1;
    return `BL-${year}-${String(count).padStart(3, '0')}`;
  };

  const addItem = () => {
    setItems([...items, {
      id: String(Date.now()),
      designation: '',
      quantity: 1,
      unit: 'Unite'
    }]);
  };

  const removeItem = (id: string) => {
    if (items.length > 1) {
      setItems(items.filter(item => item.id !== id));
    }
  };

  const updateItem = (id: string, field: keyof BLItem, value: any) => {
    setItems(items.map(item => {
      if (item.id === id) {
        return { ...item, [field]: value };
      }
      return item;
    }));
  };

  const handleSubmit = () => {
    const client = clients.find(c => c.id === formData.clientId);

    const newBL: BonLivraison = {
      id: String(Date.now()),
      blNumber: generateBLNumber(),
      clientId: formData.clientId,
      clientName: client?.name || '',
      date: new Date().toISOString(),
      deliveryAddress: formData.deliveryAddress || client?.address || '',
      items: items,
      status: 'pending',
      notes: formData.notes,
      reference: formData.reference,
    };

    setBlList([...blList, newBL]);
    toast.success('Bon de livraison cree');

    setShowCreator(false);
    setFormData({ clientId: '', deliveryAddress: '', reference: '', notes: '' });
    setItems([{ id: '1', designation: '', quantity: 1, unit: 'Unite' }]);
  };

  const handleDelete = (id: string) => {
    if (confirm('Etes-vous sur de vouloir supprimer ce bon de livraison?')) {
      setBlList(blList.filter(bl => bl.id !== id));
      toast.success('Bon de livraison supprime');
    }
  };

  const handleStatusChange = (id: string, newStatus: BonLivraison['status']) => {
    setBlList(blList.map(bl => bl.id === id ? { ...bl, status: newStatus } : bl));
    toast.success('Statut mis a jour');
  };

  // Load images
  const loadImageAsBase64 = (src: string): Promise<string> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          resolve(canvas.toDataURL('image/png'));
        } else {
          reject(new Error('Canvas context not available'));
        }
      };
      img.onerror = () => reject(new Error('Failed to load image'));
      img.src = src;
    });
  };

  // Load watermark with transparent background
  const loadWatermarkAsBase64 = (src: string): Promise<string> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          // Remove white background - make it transparent
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const data = imageData.data;
          for (let i = 0; i < data.length; i += 4) {
            if (data[i] > 240 && data[i + 1] > 240 && data[i + 2] > 240) {
              data[i + 3] = 0;
            }
          }
          ctx.putImageData(imageData, 0, 0);
          resolve(canvas.toDataURL('image/png'));
        } else {
          reject(new Error('Canvas context not available'));
        }
      };
      img.onerror = () => reject(new Error('Failed to load watermark'));
      img.src = src;
    });
  };

  const generatePDF = async (bl: BonLivraison) => {
    try {
      setDownloadingId(bl.id);

      let logoBase64 = '';
      let watermarkBase64 = '';
      try {
        logoBase64 = await loadImageAsBase64('/logo.png');
        watermarkBase64 = await loadWatermarkAsBase64('/watermark.png');
      } catch (e) {
        console.warn('Images not loaded:', e);
      }

      const doc = new jsPDF();
      const client = clients.find(c => c.id === bl.clientId);
      const pageWidth = 210;
      const pageHeight = 297;
      const margin = 15;

      // Watermark (Center of page, transparent background)
      if (watermarkBase64) {
        const gState = (doc as any).GState({ opacity: 0.12 });
        doc.saveGraphicsState();
        (doc as any).setGState(gState);
        const wmWidth = 100;
        const wmHeight = 100;
        const wmX = (pageWidth - wmWidth) / 2;
        const wmY = (pageHeight - wmHeight) / 2 + 20;
        doc.addImage(watermarkBase64, 'PNG', wmX, wmY, wmWidth, wmHeight);
        doc.restoreGraphicsState();
      }

      // Header
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(0, 128, 0);
      doc.text(`Bon de Livraison ${bl.blNumber}`, pageWidth - margin, 20, { align: 'right' });

      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(0, 0, 0);
      const dateStr = format(new Date(bl.date), 'dd/MM/yyyy');
      doc.text(`Date : ${dateStr}`, pageWidth - margin, 28, { align: 'right' });
      if (bl.reference) {
        doc.text(`Reference : ${bl.reference}`, pageWidth - margin, 34, { align: 'right' });
      }

      // Logo
      if (logoBase64) {
        doc.addImage(logoBase64, 'PNG', margin, 10, 55, 27);
      }

      // Emetteur
      const emetteurY = 45;
      doc.setFontSize(9);
      doc.setTextColor(100, 100, 100);
      doc.text('Expediteur', margin, emetteurY);
      doc.setFillColor(245, 245, 245);
      doc.rect(margin, emetteurY + 3, 85, 40, 'F');

      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(0, 0, 0);
      doc.text('PLUMAX ENERGIE', margin + 3, emetteurY + 11);
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.text('DOMICILIEE AU: 17 RUE HAROUN ERRACHID RCE', margin + 3, emetteurY + 18);
      doc.text('FIRDAOUSS BUR 3 KENITRA (M)', margin + 3, emetteurY + 23);
      doc.text('Tel.: ' + COMPANY_INFO.phone, margin + 3, emetteurY + 28);
      doc.text('Email: ' + COMPANY_INFO.email, margin + 3, emetteurY + 33);

      // Destinataire
      const adresseX = 105;
      doc.setFontSize(9);
      doc.setTextColor(100, 100, 100);
      doc.text('Destinataire', adresseX, emetteurY);
      doc.setDrawColor(150, 150, 150);
      doc.setLineWidth(0.5);
      doc.rect(adresseX, emetteurY + 3, 90, 40, 'S');

      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(0, 0, 0);
      doc.text(bl.clientName || 'Client', adresseX + 3, emetteurY + 12);
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      if (bl.deliveryAddress) {
        const addressLines = doc.splitTextToSize(bl.deliveryAddress, 82);
        let yPos = emetteurY + 19;
        addressLines.forEach((line: string) => {
          doc.text(line, adresseX + 3, yPos);
          yPos += 5;
        });
      }

      // Table
      const tableStartY = 100;
      const tableData = bl.items.map((item, index) => [
        String(index + 1),
        item.designation,
        String(item.quantity),
        item.unit,
      ]);

      autoTable(doc, {
        startY: tableStartY,
        head: [['N', 'Designation', 'Quantite', 'Unite']],
        body: tableData,
        theme: 'plain',
        margin: { left: margin, right: margin },
        styles: { fontSize: 9, cellPadding: 4 },
        headStyles: { fillColor: [240, 240, 240], textColor: [0, 0, 0], fontStyle: 'bold' },
        columnStyles: {
          0: { cellWidth: 15, halign: 'center' },
          1: { cellWidth: 110, halign: 'left' },
          2: { cellWidth: 30, halign: 'center' },
          3: { cellWidth: 30, halign: 'center' },
        },
      });

      // Signatures section
      const sigY = 220;
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.text('Signature Expediteur', margin + 20, sigY);
      doc.text('Signature Destinataire', pageWidth - margin - 50, sigY);

      doc.setDrawColor(150, 150, 150);
      doc.rect(margin, sigY + 5, 70, 30, 'S');
      doc.rect(pageWidth - margin - 70, sigY + 5, 70, 30, 'S');

      // Notes
      if (bl.notes) {
        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        doc.text('Notes: ' + bl.notes, margin, sigY + 45);
      }

      // Footer
      doc.setDrawColor(0, 0, 0);
      doc.setLineWidth(0.5);
      doc.line(margin, 277, pageWidth - margin, 277);
      doc.setFontSize(7);
      doc.setFont('helvetica', 'bold');
      doc.text(`Siege social: PLUMAX ENERGIE - DOMICILIEE AU: 17 RUE HAROUN ERRACHID RCE FIRDAOUSS BUR 3 KENITRA (M), Maroc`, pageWidth / 2, 282, { align: 'center' });
      doc.setFont('helvetica', 'normal');
      doc.text(`Telephone: ${COMPANY_INFO.phone} - ${COMPANY_INFO.website} - ${COMPANY_INFO.email}`, pageWidth / 2, 287, { align: 'center' });
      doc.text(`Capital de ${COMPANY_INFO.capital} - R.C.: ${COMPANY_INFO.rc} - Patente: ${COMPANY_INFO.patente}`, pageWidth / 2, 291, { align: 'center' });
      doc.text(`I.F.: ${COMPANY_INFO.if} - C.N.S.S.: ${COMPANY_INFO.cnss} - ICE: ${COMPANY_INFO.ice}`, pageWidth / 2, 295, { align: 'center' });

      const safeFileName = `PLUMAX_ENERGIE_${bl.blNumber.replace(/[\/\\:*?"<>|]/g, '-')}.pdf`;
      doc.save(safeFileName);
      toast.success(`Bon de livraison ${bl.blNumber} telecharge!`);
      setDownloadingId(null);
    } catch (error) {
      console.error('PDF generation error:', error);
      toast.error('Erreur generation PDF');
      setDownloadingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Bons de Livraison</h1>
          <p className="text-slate-400">Gerez vos bons de livraison</p>
        </div>
        <button
          onClick={() => setShowCreator(true)}
          className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-xl hover:opacity-90 transition-opacity shadow-lg shadow-green-500/30"
        >
          <Plus className="w-5 h-5" />
          Nouveau BL
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            placeholder="Rechercher..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-slate-800/50 border border-slate-700/50 rounded-xl text-white placeholder:text-slate-500 focus:outline-none focus:border-green-500/50"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-5 h-5 text-slate-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-3 bg-slate-800/50 border border-slate-700/50 rounded-xl text-white focus:outline-none"
          >
            <option value="all">Tous</option>
            <option value="pending">En attente</option>
            <option value="delivered">Livre</option>
            <option value="partial">Partiel</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-gradient-to-br from-slate-800/50 to-slate-900/50 rounded-2xl border border-slate-700/50 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-700/50">
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-400 uppercase">BL</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-400 uppercase">Client</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-400 uppercase">Date</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-400 uppercase">Articles</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-400 uppercase">Statut</th>
                <th className="px-6 py-4 text-right text-xs font-semibold text-slate-400 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/30">
              {filteredBL.map((bl) => (
                <tr key={bl.id} className="hover:bg-slate-800/30 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-green-500/20 rounded-lg">
                        <Package className="w-5 h-5 text-green-400" />
                      </div>
                      <span className="font-medium text-white">{bl.blNumber}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-white">{bl.clientName}</td>
                  <td className="px-6 py-4 text-slate-300">
                    {format(new Date(bl.date), 'dd MMM yyyy', { locale: fr })}
                  </td>
                  <td className="px-6 py-4 text-white">{bl.items.length} article(s)</td>
                  <td className="px-6 py-4">{getStatusBadge(bl.status)}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => setViewingBL(bl)}
                        className="p-2 hover:bg-slate-700/50 rounded-lg"
                        title="Voir"
                      >
                        <Eye className="w-4 h-4 text-slate-400" />
                      </button>
                      <button
                        onClick={() => generatePDF(bl)}
                        disabled={downloadingId === bl.id}
                        className="p-2 hover:bg-emerald-500/20 rounded-lg disabled:opacity-50"
                        title="Telecharger PDF"
                      >
                        {downloadingId === bl.id ? (
                          <Loader2 className="w-4 h-4 text-emerald-400 animate-spin" />
                        ) : (
                          <Download className="w-4 h-4 text-emerald-400" />
                        )}
                      </button>
                      <button
                        onClick={() => handleDelete(bl.id)}
                        className="p-2 hover:bg-red-500/20 rounded-lg"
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

        {filteredBL.length === 0 && (
          <div className="p-12 text-center">
            <Package className="w-12 h-12 text-slate-600 mx-auto mb-4" />
            <p className="text-slate-400 mb-4">Aucun bon de livraison trouve</p>
            <button
              onClick={() => setShowCreator(true)}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
            >
              Creer votre premier BL
            </button>
          </div>
        )}
      </div>

      {/* Creator Modal */}
      {showCreator && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-4xl bg-slate-900 rounded-2xl border border-slate-700/50 overflow-hidden max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-slate-700/50">
              <h2 className="text-xl font-bold text-white">Nouveau Bon de Livraison</h2>
              <button onClick={() => setShowCreator(false)} className="p-2 hover:bg-slate-800 rounded-lg">
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-2">Client</label>
                  <select
                    value={formData.clientId}
                    onChange={(e) => setFormData({ ...formData, clientId: e.target.value })}
                    className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700/50 rounded-xl text-white"
                  >
                    <option value="">Selectionner un client</option>
                    {clients.map(client => (
                      <option key={client.id} value={client.id}>{client.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-2">Reference</label>
                  <input
                    type="text"
                    value={formData.reference}
                    onChange={(e) => setFormData({ ...formData, reference: e.target.value })}
                    className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700/50 rounded-xl text-white"
                    placeholder="Reference commande..."
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-400 mb-2">Adresse de livraison</label>
                <textarea
                  value={formData.deliveryAddress}
                  onChange={(e) => setFormData({ ...formData, deliveryAddress: e.target.value })}
                  rows={2}
                  className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700/50 rounded-xl text-white"
                  placeholder="Adresse de livraison..."
                />
              </div>

              {/* Items */}
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-white">Articles</h3>
                  <button
                    onClick={addItem}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                  >
                    + Ajouter
                  </button>
                </div>

                <div className="space-y-3">
                  {items.map((item) => (
                    <div key={item.id} className="grid grid-cols-12 gap-2 items-center">
                      <input
                        placeholder="Designation"
                        value={item.designation}
                        onChange={(e) => updateItem(item.id, 'designation', e.target.value)}
                        className="col-span-6 px-3 py-2 bg-slate-800/50 border border-slate-700/50 rounded-lg text-white text-sm"
                      />
                      <input
                        type="number"
                        placeholder="Qte"
                        value={item.quantity}
                        onChange={(e) => updateItem(item.id, 'quantity', Number(e.target.value))}
                        className="col-span-2 px-3 py-2 bg-slate-800/50 border border-slate-700/50 rounded-lg text-white text-sm"
                      />
                      <select
                        value={item.unit}
                        onChange={(e) => updateItem(item.id, 'unit', e.target.value)}
                        className="col-span-3 px-3 py-2 bg-slate-800/50 border border-slate-700/50 rounded-lg text-white text-sm"
                      >
                        <option value="Unite">Unite</option>
                        <option value="Kg">Kg</option>
                        <option value="Litre">Litre</option>
                        <option value="Metre">Metre</option>
                        <option value="Carton">Carton</option>
                        <option value="Palette">Palette</option>
                      </select>
                      <button
                        onClick={() => removeItem(item.id)}
                        className="col-span-1 p-2 text-red-400 hover:bg-red-500/20 rounded-lg"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-400 mb-2">Notes</label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  rows={2}
                  className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700/50 rounded-xl text-white"
                  placeholder="Notes additionnelles..."
                />
              </div>
            </div>

            <div className="flex gap-3 p-6 border-t border-slate-700/50 bg-slate-800/30">
              <button
                onClick={() => setShowCreator(false)}
                className="flex-1 px-4 py-3 bg-slate-700 text-white rounded-xl hover:bg-slate-600"
              >
                Annuler
              </button>
              <button
                onClick={handleSubmit}
                disabled={!formData.clientId || items.every(i => !i.designation)}
                className="flex-1 px-4 py-3 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-xl hover:opacity-90 disabled:opacity-50"
              >
                Creer le BL
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View Modal */}
      {viewingBL && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-2xl bg-slate-900 rounded-2xl border border-slate-700/50 overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-slate-700/50">
              <h2 className="text-xl font-bold text-white">BL {viewingBL.blNumber}</h2>
              <button onClick={() => setViewingBL(null)} className="p-2 hover:bg-slate-800 rounded-lg">
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div className="p-6 space-y-4 max-h-[60vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-slate-400">Client</p>
                  <p className="text-white">{viewingBL.clientName}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-400">Date</p>
                  <p className="text-white">{format(new Date(viewingBL.date), 'dd MMMM yyyy', { locale: fr })}</p>
                </div>
              </div>
              {viewingBL.deliveryAddress && (
                <div>
                  <p className="text-sm text-slate-400">Adresse de livraison</p>
                  <p className="text-white">{viewingBL.deliveryAddress}</p>
                </div>
              )}
              <div>
                <h3 className="text-sm font-semibold text-slate-400 mb-2">Articles</h3>
                {viewingBL.items.map((item, index) => (
                  <div key={item.id} className="flex justify-between p-3 bg-slate-800/50 rounded-lg mb-2">
                    <span className="text-white">{index + 1}. {item.designation}</span>
                    <span className="text-slate-400">{item.quantity} {item.unit}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex gap-3 p-6 border-t border-slate-700/50">
              <button
                onClick={() => generatePDF(viewingBL)}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-xl"
              >
                <Download className="w-5 h-5" />
                Telecharger PDF
              </button>
              {viewingBL.status !== 'delivered' && (
                <button
                  onClick={() => {
                    handleStatusChange(viewingBL.id, 'delivered');
                    setViewingBL(null);
                  }}
                  className="flex items-center justify-center gap-2 px-4 py-3 bg-emerald-600 text-white rounded-xl"
                >
                  <CheckCircle className="w-5 h-5" />
                  Marquer livre
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
