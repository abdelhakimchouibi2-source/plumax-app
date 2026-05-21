import { useState } from 'react';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  Users,
  Building2,
  Phone,
  Mail,
  MapPin,
  X,
  FileText,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { Client } from '../types';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import toast from 'react-hot-toast';

export default function Clients() {
  const { clients, invoices, addClient, updateClient, deleteClient } = useData();
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);

  const filteredClients = clients.filter(client =>
    client.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    client.city.toLowerCase().includes(searchTerm.toLowerCase()) ||
    client.ice.includes(searchTerm)
  );

  const getClientStats = (clientId: string) => {
    const clientInvoices = invoices.filter(inv => inv.clientId === clientId && inv.type === 'sales');
    const totalRevenue = clientInvoices.reduce((sum, inv) => sum + inv.totalTTC, 0);
    const pendingAmount = clientInvoices
      .filter(inv => inv.status === 'sent' || inv.status === 'overdue')
      .reduce((sum, inv) => sum + inv.totalTTC, 0);
    return { invoiceCount: clientInvoices.length, totalRevenue, pendingAmount };
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('fr-MA', {
      style: 'currency',
      currency: 'MAD',
      minimumFractionDigits: 0,
    }).format(value);
  };

  const handleDelete = (id: string) => {
    const hasInvoices = invoices.some(inv => inv.clientId === id);
    if (hasInvoices) {
      toast.error('Impossible de supprimer ce client car il a des factures associées');
      return;
    }
    if (confirm('Êtes-vous sûr de vouloir supprimer ce client?')) {
      deleteClient(id);
      toast.success('Client supprimé');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Clients</h1>
          <p className="text-slate-400">Gérez votre portefeuille clients</p>
        </div>
        <button
          onClick={() => {
            setEditingClient(null);
            setShowModal(true);
          }}
          className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-xl hover:opacity-90 transition-opacity"
        >
          <Plus className="w-5 h-5" />
          Nouveau client
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-orange-500/10 rounded-xl border border-orange-500/30 p-4">
          <p className="text-sm text-slate-400">Total clients</p>
          <p className="text-2xl font-bold text-orange-400">{clients.length}</p>
        </div>
        <div className="bg-emerald-500/10 rounded-xl border border-emerald-500/30 p-4">
          <p className="text-sm text-slate-400">Chiffre d'affaires</p>
          <p className="text-xl font-bold text-emerald-400">
            {formatCurrency(clients.reduce((sum, c) => sum + getClientStats(c.id).totalRevenue, 0))}
          </p>
        </div>
        <div className="bg-cyan-500/10 rounded-xl border border-cyan-500/30 p-4">
          <p className="text-sm text-slate-400">Factures émises</p>
          <p className="text-2xl font-bold text-cyan-400">
            {clients.reduce((sum, c) => sum + getClientStats(c.id).invoiceCount, 0)}
          </p>
        </div>
        <div className="bg-purple-500/10 rounded-xl border border-purple-500/30 p-4">
          <p className="text-sm text-slate-400">En attente</p>
          <p className="text-xl font-bold text-purple-400">
            {formatCurrency(clients.reduce((sum, c) => sum + getClientStats(c.id).pendingAmount, 0))}
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
        <input
          type="text"
          placeholder="Rechercher par nom, ville ou ICE..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-4 py-3 bg-slate-800/50 border border-slate-700/50 rounded-xl text-white placeholder:text-slate-500 focus:outline-none focus:border-orange-500/50"
        />
      </div>

      {/* Clients Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredClients.map((client) => {
          const stats = getClientStats(client.id);
          return (
            <div
              key={client.id}
              className="bg-gradient-to-br from-slate-800/50 to-slate-900/50 rounded-2xl border border-slate-700/50 p-6 hover:border-orange-500/30 transition-colors"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-orange-500/20 rounded-xl">
                    <Building2 className="w-6 h-6 text-orange-400" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-white">{client.name}</h3>
                    <p className="text-sm text-slate-400">{client.city}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => {
                      setEditingClient(client);
                      setShowModal(true);
                    }}
                    className="p-2 hover:bg-slate-700/50 rounded-lg transition-colors"
                  >
                    <Edit2 className="w-4 h-4 text-slate-400" />
                  </button>
                  <button
                    onClick={() => handleDelete(client.id)}
                    className="p-2 hover:bg-red-500/20 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4 text-red-400" />
                  </button>
                </div>
              </div>

              <div className="space-y-2 mb-4">
                <div className="flex items-center gap-2 text-sm text-slate-400">
                  <MapPin className="w-4 h-4" />
                  <span className="truncate">{client.address}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-slate-400">
                  <Phone className="w-4 h-4" />
                  <span>{client.phone}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-slate-400">
                  <Mail className="w-4 h-4" />
                  <span className="truncate">{client.email}</span>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-700/50">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-400">ICE:</span>
                  <span className="text-white font-mono">{client.ice}</span>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2">
                <div className="text-center p-2 bg-slate-800/30 rounded-lg">
                  <p className="text-lg font-bold text-white">{stats.invoiceCount}</p>
                  <p className="text-xs text-slate-400">Factures</p>
                </div>
                <div className="text-center p-2 bg-emerald-500/10 rounded-lg">
                  <p className="text-sm font-bold text-emerald-400">{formatCurrency(stats.totalRevenue)}</p>
                  <p className="text-xs text-slate-400">CA Total</p>
                </div>
                <div className="text-center p-2 bg-orange-500/10 rounded-lg">
                  <p className="text-sm font-bold text-orange-400">{formatCurrency(stats.pendingAmount)}</p>
                  <p className="text-xs text-slate-400">En attente</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filteredClients.length === 0 && (
        <div className="text-center py-12">
          <Users className="w-12 h-12 text-slate-600 mx-auto mb-4" />
          <p className="text-slate-400">Aucun client trouvé</p>
        </div>
      )}

      {/* Client Modal */}
      {showModal && (
        <ClientModal
          client={editingClient}
          onClose={() => {
            setShowModal(false);
            setEditingClient(null);
          }}
          onSave={(client) => {
            if (editingClient) {
              updateClient(editingClient.id, client);
              toast.success('Client mis à jour');
            } else {
              addClient(client);
              toast.success('Client ajouté');
            }
            setShowModal(false);
            setEditingClient(null);
          }}
        />
      )}
    </div>
  );
}

interface ClientModalProps {
  client: Client | null;
  onClose: () => void;
  onSave: (client: Client) => void;
}

function ClientModal({ client, onClose, onSave }: ClientModalProps) {
  const [formData, setFormData] = useState({
    name: client?.name || '',
    address: client?.address || '',
    city: client?.city || '',
    ice: client?.ice || '',
    phone: client?.phone || '',
    email: client?.email || '',
    contactPerson: client?.contactPerson || '',
  });

  const handleSubmit = () => {
    if (!formData.name || !formData.ice) {
      toast.error('Veuillez remplir les champs obligatoires');
      return;
    }
    const newClient: Client = {
      id: client?.id || `client-${Date.now()}`,
      ...formData,
      createdAt: client?.createdAt || new Date().toISOString(),
    };
    onSave(newClient);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-lg bg-slate-900 rounded-2xl border border-slate-700/50">
        <div className="flex items-center justify-between p-6 border-b border-slate-700/50">
          <h2 className="text-xl font-bold text-white">
            {client ? 'Modifier le client' : 'Nouveau client'}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-800 rounded-lg">
            <X className="w-5 h-5 text-slate-400" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-400 mb-2">
              Nom de l'entreprise <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700/50 rounded-xl text-white focus:outline-none focus:border-orange-500/50"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-400 mb-2">
              ICE <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              value={formData.ice}
              onChange={(e) => setFormData(prev => ({ ...prev, ice: e.target.value }))}
              placeholder="000000000000000"
              className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700/50 rounded-xl text-white focus:outline-none focus:border-orange-500/50 font-mono"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-400 mb-2">Adresse</label>
            <input
              type="text"
              value={formData.address}
              onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
              className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700/50 rounded-xl text-white focus:outline-none focus:border-orange-500/50"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-400 mb-2">Ville</label>
              <input
                type="text"
                value={formData.city}
                onChange={(e) => setFormData(prev => ({ ...prev, city: e.target.value }))}
                className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700/50 rounded-xl text-white focus:outline-none focus:border-orange-500/50"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-400 mb-2">Téléphone</label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700/50 rounded-xl text-white focus:outline-none focus:border-orange-500/50"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-400 mb-2">Email</label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
              className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700/50 rounded-xl text-white focus:outline-none focus:border-orange-500/50"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-400 mb-2">Personne de contact</label>
            <input
              type="text"
              value={formData.contactPerson}
              onChange={(e) => setFormData(prev => ({ ...prev, contactPerson: e.target.value }))}
              className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700/50 rounded-xl text-white focus:outline-none focus:border-orange-500/50"
            />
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
            className="flex-1 px-4 py-3 bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-xl hover:opacity-90"
          >
            {client ? 'Mettre à jour' : 'Ajouter'}
          </button>
        </div>
      </div>
    </div>
  );
}
