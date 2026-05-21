import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Invoice, Client, Supplier, DashboardStats } from '../types';
import { supabase } from '../lib/supabase';
import toast from 'react-hot-toast';

interface DataContextType {
  invoices: Invoice[];
  clients: Client[];
  suppliers: Supplier[];
  stats: DashboardStats;
  loading: boolean;
  addInvoice: (invoice: Invoice) => void;
  updateInvoice: (id: string, invoice: Partial<Invoice>) => void;
  deleteInvoice: (id: string) => void;
  addClient: (client: Client) => void;
  updateClient: (id: string, client: Partial<Client>) => void;
  deleteClient: (id: string) => void;
  addSupplier: (supplier: Supplier) => void;
  updateSupplier: (id: string, supplier: Partial<Supplier>) => void;
  deleteSupplier: (id: string) => void;
  refreshStats: () => void;
  refreshData: () => Promise<void>;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export function DataProvider({ children }: { children: ReactNode }) {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<DashboardStats>({
    totalRevenue: 0,
    totalExpenses: 0,
    netProfit: 0,
    tvaCollectee: 0,
    tvaDeductible: 0,
    tvaAPayer: 0,
    pendingInvoices: 0,
    overdueInvoices: 0,
    activeClients: 0,
    activeSuppliers: 0,
  });

  // Fetch data from Supabase
  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch clients
      const { data: clientsData, error: clientsError } = await supabase
        .from('clients')
        .select('*')
        .order('created_at', { ascending: false });

      if (clientsError) throw clientsError;

      // Fetch suppliers
      const { data: suppliersData, error: suppliersError } = await supabase
        .from('suppliers')
        .select('*')
        .order('created_at', { ascending: false });

      if (suppliersError) throw suppliersError;

      // Fetch sales invoices
      const { data: salesData, error: salesError } = await supabase
        .from('sales_invoices')
        .select('*')
        .order('invoice_date', { ascending: false });

      if (salesError) throw salesError;

      // Fetch purchase invoices
      const { data: purchaseData, error: purchaseError } = await supabase
        .from('purchase_invoices')
        .select('*')
        .order('invoice_date', { ascending: false });

      if (purchaseError) throw purchaseError;

      // Transform clients data
      const transformedClients: Client[] = (clientsData || []).map(c => ({
        id: c.id,
        name: c.name,
        address: c.address || '',
        city: c.city || '',
        ice: c.ice || '',
        phone: c.phone || '',
        email: c.email || '',
      }));

      // Transform suppliers data
      const transformedSuppliers: Supplier[] = (suppliersData || []).map(s => ({
        id: s.id,
        name: s.name,
        address: s.address || '',
        city: s.city || '',
        ice: s.ice || '',
        phone: s.phone || '',
        email: s.email || '',
      }));

      // Transform sales invoices
      const salesInvoices: Invoice[] = (salesData || []).map(inv => ({
        id: inv.id,
        number: inv.invoice_number,
        type: 'sales' as const,
        clientId: inv.client_id,
        clientName: inv.client_name || '',
        date: inv.invoice_date,
        dueDate: inv.due_date || inv.invoice_date,
        items: inv.items || [],
        totalHT: Number(inv.subtotal) || 0,
        totalTVA: Number(inv.tva_amount) || 0,
        totalTTC: Number(inv.total_ttc) || 0,
        status: inv.status as 'draft' | 'sent' | 'paid' | 'overdue',
        createdAt: inv.created_at,
        updatedAt: inv.created_at,
      }));

      // Transform purchase invoices
      const purchaseInvoices: Invoice[] = (purchaseData || []).map(inv => ({
        id: inv.id,
        number: inv.invoice_number,
        type: 'purchase' as const,
        supplierId: inv.supplier_id,
        supplierName: inv.supplier_name || '',
        date: inv.invoice_date,
        dueDate: inv.due_date || inv.invoice_date,
        items: inv.items || [],
        totalHT: Number(inv.subtotal) || 0,
        totalTVA: Number(inv.tva_amount) || 0,
        totalTTC: Number(inv.total_ttc) || 0,
        status: inv.status as 'draft' | 'sent' | 'paid' | 'overdue',
        createdAt: inv.created_at,
        updatedAt: inv.created_at,
      }));

      setClients(transformedClients);
      setSuppliers(transformedSuppliers);
      setInvoices([...salesInvoices, ...purchaseInvoices]);

    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Erreur lors du chargement des données');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    refreshStats();
  }, [invoices, clients, suppliers]);

  const refreshData = async () => {
    await fetchData();
  };

  const refreshStats = () => {
    const salesInvoices = invoices.filter(inv => inv.type === 'sales');
    const purchaseInvoices = invoices.filter(inv => inv.type === 'purchase');

    const totalRevenue = salesInvoices.reduce((sum, inv) => sum + inv.totalHT, 0);
    const totalExpenses = purchaseInvoices.reduce((sum, inv) => sum + inv.totalHT, 0);
    const tvaCollectee = salesInvoices.reduce((sum, inv) => sum + inv.totalTVA, 0);
    const tvaDeductible = purchaseInvoices.reduce((sum, inv) => sum + inv.totalTVA, 0);

    setStats({
      totalRevenue,
      totalExpenses,
      netProfit: totalRevenue - totalExpenses,
      tvaCollectee,
      tvaDeductible,
      tvaAPayer: tvaCollectee - tvaDeductible,
      pendingInvoices: invoices.filter(inv => inv.status === 'sent').length,
      overdueInvoices: invoices.filter(inv => inv.status === 'overdue').length,
      activeClients: clients.length,
      activeSuppliers: suppliers.length,
    });
  };

  const addInvoice = async (invoice: Invoice) => {
    try {
      if (invoice.type === 'sales') {
        const { error } = await supabase.from('sales_invoices').insert({
          invoice_number: invoice.number,
          client_id: invoice.clientId,
          client_name: invoice.clientName,
          invoice_date: invoice.date,
          due_date: invoice.dueDate,
          items: invoice.items,
          subtotal: invoice.totalHT,
          tva_amount: invoice.totalTVA,
          total_ttc: invoice.totalTTC,
          status: invoice.status,
        });
        if (error) throw error;
      } else {
        const { error } = await supabase.from('purchase_invoices').insert({
          invoice_number: invoice.number,
          supplier_id: invoice.supplierId,
          supplier_name: invoice.supplierName,
          invoice_date: invoice.date,
          due_date: invoice.dueDate,
          items: invoice.items,
          subtotal: invoice.totalHT,
          tva_amount: invoice.totalTVA,
          total_ttc: invoice.totalTTC,
          status: invoice.status,
        });
        if (error) throw error;
      }
      await fetchData();
      toast.success('Facture ajoutée avec succès');
    } catch (error) {
      console.error('Error adding invoice:', error);
      toast.error('Erreur lors de l\'ajout de la facture');
    }
  };

  const updateInvoice = async (id: string, updates: Partial<Invoice>) => {
    try {
      const invoice = invoices.find(inv => inv.id === id);
      if (!invoice) return;

      const table = invoice.type === 'sales' ? 'sales_invoices' : 'purchase_invoices';
      const { error } = await supabase.from(table).update({
        invoice_number: updates.number,
        invoice_date: updates.date,
        due_date: updates.dueDate,
        items: updates.items,
        subtotal: updates.totalHT,
        tva_amount: updates.totalTVA,
        total_ttc: updates.totalTTC,
        status: updates.status,
      }).eq('id', id);

      if (error) throw error;
      await fetchData();
      toast.success('Facture mise à jour');
    } catch (error) {
      console.error('Error updating invoice:', error);
      toast.error('Erreur lors de la mise à jour');
    }
  };

  const deleteInvoice = async (id: string) => {
    try {
      const invoice = invoices.find(inv => inv.id === id);
      if (!invoice) return;

      const table = invoice.type === 'sales' ? 'sales_invoices' : 'purchase_invoices';
      const { error } = await supabase.from(table).delete().eq('id', id);

      if (error) throw error;
      await fetchData();
      toast.success('Facture supprimée');
    } catch (error) {
      console.error('Error deleting invoice:', error);
      toast.error('Erreur lors de la suppression');
    }
  };

  const addClient = async (client: Client) => {
    try {
      const { error } = await supabase.from('clients').insert({
        name: client.name,
        address: client.address,
        city: client.city,
        ice: client.ice,
        phone: client.phone,
        email: client.email,
      });
      if (error) throw error;
      await fetchData();
      toast.success('Client ajouté avec succès');
    } catch (error) {
      console.error('Error adding client:', error);
      toast.error('Erreur lors de l\'ajout du client');
    }
  };

  const updateClient = async (id: string, updates: Partial<Client>) => {
    try {
      const { error } = await supabase.from('clients').update(updates).eq('id', id);
      if (error) throw error;
      await fetchData();
      toast.success('Client mis à jour');
    } catch (error) {
      console.error('Error updating client:', error);
      toast.error('Erreur lors de la mise à jour');
    }
  };

  const deleteClient = async (id: string) => {
    try {
      const { error } = await supabase.from('clients').delete().eq('id', id);
      if (error) throw error;
      await fetchData();
      toast.success('Client supprimé');
    } catch (error) {
      console.error('Error deleting client:', error);
      toast.error('Erreur lors de la suppression');
    }
  };

  const addSupplier = async (supplier: Supplier) => {
    try {
      const { error } = await supabase.from('suppliers').insert({
        name: supplier.name,
        address: supplier.address,
        city: supplier.city,
        ice: supplier.ice,
        phone: supplier.phone,
        email: supplier.email,
      });
      if (error) throw error;
      await fetchData();
      toast.success('Fournisseur ajouté avec succès');
    } catch (error) {
      console.error('Error adding supplier:', error);
      toast.error('Erreur lors de l\'ajout du fournisseur');
    }
  };

  const updateSupplier = async (id: string, updates: Partial<Supplier>) => {
    try {
      const { error } = await supabase.from('suppliers').update(updates).eq('id', id);
      if (error) throw error;
      await fetchData();
      toast.success('Fournisseur mis à jour');
    } catch (error) {
      console.error('Error updating supplier:', error);
      toast.error('Erreur lors de la mise à jour');
    }
  };

  const deleteSupplier = async (id: string) => {
    try {
      const { error } = await supabase.from('suppliers').delete().eq('id', id);
      if (error) throw error;
      await fetchData();
      toast.success('Fournisseur supprimé');
    } catch (error) {
      console.error('Error deleting supplier:', error);
      toast.error('Erreur lors de la suppression');
    }
  };

  return (
    <DataContext.Provider value={{
      invoices,
      clients,
      suppliers,
      stats,
      loading,
      addInvoice,
      updateInvoice,
      deleteInvoice,
      addClient,
      updateClient,
      deleteClient,
      addSupplier,
      updateSupplier,
      deleteSupplier,
      refreshStats,
      refreshData,
    }}>
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const context = useContext(DataContext);
  if (context === undefined) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
}
