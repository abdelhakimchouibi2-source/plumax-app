import { useMemo } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Receipt,
  Wallet,
  Calculator,
  Users,
  Truck,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  Flame,
  Droplets,
  Wrench,
  Shield,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { useData } from '../context/DataContext';
import { format, parseISO, startOfMonth, endOfMonth, eachMonthOfInterval, subMonths } from 'date-fns';
import { fr } from 'date-fns/locale';

const COLORS = ['#f97316', '#06b6d4', '#10b981', '#8b5cf6', '#ef4444'];

export default function Dashboard() {
  const { invoices, stats, clients, suppliers } = useData();

  const monthlyData = useMemo(() => {
    const last6Months = eachMonthOfInterval({
      start: subMonths(new Date(), 5),
      end: new Date(),
    });

    return last6Months.map(month => {
      const monthStart = startOfMonth(month);
      const monthEnd = endOfMonth(month);

      const monthInvoices = invoices.filter(inv => {
        const invDate = parseISO(inv.date);
        return invDate >= monthStart && invDate <= monthEnd;
      });

      const salesInvoices = monthInvoices.filter(inv => inv.type === 'sales');
      const purchaseInvoices = monthInvoices.filter(inv => inv.type === 'purchase');

      return {
        name: format(month, 'MMM', { locale: fr }),
        revenue: salesInvoices.reduce((sum, inv) => sum + inv.totalHT, 0),
        expenses: purchaseInvoices.reduce((sum, inv) => sum + inv.totalHT, 0),
        tvaCollectee: salesInvoices.reduce((sum, inv) => sum + inv.totalTVA, 0),
        tvaDeductible: purchaseInvoices.reduce((sum, inv) => sum + inv.totalTVA, 0),
      };
    });
  }, [invoices]);

  const invoicesByStatus = useMemo(() => {
    const statusCounts = {
      paid: invoices.filter(inv => inv.status === 'paid').length,
      sent: invoices.filter(inv => inv.status === 'sent').length,
      draft: invoices.filter(inv => inv.status === 'draft').length,
      overdue: invoices.filter(inv => inv.status === 'overdue').length,
    };

    return [
      { name: 'Payées', value: statusCounts.paid, color: '#10b981' },
      { name: 'Envoyées', value: statusCounts.sent, color: '#f97316' },
      { name: 'Brouillons', value: statusCounts.draft, color: '#6b7280' },
      { name: 'En retard', value: statusCounts.overdue, color: '#ef4444' },
    ];
  }, [invoices]);

  const recentInvoices = useMemo(() => {
    return [...invoices]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 5);
  }, [invoices]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('fr-MA', {
      style: 'currency',
      currency: 'MAD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  const statCards = [
    {
      title: 'Chiffre d\'affaires',
      value: formatCurrency(stats.totalRevenue),
      change: '+12.5%',
      trend: 'up',
      icon: TrendingUp,
      color: 'from-orange-500 to-red-500',
      bgColor: 'bg-orange-500/10',
      borderColor: 'border-orange-500/30',
    },
    {
      title: 'Dépenses',
      value: formatCurrency(stats.totalExpenses),
      change: '+8.3%',
      trend: 'up',
      icon: TrendingDown,
      color: 'from-cyan-500 to-blue-500',
      bgColor: 'bg-cyan-500/10',
      borderColor: 'border-cyan-500/30',
    },
    {
      title: 'TVA à payer',
      value: formatCurrency(stats.tvaAPayer),
      change: 'Ce mois',
      trend: 'neutral',
      icon: Calculator,
      color: 'from-emerald-500 to-green-500',
      bgColor: 'bg-emerald-500/10',
      borderColor: 'border-emerald-500/30',
    },
    {
      title: 'Factures en attente',
      value: stats.pendingInvoices.toString(),
      change: formatCurrency(invoices.filter(i => i.status === 'sent').reduce((s, i) => s + i.totalTTC, 0)),
      trend: 'neutral',
      icon: Receipt,
      color: 'from-purple-500 to-pink-500',
      bgColor: 'bg-purple-500/10',
      borderColor: 'border-purple-500/30',
    },
  ];

  const services = [
    { name: 'Services énergétiques', icon: Flame, color: 'text-orange-400' },
    { name: 'Tuyauterie', icon: Droplets, color: 'text-cyan-400' },
    { name: 'Soudure', icon: Wrench, color: 'text-yellow-400' },
    { name: 'Sécurité incendie', icon: Shield, color: 'text-red-400' },
  ];

  return (
    <div className="space-y-6">
      {/* Header Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat) => (
          <div
            key={stat.title}
            className={`relative overflow-hidden rounded-2xl ${stat.bgColor} border ${stat.borderColor} p-6 transition-transform hover:scale-[1.02]`}
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-slate-400 font-medium">{stat.title}</p>
                <p className="mt-2 text-2xl font-bold text-white">{stat.value}</p>
                <div className="mt-2 flex items-center gap-1">
                  {stat.trend === 'up' ? (
                    <ArrowUpRight className="w-4 h-4 text-emerald-400" />
                  ) : stat.trend === 'down' ? (
                    <ArrowDownRight className="w-4 h-4 text-red-400" />
                  ) : null}
                  <span className={`text-sm ${stat.trend === 'up' ? 'text-emerald-400' : stat.trend === 'down' ? 'text-red-400' : 'text-slate-400'}`}>
                    {stat.change}
                  </span>
                </div>
              </div>
              <div className={`p-3 rounded-xl bg-gradient-to-br ${stat.color}`}>
                <stat.icon className="w-6 h-6 text-white" />
              </div>
            </div>
            <div className="absolute -bottom-4 -right-4 w-24 h-24 bg-gradient-to-br from-white/5 to-transparent rounded-full" />
          </div>
        ))}
      </div>

      {/* TVA Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-slate-800/50 to-slate-900/50 rounded-2xl border border-slate-700/50 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-white">TVA Collectée</h3>
            <TrendingUp className="w-5 h-5 text-emerald-400" />
          </div>
          <p className="text-3xl font-bold text-emerald-400">{formatCurrency(stats.tvaCollectee)}</p>
          <p className="mt-2 text-sm text-slate-400">Sur ventes</p>
        </div>
        <div className="bg-gradient-to-br from-slate-800/50 to-slate-900/50 rounded-2xl border border-slate-700/50 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-white">TVA Déductible</h3>
            <TrendingDown className="w-5 h-5 text-cyan-400" />
          </div>
          <p className="text-3xl font-bold text-cyan-400">{formatCurrency(stats.tvaDeductible)}</p>
          <p className="mt-2 text-sm text-slate-400">Sur achats</p>
        </div>
        <div className="bg-gradient-to-br from-orange-500/10 to-red-500/10 rounded-2xl border border-orange-500/30 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-white">TVA à Payer</h3>
            <Calculator className="w-5 h-5 text-orange-400" />
          </div>
          <p className="text-3xl font-bold text-orange-400">{formatCurrency(stats.tvaAPayer)}</p>
          <p className="mt-2 text-sm text-slate-400">Collectée - Déductible</p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue Chart */}
        <div className="bg-gradient-to-br from-slate-800/50 to-slate-900/50 rounded-2xl border border-slate-700/50 p-6">
          <h3 className="text-lg font-semibold text-white mb-6">Revenus & Dépenses</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyData}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f97316" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorExpenses" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} tickFormatter={(v) => `${v / 1000}k`} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    border: '1px solid #475569',
                    borderRadius: '12px',
                    boxShadow: '0 10px 40px rgba(0,0,0,0.5)',
                  }}
                  labelStyle={{ color: '#f8fafc' }}
                  formatter={(value: number) => [formatCurrency(value), '']}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#f97316"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorRevenue)"
                  name="Revenus"
                />
                <Area
                  type="monotone"
                  dataKey="expenses"
                  stroke="#06b6d4"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorExpenses)"
                  name="Dépenses"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* TVA Chart */}
        <div className="bg-gradient-to-br from-slate-800/50 to-slate-900/50 rounded-2xl border border-slate-700/50 p-6">
          <h3 className="text-lg font-semibold text-white mb-6">Évolution TVA</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} tickFormatter={(v) => `${v / 1000}k`} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    border: '1px solid #475569',
                    borderRadius: '12px',
                  }}
                  formatter={(value: number) => [formatCurrency(value), '']}
                />
                <Bar dataKey="tvaCollectee" fill="#10b981" name="TVA Collectée" radius={[4, 4, 0, 0]} />
                <Bar dataKey="tvaDeductible" fill="#06b6d4" name="TVA Déductible" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Invoice Status Pie Chart */}
        <div className="bg-gradient-to-br from-slate-800/50 to-slate-900/50 rounded-2xl border border-slate-700/50 p-6">
          <h3 className="text-lg font-semibold text-white mb-6">Statut des factures</h3>
          <div className="h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={invoicesByStatus}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {invoicesByStatus.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    border: '1px solid #475569',
                    borderRadius: '12px',
                  }}
                />
                <Legend
                  formatter={(value) => <span className="text-slate-300">{value}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Invoices */}
        <div className="lg:col-span-2 bg-gradient-to-br from-slate-800/50 to-slate-900/50 rounded-2xl border border-slate-700/50 p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-white">Factures récentes</h3>
            <span className="text-sm text-slate-400">{invoices.length} total</span>
          </div>
          <div className="space-y-3">
            {recentInvoices.map((invoice) => (
              <div
                key={invoice.id}
                className="flex items-center justify-between p-4 bg-slate-800/30 rounded-xl border border-slate-700/30 hover:border-orange-500/30 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div className={`p-2 rounded-lg ${invoice.type === 'sales' ? 'bg-emerald-500/20' : 'bg-cyan-500/20'}`}>
                    {invoice.type === 'sales' ? (
                      <TrendingUp className="w-5 h-5 text-emerald-400" />
                    ) : (
                      <TrendingDown className="w-5 h-5 text-cyan-400" />
                    )}
                  </div>
                  <div>
                    <p className="font-medium text-white">{invoice.invoiceNumber}</p>
                    <p className="text-sm text-slate-400">{invoice.clientName || invoice.supplierName}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-white">{formatCurrency(invoice.totalTTC)}</p>
                  <span className={`inline-block px-2 py-0.5 text-xs rounded-full ${
                    invoice.status === 'paid' ? 'bg-emerald-500/20 text-emerald-400' :
                    invoice.status === 'sent' ? 'bg-orange-500/20 text-orange-400' :
                    invoice.status === 'overdue' ? 'bg-red-500/20 text-red-400' :
                    'bg-slate-500/20 text-slate-400'
                  }`}>
                    {invoice.status === 'paid' ? 'Payée' :
                     invoice.status === 'sent' ? 'Envoyée' :
                     invoice.status === 'overdue' ? 'En retard' : 'Brouillon'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Services Section */}
      <div className="bg-gradient-to-br from-slate-800/50 to-slate-900/50 rounded-2xl border border-slate-700/50 p-6">
        <h3 className="text-lg font-semibold text-white mb-6">Nos Services</h3>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {services.map((service) => (
            <div
              key={service.name}
              className="flex items-center gap-3 p-4 bg-slate-800/30 rounded-xl border border-slate-700/30 hover:border-orange-500/30 transition-colors"
            >
              <service.icon className={`w-8 h-8 ${service.color}`} />
              <span className="text-sm font-medium text-slate-300">{service.name}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-800/30 rounded-xl border border-slate-700/30 p-4 text-center">
          <Users className="w-8 h-8 text-orange-400 mx-auto mb-2" />
          <p className="text-2xl font-bold text-white">{clients.length}</p>
          <p className="text-sm text-slate-400">Clients actifs</p>
        </div>
        <div className="bg-slate-800/30 rounded-xl border border-slate-700/30 p-4 text-center">
          <Truck className="w-8 h-8 text-cyan-400 mx-auto mb-2" />
          <p className="text-2xl font-bold text-white">{suppliers.length}</p>
          <p className="text-sm text-slate-400">Fournisseurs</p>
        </div>
        <div className="bg-slate-800/30 rounded-xl border border-slate-700/30 p-4 text-center">
          <Receipt className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
          <p className="text-2xl font-bold text-white">{invoices.filter(i => i.type === 'sales').length}</p>
          <p className="text-sm text-slate-400">Factures émises</p>
        </div>
        <div className="bg-slate-800/30 rounded-xl border border-slate-700/30 p-4 text-center">
          <Wallet className="w-8 h-8 text-purple-400 mx-auto mb-2" />
          <p className="text-2xl font-bold text-white">{formatCurrency(stats.netProfit)}</p>
          <p className="text-sm text-slate-400">Bénéfice net</p>
        </div>
      </div>
    </div>
  );
}
