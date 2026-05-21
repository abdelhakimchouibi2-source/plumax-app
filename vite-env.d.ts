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
  Printer,
  RefreshCw,
  Loader2,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { Invoice } from '../types';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import toast from 'react-hot-toast';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import InvoiceCreator from '../components/InvoiceCreator';

// Company Information - Complete PLUMAX ENERGIE details
const COMPANY_INFO = {
  name: 'PLUMAX ENERGIE',
  address: '17 RUE HAROUN ERRACHID RCE FIRDAOUSS BUR 3 KENITRA (M)',
  country: 'Maroc',
  phone: '0665111880',
  email: 'abdelhakimchouibi2@gmail.com',
  website: 'plumax-energie.com',
  ice: '003603133000007',
  bank: 'Société Générale',
  bankAccount: '022 330 0 00128 00 298990 22 63',
  // Legal information
  capital: '100 000 MAD',
  rc: '75295',
  patente: '20123464',
  if: '66111203',
  cnss: '3801778',
};

// Number to French words converter
const numberToFrenchWords = (num: number): string => {
  const units = ['', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf'];
  const teens = ['dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf'];
  const tens = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'soixante', 'quatre-vingt', 'quatre-vingt'];

  if (num === 0) return 'zéro';
  if (num < 0) return 'moins ' + numberToFrenchWords(-num);

  let words = '';

  if (num >= 1000000) {
    const millions = Math.floor(num / 1000000);
    words += (millions === 1 ? 'un million' : numberToFrenchWords(millions) + ' millions') + ' ';
    num %= 1000000;
  }

  if (num >= 1000) {
    const thousands = Math.floor(num / 1000);
    words += (thousands === 1 ? 'mille' : numberToFrenchWords(thousands) + ' mille') + ' ';
    num %= 1000;
  }

  if (num >= 100) {
    const hundreds = Math.floor(num / 100);
    words += (hundreds === 1 ? 'cent' : units[hundreds] + ' cent') + ' ';
    num %= 100;
  }

  if (num >= 20) {
    const ten = Math.floor(num / 10);
    const unit = num % 10;
    if (ten === 7 || ten === 9) {
      words += tens[ten] + '-' + (unit === 1 && ten === 7 ? 'et-' : '') + teens[unit];
    } else {
      words += tens[ten] + (unit === 1 && ten !== 8 ? '-et-un' : unit > 0 ? '-' + units[unit] : (ten === 8 ? 's' : ''));
    }
  } else if (num >= 10) {
    words += teens[num - 10];
  } else if (num > 0) {
    words += units[num];
  }

  return words.trim().toUpperCase() + ' DIRHAMS';
};

export default function SalesInvoices() {
  const { invoices, clients, updateInvoice, deleteInvoice } = useData();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [showCreator, setShowCreator] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
  const [viewingInvoice, setViewingInvoice] = useState<Invoice | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const salesInvoices = useMemo(() => {
    return invoices
      .filter(inv => inv.type === 'sales')
      .filter(inv => {
        const matchesSearch =
          inv.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
          inv.clientName?.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesStatus = statusFilter === 'all' || inv.status === statusFilter;
        return matchesSearch && matchesStatus;
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [invoices, searchTerm, statusFilter]);

  const formatCurrency = useCallback((value: number) => {
    if (typeof value !== 'number' || isNaN(value)) {
      return '0.00 MAD';
    }
    return new Intl.NumberFormat('fr-MA', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value) + ' MAD';
  }, []);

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
      sent: 'Envoyée',
      draft: 'Brouillon',
      overdue: 'En retard',
      cancelled: 'Annulée',
    };
    return (
      <span className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-full border ${styles[status as keyof typeof styles] || styles.draft}`}>
        {status === 'paid' && <CheckCircle className="w-3 h-3" />}
        {status === 'sent' && <Clock className="w-3 h-3" />}
        {status === 'overdue' && <AlertCircle className="w-3 h-3" />}
        {labels[status as keyof typeof labels] || 'Brouillon'}
      </span>
    );
  };

  // Load logo image and convert to base64
  const loadLogoAsBase64 = useCallback((): Promise<string> => {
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
      img.onerror = () => reject(new Error('Failed to load logo'));
      img.src = '/logo.png';
    });
  }, []);

  // Load watermark image and convert to base64 WITH TRANSPARENT BACKGROUND
  const loadWatermarkAsBase64 = useCallback((): Promise<string> => {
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
            // If pixel is white or near-white, make it transparent
            if (data[i] > 240 && data[i + 1] > 240 && data[i + 2] > 240) {
              data[i + 3] = 0; // Set alpha to 0 (transparent)
            }
          }
          ctx.putImageData(imageData, 0, 0);
          resolve(canvas.toDataURL('image/png'));
        } else {
          reject(new Error('Canvas context not available'));
        }
      };
      img.onerror = () => reject(new Error('Failed to load watermark'));
      img.src = '/watermark.png';
    });
  }, []);

  // Professional PDF Generator - EXACT replica of PLUMAX ENERGIE invoice
  const generatePDF = useCallback(async (invoice: Invoice, retryCount = 0): Promise<boolean> => {
    const maxRetries = 3;

    try {
      setDownloadingId(invoice.id);
      setDownloadError(null);

      if (!invoice || !invoice.invoiceNumber) {
        throw new Error('Données de facture invalides');
      }

      if (!invoice.items || invoice.items.length === 0) {
        throw new Error('La facture ne contient aucun article');
      }

      const totalHT = typeof invoice.totalHT === 'number' ? invoice.totalHT : 0;
      const totalTVA = typeof invoice.totalTVA === 'number' ? invoice.totalTVA : 0;
      const totalTTC = typeof invoice.totalTTC === 'number' ? invoice.totalTTC : 0;

      // Load logo
      let logoBase64 = '';
      try {
        logoBase64 = await loadLogoAsBase64();
      } catch (e) {
        console.warn('Logo not loaded:', e);
      }

      // Load watermark
      let watermarkBase64 = '';
      try {
        watermarkBase64 = await loadWatermarkAsBase64();
      } catch (e) {
        console.warn('Watermark not loaded:', e);
      }

      const doc = new jsPDF();
      const client = clients.find(c => c.id === invoice.clientId);
      const pageWidth = 210;
      const pageHeight = 297;
      const margin = 15;

      // ============ WATERMARK (Center of page, Large, Faded) ============
      if (watermarkBase64) {
        // Create a graphics state with low opacity for watermark effect
        const gState = (doc as any).GState({ opacity: 0.12 });
        doc.saveGraphicsState();
        (doc as any).setGState(gState);

        // Draw watermark in TRUE center of page (large size)
        const wmWidth = 100;
        const wmHeight = 100;
        const wmX = (pageWidth - wmWidth) / 2;
        const wmY = (pageHeight - wmHeight) / 2 + 20; // Centered vertically, moved down slightly
        doc.addImage(watermarkBase64, 'PNG', wmX, wmY, wmWidth, wmHeight);

        doc.restoreGraphicsState();
      }

      // Colors
      const redColor: [number, number, number] = [180, 0, 0];
      const blueColor: [number, number, number] = [0, 51, 102];

      // Format numbers - using space as thousand separator (matching original invoice)
      const formatNum = (n: number): string => {
        const fixed = n.toFixed(2);
        const parts = fixed.split('.');
        const intPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
        return intPart + ',' + parts[1];
      };

      // Format dates
      let dateStr = '';
      let dueDateStr = '';
      try { dateStr = format(new Date(invoice.date), 'dd/MM/yyyy'); } catch { dateStr = invoice.date || 'N/A'; }
      try { dueDateStr = format(new Date(invoice.dueDate), 'dd/MM/yyyy'); } catch { dueDateStr = invoice.dueDate || 'N/A'; }

      // ============ HEADER - Invoice Title (Top Right) ============
      // Title in BLACK - smaller font
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(0, 0, 0); // BLACK color
      doc.text(`Facture ${invoice.invoiceNumber}`, pageWidth - margin, 20, { align: 'right' });

      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(0, 0, 0);
      doc.text(`Date facturation : ${dateStr}`, pageWidth - margin, 28, { align: 'right' });
      doc.text(`Date échéance : ${dueDateStr}`, pageWidth - margin, 34, { align: 'right' });

      // ============ LOGO (Top Left) - Larger size ============
      if (logoBase64) {
        doc.addImage(logoBase64, 'PNG', margin, 10, 55, 27);
      }

      // ============ ÉMETTEUR SECTION (Left) ============
      const emetteurY = 45;
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 100, 100);
      doc.text('Émetteur', margin, emetteurY);

      // Émetteur box - Light gray background, NO border
      doc.setFillColor(245, 245, 245); // Light gray background
      doc.rect(margin, emetteurY + 3, 85, 40, 'F'); // 'F' = Fill only, no stroke

      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(0, 0, 0);
      doc.text('PLUMAX ENERGIE', margin + 3, emetteurY + 11);

      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.text('DOMICILIEE AU: 17 RUE HAROUN ERRACHID RCE', margin + 3, emetteurY + 18);
      doc.text('FIRDAOUSS BUR 3 KENITRA (M)', margin + 3, emetteurY + 23);
      doc.text('', margin + 3, emetteurY + 28);
      doc.text('Tél.: ' + COMPANY_INFO.phone, margin + 3, emetteurY + 28);
      doc.text('Email: ' + COMPANY_INFO.email, margin + 3, emetteurY + 33);
      doc.text('Web: ' + COMPANY_INFO.website, margin + 3, emetteurY + 38);

      // ============ ADRESSÉ À SECTION (Right) ============
      const adresseX = 105;
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 100, 100);
      doc.text('Adressé à', adresseX, emetteurY);

      // Adressé à box - Clear gray border
      doc.setDrawColor(150, 150, 150); // Clear gray line
      doc.setLineWidth(0.5);
      doc.rect(adresseX, emetteurY + 3, 90, 40, 'S'); // 'S' = Stroke only (border)

      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(0, 0, 0);
      doc.text(invoice.clientName || 'Client', adresseX + 3, emetteurY + 12);

      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      if (client?.address) {
        // Split long addresses
        const addressLines = doc.splitTextToSize(client.address, 82);
        let yPos = emetteurY + 19;
        addressLines.forEach((line: string) => {
          doc.text(line, adresseX + 3, yPos);
          yPos += 5;
        });
        doc.text('ICE: ' + (client?.ice || 'N/A'), adresseX + 3, yPos + 3);
      } else {
        doc.text('ICE: ' + (client?.ice || 'N/A'), adresseX + 3, emetteurY + 19);
      }

      // ============ TABLE HEADER NOTE ============
      const tableStartY = 100;
      doc.setFontSize(8);
      doc.setFont('helvetica', 'italic');
      doc.setTextColor(100, 100, 100);
      doc.text('Montants exprimés en Dirham', pageWidth - margin, tableStartY - 5, { align: 'right' });

      // ============ ITEMS TABLE ============
      const tableData = invoice.items.map(item => {
        const qty = typeof item.quantity === 'number' ? item.quantity : 0;
        const unitPrice = typeof item.unitPriceHT === 'number' ? item.unitPriceHT : 0;
        const itemTotalHT = typeof item.totalHT === 'number' ? item.totalHT : qty * unitPrice;
        const tvaRate = typeof item.tvaRate === 'number' ? item.tvaRate : 20;

        return [
          String(item.designation || 'Article'),
          `${tvaRate}%`,
          formatNum(unitPrice),
          String(qty),
          formatNum(itemTotalHT),
        ];
      });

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

      const tableEndY = (doc as any).lastAutoTable.finalY;

      // ============ PAYMENT CONDITIONS (Left) ============
      const conditionsY = 200;
      doc.setFontSize(7);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(0, 0, 0);
      doc.text('Conditions de règlement:', margin, conditionsY);
      doc.setFont('helvetica', 'normal');
      doc.text('A réception', margin + 38, conditionsY);

      doc.setFont('helvetica', 'bold');
      doc.text('Règlement par virement sur le compte bancaire suivant:', margin, conditionsY + 6);

      doc.setFontSize(7);
      doc.setFont('helvetica', 'normal');
      doc.text('Banque: ' + COMPANY_INFO.bank, margin, conditionsY + 11);
      doc.text('Numéro de compte: ' + COMPANY_INFO.bankAccount, margin, conditionsY + 15);
      doc.text('Nom du propriétaire du compte: ' + COMPANY_INFO.name, margin, conditionsY + 19);

      // ============ TOTALS TABLE (Right) ============
      const totalsTableY = conditionsY - 5;
      autoTable(doc, {
        startY: totalsTableY,
        margin: { left: 125, right: margin },
        head: [],
        body: [
          ['Total HT', formatNum(totalHT)],
          ['Total TVA 20%', formatNum(totalTVA)],
          ['Total TTC', formatNum(totalTTC)],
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
          // Make Total TTC row stand out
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
      doc.text('Montant à facturer: ' + numberToFrenchWords(Math.round(totalTTC)).toLowerCase(), pageWidth - margin, wordsY, { align: 'right' });

      // ============ FOOTER ============
      doc.setDrawColor(0, 0, 0);
      doc.setLineWidth(0.5);
      doc.line(margin, 277, pageWidth - margin, 277);

      doc.setFontSize(7);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(0, 0, 0);
      doc.text(`Siège social: PLUMAX ENERGIE - DOMICILIEE AU: 17 RUE HAROUN ERRACHID RCE FIRDAOUSS BUR 3 KENITRA (M), Maroc`, pageWidth / 2, 282, { align: 'center' });

      doc.setFont('helvetica', 'normal');
      doc.text(`Téléphone: ${COMPANY_INFO.phone} - ${COMPANY_INFO.website} - ${COMPANY_INFO.email}`, pageWidth / 2, 287, { align: 'center' });
      doc.text(`Capital de ${COMPANY_INFO.capital} - R.C.: ${COMPANY_INFO.rc} - Patente: ${COMPANY_INFO.patente}`, pageWidth / 2, 291, { align: 'center' });
      doc.text(`I.F.: ${COMPANY_INFO.if} - C.N.S.S.: ${COMPANY_INFO.cnss} - ICE: ${COMPANY_INFO.ice}`, pageWidth / 2, 295, { align: 'center' });

      // Page number
      doc.text('1 / 1', pageWidth - margin, 295, { align: 'right' });

      // Generate filename
      const safeFileName = `PLUMAX_ENERGIE_${invoice.invoiceNumber.replace(/[\/\\:*?"<>|]/g, '-')}_${formatNum(totalTTC)}.pdf`;

      // Save with blob
      const pdfBlob = doc.output('blob');
      const url = URL.createObjectURL(pdfBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = safeFileName;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();

      setTimeout(() => {
        URL.revokeObjectURL(url);
        document.body.removeChild(link);
      }, 100);

      toast.success(`Facture ${invoice.invoiceNumber} téléchargée!`);
      setDownloadingId(null);
      return true;

    } catch (error) {
      console.error('PDF generation error:', error);

      if (retryCount < maxRetries) {
        toast.loading(`Tentative ${retryCount + 1}/${maxRetries}...`, { duration: 1000 });
        await new Promise(resolve => setTimeout(resolve, 1000));
        return generatePDF(invoice, retryCount + 1);
      }

      const errorMessage = error instanceof Error ? error.message : 'Erreur génération PDF';
      setDownloadError(errorMessage);
      toast.error(errorMessage);
      setDownloadingId(null);
      return false;
    }
  }, [clients, formatCurrency, loadLogoAsBase64, loadWatermarkAsBase64]);

  // Retry download
  const retryDownload = useCallback((invoice: Invoice) => {
    setDownloadError(null);
    generatePDF(invoice);
  }, [generatePDF]);

  const handleDelete = (id: string) => {
    if (confirm('Etes-vous sur de vouloir supprimer cette facture?')) {
      deleteInvoice(id);
      toast.success('Facture supprimee');
    }
  };

  const handleStatusChange = (id: string, newStatus: Invoice['status']) => {
    const invoice = invoices.find(i => i.id === id);
    if (invoice) {
      updateInvoice({ ...invoice, status: newStatus });
      toast.success('Statut mis a jour');
    }
  };

  // Calculate totals
  const totalStats = useMemo(() => {
    const paid = salesInvoices.filter(i => i.status === 'paid');
    const pending = salesInvoices.filter(i => i.status === 'sent' || i.status === 'draft');
    const overdue = salesInvoices.filter(i => i.status === 'overdue');

    return {
      total: salesInvoices.length,
      totalAmount: salesInvoices.reduce((sum, inv) => sum + (inv.totalTTC || 0), 0),
      paidCount: paid.length,
      paidAmount: paid.reduce((sum, inv) => sum + (inv.totalTTC || 0), 0),
      pendingCount: pending.length,
      pendingAmount: pending.reduce((sum, inv) => sum + (inv.totalTTC || 0), 0),
      overdueCount: overdue.length,
    };
  }, [salesInvoices]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Factures de vente</h1>
          <p className="text-slate-400">Gerez vos factures clients - PLUMAX ENERGIE</p>
        </div>
        <button
          onClick={() => {
            setEditingInvoice(null);
            setShowCreator(true);
          }}
          className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:opacity-90 transition-opacity shadow-lg shadow-blue-500/30"
        >
          <Plus className="w-5 h-5" />
          Nouvelle Facture
        </button>
      </div>

      {/* Download Error Banner */}
      {downloadError && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-red-400" />
            <span className="text-red-400">{downloadError}</span>
          </div>
          <button
            onClick={() => setDownloadError(null)}
            className="p-1 hover:bg-red-500/20 rounded"
          >
            <X className="w-4 h-4 text-red-400" />
          </button>
        </div>
      )}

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
            <option value="sent">Envoyee</option>
            <option value="paid">Payee</option>
            <option value="overdue">En retard</option>
          </select>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-800/30 rounded-xl border border-slate-700/30 p-4">
          <p className="text-sm text-slate-400">Total factures</p>
          <p className="text-2xl font-bold text-white">{totalStats.total}</p>
          <p className="text-xs text-slate-500">{formatCurrency(totalStats.totalAmount)}</p>
        </div>
        <div className="bg-emerald-500/10 rounded-xl border border-emerald-500/30 p-4">
          <p className="text-sm text-slate-400">Payees</p>
          <p className="text-2xl font-bold text-emerald-400">{totalStats.paidCount}</p>
          <p className="text-xs text-emerald-500">{formatCurrency(totalStats.paidAmount)}</p>
        </div>
        <div className="bg-orange-500/10 rounded-xl border border-orange-500/30 p-4">
          <p className="text-sm text-slate-400">En attente</p>
          <p className="text-2xl font-bold text-orange-400">{totalStats.pendingCount}</p>
          <p className="text-xs text-orange-500">{formatCurrency(totalStats.pendingAmount)}</p>
        </div>
        <div className="bg-red-500/10 rounded-xl border border-red-500/30 p-4">
          <p className="text-sm text-slate-400">En retard</p>
          <p className="text-2xl font-bold text-red-400">{totalStats.overdueCount}</p>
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
                  Client
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Montant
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
              {salesInvoices.map((invoice) => (
                <tr key={invoice.id} className="hover:bg-slate-800/30 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-blue-500/20 rounded-lg">
                        <FileText className="w-5 h-5 text-blue-400" />
                      </div>
                      <span className="font-medium text-white">{invoice.invoiceNumber}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-white">{invoice.clientName || 'N/A'}</p>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-slate-300">
                      {(() => {
                        try {
                          return format(new Date(invoice.date), 'dd MMM yyyy', { locale: fr });
                        } catch {
                          return invoice.date || 'N/A';
                        }
                      })()}
                    </p>
                  </td>
                  <td className="px-6 py-4">
                    <p className="font-semibold text-white">{formatCurrency(invoice.totalTTC || 0)}</p>
                    <p className="text-xs text-slate-400">
                      HT: {formatCurrency(invoice.totalHT || 0)} | TVA: {formatCurrency(invoice.totalTVA || 0)}
                    </p>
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
                        onClick={() => generatePDF(invoice)}
                        disabled={downloadingId === invoice.id}
                        className="p-2 hover:bg-emerald-500/20 rounded-lg transition-colors disabled:opacity-50"
                        title="Telecharger PDF"
                      >
                        {downloadingId === invoice.id ? (
                          <Loader2 className="w-4 h-4 text-emerald-400 animate-spin" />
                        ) : (
                          <Download className="w-4 h-4 text-emerald-400" />
                        )}
                      </button>
                      <button
                        onClick={() => {
                          setEditingInvoice(invoice);
                          setShowCreator(true);
                        }}
                        className="p-2 hover:bg-blue-500/20 rounded-lg transition-colors"
                        title="Modifier"
                      >
                        <Edit2 className="w-4 h-4 text-blue-400" />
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

        {salesInvoices.length === 0 && (
          <div className="p-12 text-center">
            <FileText className="w-12 h-12 text-slate-600 mx-auto mb-4" />
            <p className="text-slate-400 mb-4">Aucune facture trouvee</p>
            <button
              onClick={() => setShowCreator(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Creer votre premiere facture
            </button>
          </div>
        )}
      </div>

      {/* View Invoice Modal */}
      {viewingInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-2xl bg-slate-900 rounded-2xl border border-slate-700/50 overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-slate-700/50 bg-gradient-to-r from-blue-500/10 to-slate-900">
              <div className="flex items-center gap-4">
                <img src="/logo.png" alt="PLUMAX" className="h-10" />
                <div>
                  <h2 className="text-xl font-bold text-white">Facture {viewingInvoice.invoiceNumber}</h2>
                  <p className="text-slate-400">{viewingInvoice.clientName || 'Client'}</p>
                </div>
              </div>
              <button
                onClick={() => setViewingInvoice(null)}
                className="p-2 hover:bg-slate-800 rounded-lg"
              >
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div className="p-6 space-y-6 max-h-[60vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-slate-400">Date</p>
                  <p className="text-white">
                    {(() => {
                      try {
                        return format(new Date(viewingInvoice.date), 'dd MMMM yyyy', { locale: fr });
                      } catch {
                        return viewingInvoice.date || 'N/A';
                      }
                    })()}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-slate-400">Echeance</p>
                  <p className="text-white">
                    {(() => {
                      try {
                        return format(new Date(viewingInvoice.dueDate), 'dd MMMM yyyy', { locale: fr });
                      } catch {
                        return viewingInvoice.dueDate || 'N/A';
                      }
                    })()}
                  </p>
                </div>
              </div>

              {viewingInvoice.description && (
                <div>
                  <p className="text-sm text-slate-400">Description</p>
                  <p className="text-white">{viewingInvoice.description}</p>
                </div>
              )}

              <div>
                <h3 className="text-sm font-semibold text-slate-400 mb-3">Articles</h3>
                <div className="space-y-2">
                  {viewingInvoice.items?.map((item) => (
                    <div key={item.id} className="flex justify-between p-3 bg-slate-800/50 rounded-lg">
                      <div>
                        <p className="text-white">{item.designation || 'Article'}</p>
                        <p className="text-sm text-slate-400">
                          {item.quantity || 0} x {formatCurrency(item.unitPriceHT || 0)} | TVA {item.tvaRate || 20}%
                        </p>
                      </div>
                      <p className="font-semibold text-white">{formatCurrency(item.totalHT || 0)}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-slate-700/50 pt-4 space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-400">Total HT</span>
                  <span className="text-white">{formatCurrency(viewingInvoice.totalHT || 0)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">TVA</span>
                  <span className="text-orange-400">{formatCurrency(viewingInvoice.totalTVA || 0)}</span>
                </div>
                <div className="flex justify-between text-lg font-bold pt-2 border-t border-slate-700/50">
                  <span className="text-blue-400">Total TTC</span>
                  <span className="text-blue-400">{formatCurrency(viewingInvoice.totalTTC || 0)}</span>
                </div>
                <p className="text-xs text-slate-500 italic pt-2">
                  {numberToFrenchWords(Math.round(viewingInvoice.totalTTC || 0))}
                </p>
              </div>
            </div>

            <div className="flex gap-3 p-6 border-t border-slate-700/50 bg-slate-800/30">
              <button
                onClick={() => generatePDF(viewingInvoice)}
                disabled={downloadingId === viewingInvoice.id}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:opacity-90 disabled:opacity-50"
              >
                {downloadingId === viewingInvoice.id ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Generation...
                  </>
                ) : (
                  <>
                    <Download className="w-5 h-5" />
                    Telecharger PDF
                  </>
                )}
              </button>
              <button
                onClick={() => generatePDF(viewingInvoice)}
                disabled={downloadingId === viewingInvoice.id}
                className="flex items-center justify-center gap-2 px-4 py-3 bg-slate-700 text-white rounded-xl hover:bg-slate-600 disabled:opacity-50"
              >
                <Printer className="w-5 h-5" />
                Imprimer
              </button>
              {viewingInvoice.status !== 'paid' && (
                <button
                  onClick={() => {
                    handleStatusChange(viewingInvoice.id, 'paid');
                    setViewingInvoice(null);
                  }}
                  className="flex items-center justify-center gap-2 px-4 py-3 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700"
                >
                  <CheckCircle className="w-5 h-5" />
                  Payee
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Invoice Creator Modal */}
      {showCreator && (
        <InvoiceCreator
          onClose={() => {
            setShowCreator(false);
            setEditingInvoice(null);
          }}
          editingInvoice={editingInvoice}
        />
      )}
    </div>
  );
}
