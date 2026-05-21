import { useState, useEffect, useRef } from 'react';
import {
  Plus,
  Trash2,
  Save,
  Printer,
  Download,
  Calculator,
  FileText,
  X,
  Building2,
  Calendar,
  Hash,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { Invoice, InvoiceItem, Client, TVA_RATES } from '../types';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import toast from 'react-hot-toast';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

interface InvoiceCreatorProps {
  onClose: () => void;
  editingInvoice?: Invoice | null;
}

// Company Information
const COMPANY_INFO = {
  name: 'PLUMAX ENERGIE',
  address: '17 RUE HAROUN ERRACHID RCE FIRDAOUSS BUR 3 KENITRA (M)',
  phone: '0665111880',
  email: 'Hakim.chouibi@plumax-energie.com',
  website: 'plumax-energie.com',
  ice: '003603133000007',
  bank: 'Société Générale',
  bankAccount: '022 330 0 00128 00 298990 22 63',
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

export default function InvoiceCreator({ onClose, editingInvoice }: InvoiceCreatorProps) {
  const { clients, addInvoice, updateInvoice } = useData();
  const printRef = useRef<HTMLDivElement>(null);

  const [formData, setFormData] = useState({
    invoiceNumber: '',
    date: format(new Date(), 'yyyy-MM-dd'),
    dueDate: format(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd'),
    clientId: '',
    description: '',
    paymentMethod: 'virement',
    status: 'draft' as const,
  });

  const [items, setItems] = useState<InvoiceItem[]>([
    {
      id: '1',
      designation: '',
      quantity: 1,
      unitPriceHT: 0,
      tvaRate: 20,
      totalHT: 0,
      totalTVA: 0,
      totalTTC: 0,
    },
  ]);

  const [selectedClient, setSelectedClient] = useState<Client | null>(null);

  // Generate invoice number
  useEffect(() => {
    if (!editingInvoice) {
      const now = new Date();
      const year = now.getFullYear().toString().slice(-2);
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const day = String(now.getDate()).padStart(2, '0');
      const random = Math.floor(Math.random() * 100).toString().padStart(2, '0');
      setFormData(prev => ({
        ...prev,
        invoiceNumber: `E${random}/${year}-${month}${day}`,
      }));
    }
  }, [editingInvoice]);

  // Load editing invoice
  useEffect(() => {
    if (editingInvoice) {
      setFormData({
        invoiceNumber: editingInvoice.invoiceNumber,
        date: editingInvoice.date,
        dueDate: editingInvoice.dueDate,
        clientId: editingInvoice.clientId,
        description: editingInvoice.description || '',
        paymentMethod: 'virement',
        status: editingInvoice.status,
      });
      setItems(editingInvoice.items);
      const client = clients.find(c => c.id === editingInvoice.clientId);
      setSelectedClient(client || null);
    }
  }, [editingInvoice, clients]);

  // Update client when selected
  useEffect(() => {
    if (formData.clientId) {
      const client = clients.find(c => c.id === formData.clientId);
      setSelectedClient(client || null);
    }
  }, [formData.clientId, clients]);

  // Calculate item totals
  const calculateItemTotals = (item: InvoiceItem): InvoiceItem => {
    const totalHT = item.quantity * item.unitPriceHT;
    const totalTVA = totalHT * (item.tvaRate / 100);
    const totalTTC = totalHT + totalTVA;
    return { ...item, totalHT, totalTVA, totalTTC };
  };

  // Update item
  const updateItem = (index: number, field: keyof InvoiceItem, value: any) => {
    setItems(prev => {
      const newItems = [...prev];
      newItems[index] = { ...newItems[index], [field]: value };
      newItems[index] = calculateItemTotals(newItems[index]);
      return newItems;
    });
  };

  // Add item
  const addItem = () => {
    setItems(prev => [
      ...prev,
      {
        id: Date.now().toString(),
        designation: '',
        quantity: 1,
        unitPriceHT: 0,
        tvaRate: 20,
        totalHT: 0,
        totalTVA: 0,
        totalTTC: 0,
      },
    ]);
  };

  // Remove item
  const removeItem = (index: number) => {
    if (items.length > 1) {
      setItems(prev => prev.filter((_, i) => i !== index));
    }
  };

  // Calculate totals
  const totals = items.reduce(
    (acc, item) => ({
      totalHT: acc.totalHT + item.totalHT,
      totalTVA: acc.totalTVA + item.totalTVA,
      totalTTC: acc.totalTTC + item.totalTTC,
    }),
    { totalHT: 0, totalTVA: 0, totalTTC: 0 }
  );

  // Group TVA by rate
  const tvaByRate = items.reduce((acc, item) => {
    const rate = item.tvaRate;
    if (!acc[rate]) acc[rate] = 0;
    acc[rate] += item.totalTVA;
    return acc;
  }, {} as Record<number, number>);

  // Format currency
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('fr-MA', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value) + ' MAD';
  };

  // Save invoice
  const handleSave = () => {
    if (!formData.clientId) {
      toast.error('Veuillez sélectionner un client');
      return;
    }

    if (items.some(item => !item.designation || item.quantity <= 0)) {
      toast.error('Veuillez remplir tous les articles correctement');
      return;
    }

    const invoiceData: Invoice = {
      id: editingInvoice?.id || Date.now().toString(),
      invoiceNumber: formData.invoiceNumber,
      date: formData.date,
      dueDate: formData.dueDate,
      clientId: formData.clientId,
      clientName: selectedClient?.name || '',
      supplierId: '',
      supplierName: '',
      type: 'sales',
      status: formData.status,
      items,
      totalHT: totals.totalHT,
      totalTVA: totals.totalTVA,
      totalTTC: totals.totalTTC,
      description: formData.description,
    };

    if (editingInvoice) {
      updateInvoice(invoiceData);
      toast.success('Facture mise à jour avec succès');
    } else {
      addInvoice(invoiceData);
      toast.success('Facture créée avec succès');
    }

    onClose();
  };

  // Generate PDF
  const generatePDF = () => {
    const doc = new jsPDF();

    // Colors
    const primaryColor: [number, number, number] = [30, 64, 175]; // Blue
    const accentColor: [number, number, number] = [220, 38, 38]; // Red

    // Header background
    doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.rect(0, 0, 210, 45, 'F');

    // Logo area - PLUMAX text styled
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(28);
    doc.setFont('helvetica', 'bold');
    doc.text('PLU', 20, 22);
    doc.setTextColor(accentColor[0], accentColor[1], accentColor[2]);
    doc.text('MAX', 44, 22);

    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    doc.text('ENERGIE', 20, 30);

    // Company info in header
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(8);
    doc.text(COMPANY_INFO.address, 20, 38);
    doc.text(`Tél: ${COMPANY_INFO.phone} | Email: ${COMPANY_INFO.email}`, 20, 43);

    // Invoice title
    doc.setTextColor(accentColor[0], accentColor[1], accentColor[2]);
    doc.setFontSize(24);
    doc.setFont('helvetica', 'bold');
    doc.text('FACTURE', 150, 25, { align: 'center' });

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(11);
    doc.text(`N° ${formData.invoiceNumber}`, 150, 33, { align: 'center' });
    doc.text(`Date: ${format(new Date(formData.date), 'dd/MM/yyyy')}`, 150, 40, { align: 'center' });

    // Client box
    doc.setFillColor(245, 245, 245);
    doc.roundedRect(15, 52, 85, 35, 3, 3, 'F');

    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text('ADRESSÉ À:', 20, 60);

    doc.setTextColor(0, 0, 0);
    doc.setFontSize(11);
    doc.text(selectedClient?.name || '', 20, 68);

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    if (selectedClient) {
      doc.text(selectedClient.address, 20, 74);
      doc.text(selectedClient.city, 20, 80);
      doc.text(`ICE: ${selectedClient.ice}`, 20, 86);
    }

    // Payment info box
    doc.setFillColor(245, 245, 245);
    doc.roundedRect(110, 52, 85, 35, 3, 3, 'F');

    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text('INFORMATIONS:', 115, 60);

    doc.setTextColor(0, 0, 0);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text(`Échéance: ${format(new Date(formData.dueDate), 'dd/MM/yyyy')}`, 115, 68);
    doc.text(`ICE Émetteur: ${COMPANY_INFO.ice}`, 115, 74);
    doc.text(`Mode de paiement: Virement`, 115, 80);

    // Description
    if (formData.description) {
      doc.setFontSize(10);
      doc.setTextColor(80, 80, 80);
      doc.text(formData.description, 20, 98);
    }

    // Items table
    const tableData = items.map(item => [
      item.designation,
      `${item.tvaRate}%`,
      formatCurrency(item.unitPriceHT),
      item.quantity.toString(),
      formatCurrency(item.totalHT),
    ]);

    (doc as any).autoTable({
      startY: formData.description ? 105 : 95,
      head: [['Désignation', 'TVA', 'P.U. HT', 'Qté', 'Total HT']],
      body: tableData,
      theme: 'striped',
      headStyles: {
        fillColor: primaryColor,
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 10,
      },
      bodyStyles: {
        fontSize: 9,
      },
      alternateRowStyles: {
        fillColor: [250, 250, 250],
      },
      columnStyles: {
        0: { cellWidth: 70 },
        1: { cellWidth: 20, halign: 'center' },
        2: { cellWidth: 35, halign: 'right' },
        3: { cellWidth: 20, halign: 'center' },
        4: { cellWidth: 35, halign: 'right' },
      },
    });

    const finalY = (doc as any).lastAutoTable.finalY + 10;

    // Totals section
    const totalsX = 120;

    doc.setFillColor(245, 245, 245);
    doc.roundedRect(totalsX - 5, finalY - 5, 80, 45, 3, 3, 'F');

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(0, 0, 0);

    doc.text('Total HT:', totalsX, finalY + 5);
    doc.text(formatCurrency(totals.totalHT), 190, finalY + 5, { align: 'right' });

    // TVA breakdown
    let yOffset = 12;
    Object.entries(tvaByRate).forEach(([rate, amount]) => {
      if (amount > 0) {
        doc.text(`TVA ${rate}%:`, totalsX, finalY + yOffset);
        doc.text(formatCurrency(amount), 190, finalY + yOffset, { align: 'right' });
        yOffset += 7;
      }
    });

    // Total TTC
    doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.roundedRect(totalsX - 5, finalY + yOffset, 80, 12, 2, 2, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('Total TTC:', totalsX, finalY + yOffset + 8);
    doc.text(formatCurrency(totals.totalTTC), 190, finalY + yOffset + 8, { align: 'right' });

    // Amount in words
    const amountWordsY = finalY + yOffset + 25;
    doc.setTextColor(0, 0, 0);
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9);
    doc.text(`Montant en lettres: ${numberToFrenchWords(Math.round(totals.totalTTC))}`, 20, amountWordsY);

    // Bank info
    const bankY = amountWordsY + 15;
    doc.setFillColor(250, 250, 250);
    doc.roundedRect(15, bankY - 5, 100, 30, 3, 3, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text('Règlement par virement bancaire:', 20, bankY + 3);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(8);
    doc.text(`Banque: ${COMPANY_INFO.bank}`, 20, bankY + 10);
    doc.text(`N° Compte: ${COMPANY_INFO.bankAccount}`, 20, bankY + 16);
    doc.text(`Titulaire: ${COMPANY_INFO.name}`, 20, bankY + 22);

    // Footer
    doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.rect(0, 280, 210, 17, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(8);
    doc.text(`${COMPANY_INFO.name} | ${COMPANY_INFO.address}`, 105, 287, { align: 'center' });
    doc.text(`Tél: ${COMPANY_INFO.phone} | Web: ${COMPANY_INFO.website} | ICE: ${COMPANY_INFO.ice}`, 105, 293, { align: 'center' });

    // Save
    doc.save(`Facture_${formData.invoiceNumber.replace(/\//g, '-')}.pdf`);
    toast.success('PDF généré avec succès');
  };

  // Print invoice
  const handlePrint = () => {
    generatePDF();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-slate-900 rounded-2xl border border-slate-700 w-full max-w-6xl max-h-[95vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-700 bg-gradient-to-r from-blue-900/50 to-slate-900">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-700 rounded-xl flex items-center justify-center">
              <FileText className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">
                {editingInvoice ? 'Modifier la Facture' : 'Créer une Nouvelle Facture'}
              </h2>
              <p className="text-sm text-slate-400">PLUMAX ENERGIE - Système de Facturation</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column - Invoice Details */}
            <div className="lg:col-span-2 space-y-6">
              {/* Invoice Header Info */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    <Hash className="w-4 h-4 inline mr-1" />
                    Numéro de Facture
                  </label>
                  <input
                    type="text"
                    value={formData.invoiceNumber}
                    onChange={(e) => setFormData(prev => ({ ...prev, invoiceNumber: e.target.value }))}
                    className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    <Calendar className="w-4 h-4 inline mr-1" />
                    Date de Facture
                  </label>
                  <input
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData(prev => ({ ...prev, date: e.target.value }))}
                    className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    <Calendar className="w-4 h-4 inline mr-1" />
                    Date d'Échéance
                  </label>
                  <input
                    type="date"
                    value={formData.dueDate}
                    onChange={(e) => setFormData(prev => ({ ...prev, dueDate: e.target.value }))}
                    className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Client Selection */}
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  <Building2 className="w-4 h-4 inline mr-1" />
                  Client
                </label>
                <select
                  value={formData.clientId}
                  onChange={(e) => setFormData(prev => ({ ...prev, clientId: e.target.value }))}
                  className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                >
                  <option value="">Sélectionner un client</option>
                  {clients.map(client => (
                    <option key={client.id} value={client.id}>
                      {client.name} - ICE: {client.ice}
                    </option>
                  ))}
                </select>
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Description / Objet
                </label>
                <input
                  type="text"
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Ex: Fabrication des poteaux selon les spécifications suivantes"
                  className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {/* Items Table */}
              <div className="bg-slate-800/50 rounded-xl border border-slate-700 overflow-hidden">
                <div className="p-4 border-b border-slate-700 flex items-center justify-between">
                  <h3 className="font-semibold text-white">Articles / Prestations</h3>
                  <button
                    onClick={addItem}
                    className="flex items-center gap-2 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
                  >
                    <Plus className="w-4 h-4" />
                    Ajouter
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-slate-800">
                        <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase">Désignation</th>
                        <th className="px-4 py-3 text-center text-xs font-semibold text-slate-400 uppercase w-24">TVA</th>
                        <th className="px-4 py-3 text-right text-xs font-semibold text-slate-400 uppercase w-32">P.U. HT</th>
                        <th className="px-4 py-3 text-center text-xs font-semibold text-slate-400 uppercase w-20">Qté</th>
                        <th className="px-4 py-3 text-right text-xs font-semibold text-slate-400 uppercase w-32">Total HT</th>
                        <th className="px-4 py-3 w-12"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-700">
                      {items.map((item, index) => (
                        <tr key={item.id} className="hover:bg-slate-800/50">
                          <td className="px-4 py-2">
                            <input
                              type="text"
                              value={item.designation}
                              onChange={(e) => updateItem(index, 'designation', e.target.value)}
                              placeholder="Description du produit/service"
                              className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                            />
                          </td>
                          <td className="px-4 py-2">
                            <select
                              value={item.tvaRate}
                              onChange={(e) => updateItem(index, 'tvaRate', Number(e.target.value))}
                              className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white text-sm text-center focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                            >
                              {TVA_RATES.map(rate => (
                                <option key={rate.value} value={rate.value}>{rate.value}%</option>
                              ))}
                            </select>
                          </td>
                          <td className="px-4 py-2">
                            <input
                              type="number"
                              value={item.unitPriceHT || ''}
                              onChange={(e) => updateItem(index, 'unitPriceHT', Number(e.target.value))}
                              placeholder="0.00"
                              step="0.01"
                              className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white text-sm text-right focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                            />
                          </td>
                          <td className="px-4 py-2">
                            <input
                              type="number"
                              value={item.quantity || ''}
                              onChange={(e) => updateItem(index, 'quantity', Number(e.target.value))}
                              min="1"
                              className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white text-sm text-center focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                            />
                          </td>
                          <td className="px-4 py-2 text-right">
                            <span className="text-white font-medium">{formatCurrency(item.totalHT)}</span>
                          </td>
                          <td className="px-4 py-2">
                            <button
                              onClick={() => removeItem(index)}
                              disabled={items.length === 1}
                              className="p-2 text-red-400 hover:bg-red-500/20 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Right Column - Summary */}
            <div className="space-y-6">
              {/* Company Card */}
              <div className="bg-gradient-to-br from-blue-900/50 to-slate-800 rounded-xl border border-blue-500/30 p-4">
                <div className="flex items-center gap-3 mb-3">
                  <img
                    src="/logo.png"
                    alt="PLUMAX ENERGIE"
                    className="h-10 w-auto"
                  />
                </div>
                <p className="text-xs text-slate-400">{COMPANY_INFO.address}</p>
                <p className="text-xs text-slate-400">ICE: {COMPANY_INFO.ice}</p>
              </div>

              {/* Client Info */}
              {selectedClient && (
                <div className="bg-slate-800/50 rounded-xl border border-slate-700 p-4">
                  <h4 className="text-sm font-semibold text-slate-300 mb-2">Client Sélectionné</h4>
                  <p className="text-white font-medium">{selectedClient.name}</p>
                  <p className="text-sm text-slate-400">{selectedClient.address}</p>
                  <p className="text-sm text-slate-400">{selectedClient.city}</p>
                  <p className="text-sm text-blue-400">ICE: {selectedClient.ice}</p>
                </div>
              )}

              {/* Totals */}
              <div className="bg-slate-800/50 rounded-xl border border-slate-700 p-4 space-y-3">
                <h4 className="text-sm font-semibold text-slate-300 flex items-center gap-2">
                  <Calculator className="w-4 h-4" />
                  Récapitulatif
                </h4>

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-400">Total HT</span>
                    <span className="text-white font-medium">{formatCurrency(totals.totalHT)}</span>
                  </div>

                  {Object.entries(tvaByRate).map(([rate, amount]) => (
                    amount > 0 && (
                      <div key={rate} className="flex justify-between text-sm">
                        <span className="text-slate-400">TVA {rate}%</span>
                        <span className="text-orange-400">{formatCurrency(amount)}</span>
                      </div>
                    )
                  ))}

                  <div className="border-t border-slate-600 pt-2">
                    <div className="flex justify-between">
                      <span className="text-slate-300 font-semibold">Total TVA</span>
                      <span className="text-orange-400 font-semibold">{formatCurrency(totals.totalTVA)}</span>
                    </div>
                  </div>

                  <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-lg p-3 -mx-1">
                    <div className="flex justify-between">
                      <span className="text-white font-bold">Total TTC</span>
                      <span className="text-white font-bold text-lg">{formatCurrency(totals.totalTTC)}</span>
                    </div>
                  </div>
                </div>

                {/* Amount in words */}
                <div className="pt-2 border-t border-slate-600">
                  <p className="text-xs text-slate-400 italic">
                    {numberToFrenchWords(Math.round(totals.totalTTC))}
                  </p>
                </div>
              </div>

              {/* Bank Info */}
              <div className="bg-slate-800/50 rounded-xl border border-slate-700 p-4">
                <h4 className="text-sm font-semibold text-slate-300 mb-2">Coordonnées Bancaires</h4>
                <p className="text-xs text-slate-400">Banque: {COMPANY_INFO.bank}</p>
                <p className="text-xs text-slate-400 break-all">N°: {COMPANY_INFO.bankAccount}</p>
                <p className="text-xs text-slate-400">Titulaire: {COMPANY_INFO.name}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between p-6 border-t border-slate-700 bg-slate-800/50">
          <button
            onClick={onClose}
            className="px-6 py-3 bg-slate-700 text-white rounded-xl hover:bg-slate-600 transition-colors"
          >
            Annuler
          </button>

          <div className="flex items-center gap-3">
            <button
              onClick={generatePDF}
              className="flex items-center gap-2 px-6 py-3 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-colors"
            >
              <Download className="w-5 h-5" />
              Exporter PDF
            </button>
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 px-6 py-3 bg-orange-600 text-white rounded-xl hover:bg-orange-700 transition-colors"
            >
              <Printer className="w-5 h-5" />
              Imprimer
            </button>
            <button
              onClick={handleSave}
              className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors"
            >
              <Save className="w-5 h-5" />
              {editingInvoice ? 'Mettre à jour' : 'Enregistrer'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
