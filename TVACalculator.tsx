import { useState, useMemo, useCallback } from 'react';
import {
  Plus,
  Search,
  Filter,
  Download,
  Eye,
  Edit2,
  Trash2,
  FileText,
  CheckCircle,
  Clock,
  AlertCircle,
  X,
  Loader2,
  ClipboardList,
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
  bank: 'Societe Generale',
  bankAccount: '022 330 0 00128 00 298990 22 63',
  capital: '100 000 MAD',
  rc: '75295',
  patente: '20123464',
  if: '66111203',
  cnss: '3801778',
};

interface DevisItem {
  id: string;
  designation: string;
  quantity: number;
  unitPriceHT: number;
  tvaRate: number;
  totalHT: number;
}

interface Devis {
  id: string;
  devisNumber: string;
  clientId: string;
  clientName: string;
  date: string;
  validUntil: string;
  items: DevisItem[];
  totalHT: number;
  totalTVA: number;
  totalTTC: number;
  status: 'draft' | 'sent' | 'accepted' | 'rejected' | 'expired';
  notes?: string;
}

export default function DevisPage() {
  const { clients } = useData();
  const [devisList, setDevisList] = useState<Devis[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [showCreator, setShowCreator] = useState(false);
  const [editingDevis, setEditingDevis] = useState<Devis | null>(null);
  const [viewingDevis, setViewingDevis] = useState<Devis | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    clientId: '',
    validUntil: '',
    notes: '',
  });
  const [items, setItems] = useState<DevisItem[]>([
    { id: '1', designation: '', quantity: 1, unitPriceHT: 0, tvaRate: 20, totalHT: 0 }
  ]);

  const filteredDevis = useMemo(() => {
    return devisList
      .filter(d => {
        const matchesSearch =
          d.devisNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
          d.clientName?.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesStatus = statusFilter === 'all' || d.status === statusFilter;
        return matchesSearch && matchesStatus;
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [devisList, searchTerm, statusFilter]);

  const formatCurrency = useCallback((value: number) => {
    return new Intl.NumberFormat('fr-MA', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value) + ' MAD';
  }, []);

  const getStatusBadge = (status: string) => {
    const styles = {
      accepted: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
      sent: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
      draft: 'bg-slate-500/20 text-slate-400 border-slate-500/30',
      rejected: 'bg-red-500/20 text-red-400 border-red-500/30',
      expired: 'bg-gray-500/20 text-gray-400 border-gray-500/30',
    };
    const labels = {
      accepted: 'Accepte',
      sent: 'Envoye',
      draft: 'Brouillon',
      rejected: 'Refuse',
      expired: 'Expire',
    };
    return (
      <span className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-full border ${styles[status as keyof typeof styles] || styles.draft}`}>
        {status === 'accepted' && <CheckCircle className="w-3 h-3" />}
        {status === 'sent' && <Clock className="w-3 h-3" />}
        {status === 'rejected' && <AlertCircle className="w-3 h-3" />}
        {labels[status as keyof typeof labels] || 'Brouillon'}
      </span>
    );
  };

  const generateDevisNumber = () => {
    const year = new Date().getFullYear();
    const count = devisList.filter(d => d.devisNumber.includes(String(year))).length + 1;
    return `DEV-${year}-${String(count).padStart(3, '0')}`;
  };

  const addItem = () => {
    setItems([...items, {
      id: String(Date.now()),
      designation: '',
      quantity: 1,
      unitPriceHT: 0,
      tvaRate: 20,
      totalHT: 0
    }]);
  };

  const removeItem = (id: string) => {
    if (items.length > 1) {
      setItems(items.filter(item => item.id !== id));
    }
  };

  const updateItem = (id: string, field: keyof DevisItem, value: any) => {
    setItems(items.map(item => {
      if (item.id === id) {
        const updated = { ...item, [field]: value };
        updated.totalHT = updated.quantity * updated.unitPriceHT;
        return updated;
      }
      return item;
    }));
  };

  const calculateTotals = () => {
    const totalHT = items.reduce((sum, item) => sum + item.totalHT, 0);
    const totalTVA = items.reduce((sum, item) => sum + (item.totalHT * item.tvaRate / 100), 0);
    const totalTTC = totalHT + totalTVA;
    return { totalHT, totalTVA, totalTTC };
  };

  const handleSubmit = () => {
    const client = clients.find(c => c.id === formData.clientId);
    const totals = calculateTotals();

    const newDevis: Devis = {
      id: editingDevis?.id || String(Date.now()),
      devisNumber: editingDevis?.devisNumber || generateDevisNumber(),
      clientId: formData.clientId,
      clientName: client?.name || '',
      date: new Date().toISOString(),
      validUntil: formData.validUntil,
      items: items,
      ...totals,
      status: 'draft',
      notes: formData.notes,
    };

    if (editingDevis) {
      setDevisList(devisList.map(d => d.id === editingDevis.id ? newDevis : d));
      toast.success('Devis modifie');
    } else {
      setDevisList([...devisList, newDevis]);
      toast.success('Devis cree');
    }

    setShowCreator(false);
    setEditingDevis(null);
    setFormData({ clientId: '', validUntil: '', notes: '' });
    setItems([{ id: '1', designation: '', quantity: 1, unitPriceHT: 0, tvaRate: 20, totalHT: 0 }]);
  };

  const handleDelete = (id: string) => {
    if (confirm('Etes-vous sur de vouloir supprimer ce devis?')) {
      setDevisList(devisList.filter(d => d.id !== id));
      toast.success('Devis supprime');
    }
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

  const generatePDF = async (devis: Devis) => {
    try {
      setDownloadingId(devis.id);

      let logoBase64 = '';
      let watermarkBase64 = '';
      try {
        logoBase64 = await loadImageAsBase64('/logo.png');
        watermarkBase64 = await loadWatermarkAsBase64('/watermark.png');
      } catch (e) {
        console.warn('Images not loaded:', e);
      }

      const doc = new jsPDF();
      const client = clients.find(c => c.id === devis.clientId);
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

      // Format numbers
      const formatNum = (n: number): string => {
        const fixed = n.toFixed(2);
        const parts = fixed.split('.');
        const intPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
        return intPart + ',' + parts[1];
      };

      // Convert number to French words
      const numberToFrenchWords = (num: number): string => {
        const units = ['', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf'];
        const tens = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'soixante', 'quatre-vingt', 'quatre-vingt'];

        const convertLessThanHundred = (n: number): string => {
          if (n < 20) return units[n];
          const ten = Math.floor(n / 10);
          const unit = n % 10;
          if (ten === 7 || ten === 9) {
            return tens[ten] + (unit === 1 && ten === 7 ? '-et-' : '-') + units[10 + unit];
          }
          if (unit === 1 && ten < 8) return tens[ten] + '-et-un';
          if (unit === 0) return tens[ten] + (ten === 8 ? 's' : '');
          return tens[ten] + '-' + units[unit];
        };

        const convertLessThanThousand = (n: number): string => {
          if (n < 100) return convertLessThanHundred(n);
          const hundred = Math.floor(n / 100);
          const rest = n % 100;
          let result = hundred === 1 ? 'cent' : units[hundred] + ' cent';
          if (rest === 0 && hundred > 1) result += 's';
          else if (rest > 0) result += ' ' + convertLessThanHundred(rest);
          return result;
        };

        if (num === 0) return 'zero';

        const n = Math.floor(num);
        let result = '';

        const millions = Math.floor(n / 1000000);
        const thousands = Math.floor((n % 1000000) / 1000);
        const remainder = n % 1000;

        if (millions > 0) {
          result += (millions === 1 ? 'un million' : convertLessThanThousand(millions) + ' millions');
          if (thousands > 0 || remainder > 0) result += ' ';
        }
        if (thousands > 0) {
          result += (thousands === 1 ? 'mille' : convertLessThanThousand(thousands) + ' mille');
          if (remainder > 0) result += ' ';
        }
        if (remainder > 0) {
          result += convertLessThanThousand(remainder);
        }

        // Capitalize first letter
        return result.charAt(0).toUpperCase() + result.slice(1);
      };

      // Header
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(0, 102, 204);
      doc.text(`Devis ${devis.devisNumber}`, pageWidth - margin, 20, { align: 'right' });

      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(0, 0, 0);
      const dateStr = format(new Date(devis.date), 'dd/MM/yyyy');
      const validStr = devis.validUntil ? format(new Date(devis.validUntil), 'dd/MM/yyyy') : 'N/A';
      doc.text(`Date : ${dateStr}`, pageWidth - margin, 28, { align: 'right' });
      doc.text(`Valide jusqu'au : ${validStr}`, pageWidth - margin, 34, { align: 'right' });

      // Logo
      if (logoBase64) {
        doc.addImage(logoBase64, 'PNG', margin, 10, 55, 27);
      }

      // Emetteur
      const emetteurY = 45;
      doc.setFontSize(9);
      doc.setTextColor(100, 100, 100);
      doc.text('Emetteur', margin, emetteurY);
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

      // Client
      const adresseX = 105;
      doc.setFontSize(9);
      doc.setTextColor(100, 100, 100);
      doc.text('Adresse a', adresseX, emetteurY);
      doc.setDrawColor(150, 150, 150);
      doc.setLineWidth(0.5);
      doc.rect(adresseX, emetteurY + 3, 90, 40, 'S');

      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(0, 0, 0);
      doc.text(devis.clientName || 'Client', adresseX + 3, emetteurY + 12);
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      if (client?.address) {
        const addressLines = doc.splitTextToSize(client.address, 82);
        let yPos = emetteurY + 19;
        addressLines.forEach((line: string) => {
          doc.text(line, adresseX + 3, yPos);
          yPos += 5;
        });
      }

      // ============ TABLE HEADER NOTE ============
      const tableStartY = 100;
      doc.setFontSize(8);
      doc.setFont('helvetica', 'italic');
      doc.setTextColor(100, 100, 100);
      doc.text('Montants exprimes en Dirham', pageWidth - margin, tableStartY - 5, { align: 'right' });

      // ============ ITEMS TABLE ============
      const tableData = devis.items.map(item => [
        String(item.designation || 'Article'),
        `${item.tvaRate}%`,
        formatNum(item.unitPriceHT),
        String(item.quantity),
        formatNum(item.totalHT),
      ]);

      autoTable(doc, {
        startY: tableStartY,
        head: [['Désignation', 'TVA', 'P.U. HT', 'Qté', 'Total HT']],
        body: tableData,
        theme: 'plain',
        margin: { left: margin, right: margin },
        styles: {
          fontSize: 9,
          cellPadding: 4,
          lineColor: [220, 220, 220],
          lineWidth: 0.1,
        },
        headStyles: {
          fillColor: [255, 255, 255],
          textColor: [0, 0, 0],
          fontStyle: 'bold',
          fontSize: 9,
          lineWidth: 0,
        },
        bodyStyles: {
          textColor: [0, 0, 0],
        },
        columnStyles: {
          0: { cellWidth: 90, halign: 'left' },
          1: { cellWidth: 20, halign: 'right' },
          2: { cellWidth: 25, halign: 'right' },
          3: { cellWidth: 20, halign: 'right' },
          4: { cellWidth: 30, halign: 'right' },
        },
        didDrawPage: () => {
          // Draw header line
          doc.setDrawColor(0, 0, 0);
          doc.setLineWidth(0.5);
          doc.line(margin, tableStartY + 10, pageWidth - margin, tableStartY + 10);
        },
      });

      // Draw underline after header
      doc.setDrawColor(0, 0, 0);
      doc.setLineWidth(0.3);
      doc.line(margin, tableStartY + 10, pageWidth - margin, tableStartY + 10);

      // ============ CONDITIONS (Left) ============
      const conditionsY = 200;
      doc.setFontSize(7);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(0, 0, 0);
      doc.text('Conditions:', margin, conditionsY);
      doc.setFont('helvetica', 'normal');
      doc.text('Ce devis est valable 30 jours', margin + 22, conditionsY);

      // ============ TOTALS TABLE (Right) ============
      const totalsTableY = conditionsY - 5;
      autoTable(doc, {
        startY: totalsTableY,
        margin: { left: 125, right: margin },
        head: [],
        body: [
          ['Total HT', formatNum(devis.totalHT)],
          ['Total TVA 20%', formatNum(devis.totalTVA)],
          ['Total TTC', formatNum(devis.totalTTC)],
        ],
        theme: 'plain',
        styles: {
          fontSize: 9,
          cellPadding: 2,
          fontStyle: 'bold',
        },
        columnStyles: {
          0: { halign: 'left', cellWidth: 35 },
          1: { halign: 'right', cellWidth: 35 },
        },
        didParseCell: (data) => {
          if (data.row.index === 2) {
            data.cell.styles.fillColor = [240, 240, 240];
          }
        },
      });

      // ============ AMOUNT IN WORDS ============
      const wordsY = conditionsY + 40;
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(0, 0, 0);
      const totalInWords = numberToFrenchWords(devis.totalTTC);
      doc.text('Montant total: ' + totalInWords + ' Dirhams', pageWidth - margin, wordsY, { align: 'right' });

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

      const safeFileName = `PLUMAX_ENERGIE_${devis.devisNumber.replace(/[\/\\:*?"<>|]/g, '-')}.pdf`;
      doc.save(safeFileName);
      toast.success(`Devis ${devis.devisNumber} telecharge!`);
      setDownloadingId(null);
    } catch (error) {
      console.error('PDF generation error:', error);
      toast.error('Erreur generation PDF');
      setDownloadingId(null);
    }
  };

  const totals = calculateTotals();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Devis</h1>
          <p className="text-slate-400">Gerez vos devis et offres de prix</p>
        </div>
        <button
          onClick={() => {
            setEditingDevis(null);
            setShowCreator(true);
          }}
          className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:opacity-90 transition-opacity shadow-lg shadow-blue-500/30"
        >
          <Plus className="w-5 h-5" />
          Nouveau Devis
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            placeholder="Rechercher par numero ou client..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-slate-800/50 border border-slate-700/50 rounded-xl text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500/50"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-5 h-5 text-slate-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-3 bg-slate-800/50 border border-slate-700/50 rounded-xl text-white focus:outline-none focus:border-blue-500/50"
          >
            <option value="all">Tous les statuts</option>
            <option value="draft">Brouillon</option>
            <option value="sent">Envoye</option>
            <option value="accepted">Accepte</option>
            <option value="rejected">Refuse</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-gradient-to-br from-slate-800/50 to-slate-900/50 rounded-2xl border border-slate-700/50 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-700/50">
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-400 uppercase">Devis</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-400 uppercase">Client</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-400 uppercase">Date</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-400 uppercase">Montant</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-400 uppercase">Statut</th>
                <th className="px-6 py-4 text-right text-xs font-semibold text-slate-400 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/30">
              {filteredDevis.map((devis) => (
                <tr key={devis.id} className="hover:bg-slate-800/30 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-blue-500/20 rounded-lg">
                        <ClipboardList className="w-5 h-5 text-blue-400" />
                      </div>
                      <span className="font-medium text-white">{devis.devisNumber}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-white">{devis.clientName}</td>
                  <td className="px-6 py-4 text-slate-300">
                    {format(new Date(devis.date), 'dd MMM yyyy', { locale: fr })}
                  </td>
                  <td className="px-6 py-4 font-semibold text-white">{formatCurrency(devis.totalTTC)}</td>
                  <td className="px-6 py-4">{getStatusBadge(devis.status)}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => setViewingDevis(devis)}
                        className="p-2 hover:bg-slate-700/50 rounded-lg"
                        title="Voir"
                      >
                        <Eye className="w-4 h-4 text-slate-400" />
                      </button>
                      <button
                        onClick={() => generatePDF(devis)}
                        disabled={downloadingId === devis.id}
                        className="p-2 hover:bg-emerald-500/20 rounded-lg disabled:opacity-50"
                        title="Telecharger PDF"
                      >
                        {downloadingId === devis.id ? (
                          <Loader2 className="w-4 h-4 text-emerald-400 animate-spin" />
                        ) : (
                          <Download className="w-4 h-4 text-emerald-400" />
                        )}
                      </button>
                      <button
                        onClick={() => handleDelete(devis.id)}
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

        {filteredDevis.length === 0 && (
          <div className="p-12 text-center">
            <ClipboardList className="w-12 h-12 text-slate-600 mx-auto mb-4" />
            <p className="text-slate-400 mb-4">Aucun devis trouve</p>
            <button
              onClick={() => setShowCreator(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Creer votre premier devis
            </button>
          </div>
        )}
      </div>

      {/* Creator Modal */}
      {showCreator && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-4xl bg-slate-900 rounded-2xl border border-slate-700/50 overflow-hidden max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-slate-700/50">
              <h2 className="text-xl font-bold text-white">
                {editingDevis ? 'Modifier le devis' : 'Nouveau Devis'}
              </h2>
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
                  <label className="block text-sm font-medium text-slate-400 mb-2">Valide jusqu'au</label>
                  <input
                    type="date"
                    value={formData.validUntil}
                    onChange={(e) => setFormData({ ...formData, validUntil: e.target.value })}
                    className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700/50 rounded-xl text-white"
                  />
                </div>
              </div>

              {/* Items */}
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-white">Articles</h3>
                  <button
                    onClick={addItem}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    + Ajouter
                  </button>
                </div>

                <div className="space-y-3">
                  {items.map((item, index) => (
                    <div key={item.id} className="grid grid-cols-12 gap-2 items-center">
                      <input
                        placeholder="Designation"
                        value={item.designation}
                        onChange={(e) => updateItem(item.id, 'designation', e.target.value)}
                        className="col-span-5 px-3 py-2 bg-slate-800/50 border border-slate-700/50 rounded-lg text-white text-sm"
                      />
                      <input
                        type="number"
                        placeholder="Qte"
                        value={item.quantity}
                        onChange={(e) => updateItem(item.id, 'quantity', Number(e.target.value))}
                        className="col-span-2 px-3 py-2 bg-slate-800/50 border border-slate-700/50 rounded-lg text-white text-sm"
                      />
                      <input
                        type="number"
                        placeholder="P.U. HT"
                        value={item.unitPriceHT}
                        onChange={(e) => updateItem(item.id, 'unitPriceHT', Number(e.target.value))}
                        className="col-span-2 px-3 py-2 bg-slate-800/50 border border-slate-700/50 rounded-lg text-white text-sm"
                      />
                      <select
                        value={item.tvaRate}
                        onChange={(e) => updateItem(item.id, 'tvaRate', Number(e.target.value))}
                        className="col-span-2 px-3 py-2 bg-slate-800/50 border border-slate-700/50 rounded-lg text-white text-sm"
                      >
                        <option value={20}>20%</option>
                        <option value={14}>14%</option>
                        <option value={10}>10%</option>
                        <option value={7}>7%</option>
                        <option value={0}>0%</option>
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

              {/* Totals */}
              <div className="bg-slate-800/50 rounded-xl p-4 space-y-2">
                <div className="flex justify-between text-slate-400">
                  <span>Total HT</span>
                  <span>{formatCurrency(totals.totalHT)}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Total TVA</span>
                  <span>{formatCurrency(totals.totalTVA)}</span>
                </div>
                <div className="flex justify-between text-lg font-bold text-blue-400 pt-2 border-t border-slate-700">
                  <span>Total TTC</span>
                  <span>{formatCurrency(totals.totalTTC)}</span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-400 mb-2">Notes</label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  rows={3}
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
                className="flex-1 px-4 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:opacity-90 disabled:opacity-50"
              >
                {editingDevis ? 'Modifier' : 'Creer le devis'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View Modal */}
      {viewingDevis && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-2xl bg-slate-900 rounded-2xl border border-slate-700/50 overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-slate-700/50">
              <h2 className="text-xl font-bold text-white">Devis {viewingDevis.devisNumber}</h2>
              <button onClick={() => setViewingDevis(null)} className="p-2 hover:bg-slate-800 rounded-lg">
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div className="p-6 space-y-4 max-h-[60vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-slate-400">Client</p>
                  <p className="text-white">{viewingDevis.clientName}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-400">Date</p>
                  <p className="text-white">{format(new Date(viewingDevis.date), 'dd MMMM yyyy', { locale: fr })}</p>
                </div>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-400 mb-2">Articles</h3>
                {viewingDevis.items.map(item => (
                  <div key={item.id} className="flex justify-between p-3 bg-slate-800/50 rounded-lg mb-2">
                    <div>
                      <p className="text-white">{item.designation}</p>
                      <p className="text-sm text-slate-400">{item.quantity} x {formatCurrency(item.unitPriceHT)}</p>
                    </div>
                    <p className="font-semibold text-white">{formatCurrency(item.totalHT)}</p>
                  </div>
                ))}
              </div>
              <div className="border-t border-slate-700 pt-4 space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-400">Total HT</span>
                  <span className="text-white">{formatCurrency(viewingDevis.totalHT)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">TVA</span>
                  <span className="text-white">{formatCurrency(viewingDevis.totalTVA)}</span>
                </div>
                <div className="flex justify-between text-lg font-bold pt-2 border-t border-slate-700">
                  <span className="text-blue-400">Total TTC</span>
                  <span className="text-blue-400">{formatCurrency(viewingDevis.totalTTC)}</span>
                </div>
              </div>
            </div>
            <div className="flex gap-3 p-6 border-t border-slate-700/50">
              <button
                onClick={() => generatePDF(viewingDevis)}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl"
              >
                <Download className="w-5 h-5" />
                Telecharger PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
