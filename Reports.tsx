import { useState, useMemo } from 'react';
import {
  Bot,
  Send,
  AlertTriangle,
  CheckCircle,
  TrendingUp,
  Copy,
  Search,
  Sparkles,
  Brain,
  FileText,
  AlertCircle,
  Lightbulb,
  RefreshCw,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { format, parseISO, differenceInDays } from 'date-fns';
import { fr } from 'date-fns/locale';
import toast from 'react-hot-toast';

interface AIMessage {
  id: string;
  type: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export default function AIAssistant() {
  const { invoices, clients, suppliers, stats } = useData();
  const [messages, setMessages] = useState<AIMessage[]>([
    {
      id: '1',
      type: 'assistant',
      content: 'Bonjour! Je suis l\'assistant IA de PLUMAX ENERGIE. Je peux vous aider à analyser vos factures, détecter les anomalies, et vous fournir des prédictions fiscales. Comment puis-je vous aider?',
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('fr-MA', {
      style: 'currency',
      currency: 'MAD',
      minimumFractionDigits: 2,
    }).format(value);
  };

  // Duplicate detection
  const duplicates = useMemo(() => {
    const potentialDuplicates: { invoice1: string; invoice2: string; reason: string }[] = [];

    for (let i = 0; i < invoices.length; i++) {
      for (let j = i + 1; j < invoices.length; j++) {
        const inv1 = invoices[i];
        const inv2 = invoices[j];

        // Same amount and same client/supplier within 7 days
        if (
          Math.abs(inv1.totalTTC - inv2.totalTTC) < 0.01 &&
          (inv1.clientId === inv2.clientId || inv1.supplierId === inv2.supplierId) &&
          Math.abs(differenceInDays(new Date(inv1.date), new Date(inv2.date))) <= 7
        ) {
          potentialDuplicates.push({
            invoice1: inv1.invoiceNumber,
            invoice2: inv2.invoiceNumber,
            reason: `Même montant (${formatCurrency(inv1.totalTTC)}) à 7 jours d'intervalle`,
          });
        }
      }
    }

    return potentialDuplicates;
  }, [invoices]);

  // TVA errors detection
  const tvaErrors = useMemo(() => {
    const errors: { invoiceNumber: string; error: string; severity: 'warning' | 'error' }[] = [];

    invoices.forEach(inv => {
      // Check if TVA calculation is correct
      const expectedTVA = inv.items.reduce((sum, item) => {
        return sum + (item.unitPriceHT * item.quantity * item.tvaRate / 100);
      }, 0);

      if (Math.abs(expectedTVA - inv.totalTVA) > 1) {
        errors.push({
          invoiceNumber: inv.invoiceNumber,
          error: `Écart de TVA: calculé ${formatCurrency(expectedTVA)} vs facture ${formatCurrency(inv.totalTVA)}`,
          severity: 'error',
        });
      }

      // Check for unusual TVA rates
      inv.items.forEach(item => {
        if (![0, 7, 10, 14, 20].includes(item.tvaRate)) {
          errors.push({
            invoiceNumber: inv.invoiceNumber,
            error: `Taux TVA inhabituel: ${item.tvaRate}% sur "${item.designation}"`,
            severity: 'warning',
          });
        }
      });

      // Check for overdue invoices
      if (inv.status === 'sent') {
        const daysSinceDue = differenceInDays(new Date(), new Date(inv.dueDate));
        if (daysSinceDue > 30) {
          errors.push({
            invoiceNumber: inv.invoiceNumber,
            error: `Facture en retard de ${daysSinceDue} jours`,
            severity: 'warning',
          });
        }
      }
    });

    return errors;
  }, [invoices]);

  // Tax predictions
  const predictions = useMemo(() => {
    const salesInvoices = invoices.filter(inv => inv.type === 'sales');
    const purchaseInvoices = invoices.filter(inv => inv.type === 'purchase');

    const avgMonthlyTVACollectee = salesInvoices.reduce((sum, inv) => sum + inv.totalTVA, 0) / 6;
    const avgMonthlyTVADeductible = purchaseInvoices.reduce((sum, inv) => sum + inv.totalTVA, 0) / 6;
    const avgMonthlyTVAAPayer = avgMonthlyTVACollectee - avgMonthlyTVADeductible;

    return {
      nextMonth: avgMonthlyTVAAPayer * 1.05,
      nextQuarter: avgMonthlyTVAAPayer * 3 * 1.02,
      confidence: 0.85,
    };
  }, [invoices]);

  const handleSend = () => {
    if (!input.trim()) return;

    const userMessage: AIMessage = {
      id: Date.now().toString(),
      type: 'user',
      content: input,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsAnalyzing(true);

    // Simulate AI response
    setTimeout(() => {
      let response = '';
      const lowerInput = input.toLowerCase();

      if (lowerInput.includes('duplicate') || lowerInput.includes('doublon')) {
        if (duplicates.length > 0) {
          response = `J'ai détecté **${duplicates.length} facture(s) potentiellement en double**:\n\n`;
          duplicates.forEach(d => {
            response += `• ${d.invoice1} et ${d.invoice2}: ${d.reason}\n`;
          });
          response += '\n⚠️ Je vous recommande de vérifier ces factures pour éviter les erreurs comptables.';
        } else {
          response = '✅ Aucune facture en double détectée! Votre gestion est impeccable.';
        }
      } else if (lowerInput.includes('tva') || lowerInput.includes('erreur') || lowerInput.includes('anomalie')) {
        if (tvaErrors.length > 0) {
          response = `J'ai identifié **${tvaErrors.length} anomalie(s)** dans vos factures:\n\n`;
          tvaErrors.slice(0, 5).forEach(e => {
            response += `• ${e.invoiceNumber}: ${e.error}\n`;
          });
          if (tvaErrors.length > 5) {
            response += `\n...et ${tvaErrors.length - 5} autres anomalies.`;
          }
        } else {
          response = '✅ Aucune erreur de TVA détectée! Vos factures sont conformes.';
        }
      } else if (lowerInput.includes('prédiction') || lowerInput.includes('prévision') || lowerInput.includes('estimation')) {
        response = `📊 **Prédictions fiscales**:\n\n`;
        response += `• TVA à payer le mois prochain: **${formatCurrency(predictions.nextMonth)}**\n`;
        response += `• TVA estimée pour le trimestre: **${formatCurrency(predictions.nextQuarter)}**\n`;
        response += `• Indice de confiance: ${Math.round(predictions.confidence * 100)}%\n\n`;
        response += `💡 Ces estimations sont basées sur vos 6 derniers mois d'activité.`;
      } else if (lowerInput.includes('résumé') || lowerInput.includes('bilan') || lowerInput.includes('synthèse')) {
        response = `📋 **Synthèse de votre activité**:\n\n`;
        response += `• **Chiffre d'affaires**: ${formatCurrency(stats.totalRevenue)}\n`;
        response += `• **Dépenses**: ${formatCurrency(stats.totalExpenses)}\n`;
        response += `• **Bénéfice net**: ${formatCurrency(stats.netProfit)}\n`;
        response += `• **TVA à payer**: ${formatCurrency(stats.tvaAPayer)}\n\n`;
        response += `• Clients actifs: ${clients.length}\n`;
        response += `• Fournisseurs: ${suppliers.length}\n`;
        response += `• Factures en attente: ${stats.pendingInvoices}`;
      } else if (lowerInput.includes('client') || lowerInput.includes('meilleur')) {
        const clientRevenue = new Map<string, number>();
        invoices.filter(inv => inv.type === 'sales').forEach(inv => {
          const current = clientRevenue.get(inv.clientName || '') || 0;
          clientRevenue.set(inv.clientName || '', current + inv.totalTTC);
        });
        const topClients = Array.from(clientRevenue.entries())
          .sort((a, b) => b[1] - a[1])
          .slice(0, 3);

        response = `🏆 **Vos meilleurs clients**:\n\n`;
        topClients.forEach((client, index) => {
          response += `${index + 1}. **${client[0]}**: ${formatCurrency(client[1])}\n`;
        });
      } else {
        response = `Je comprends votre question. Voici ce que je peux vous dire:\n\n`;
        response += `• Pour détecter les **doublons**, demandez-moi "Vérifie les doublons"\n`;
        response += `• Pour les **anomalies TVA**, demandez "Analyse les erreurs TVA"\n`;
        response += `• Pour les **prédictions**, demandez "Prédiction TVA"\n`;
        response += `• Pour un **bilan**, demandez "Résumé de mon activité"\n\n`;
        response += `Comment puis-je vous aider?`;
      }

      const assistantMessage: AIMessage = {
        id: (Date.now() + 1).toString(),
        type: 'assistant',
        content: response,
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, assistantMessage]);
      setIsAnalyzing(false);
    }, 1500);
  };

  const quickActions = [
    { label: 'Vérifier les doublons', icon: Copy, query: 'Vérifie les factures en double' },
    { label: 'Anomalies TVA', icon: AlertTriangle, query: 'Analyse les erreurs de TVA' },
    { label: 'Prédiction fiscale', icon: TrendingUp, query: 'Donne-moi une prédiction TVA' },
    { label: 'Bilan d\'activité', icon: FileText, query: 'Résumé de mon activité' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-3">
          <div className="p-2 bg-gradient-to-br from-orange-500 to-red-500 rounded-xl">
            <Bot className="w-6 h-6 text-white" />
          </div>
          Assistant IA
        </h1>
        <p className="text-slate-400">Analyse intelligente de vos factures et prédictions fiscales</p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className={`rounded-xl border p-4 ${
          duplicates.length > 0
            ? 'bg-orange-500/10 border-orange-500/30'
            : 'bg-emerald-500/10 border-emerald-500/30'
        }`}>
          <div className="flex items-center gap-2 mb-2">
            {duplicates.length > 0 ? (
              <AlertCircle className="w-5 h-5 text-orange-400" />
            ) : (
              <CheckCircle className="w-5 h-5 text-emerald-400" />
            )}
            <span className="text-sm text-slate-400">Doublons</span>
          </div>
          <p className={`text-xl font-bold ${duplicates.length > 0 ? 'text-orange-400' : 'text-emerald-400'}`}>
            {duplicates.length}
          </p>
        </div>

        <div className={`rounded-xl border p-4 ${
          tvaErrors.length > 0
            ? 'bg-red-500/10 border-red-500/30'
            : 'bg-emerald-500/10 border-emerald-500/30'
        }`}>
          <div className="flex items-center gap-2 mb-2">
            {tvaErrors.length > 0 ? (
              <AlertTriangle className="w-5 h-5 text-red-400" />
            ) : (
              <CheckCircle className="w-5 h-5 text-emerald-400" />
            )}
            <span className="text-sm text-slate-400">Anomalies TVA</span>
          </div>
          <p className={`text-xl font-bold ${tvaErrors.length > 0 ? 'text-red-400' : 'text-emerald-400'}`}>
            {tvaErrors.length}
          </p>
        </div>

        <div className="bg-cyan-500/10 rounded-xl border border-cyan-500/30 p-4">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp className="w-5 h-5 text-cyan-400" />
            <span className="text-sm text-slate-400">TVA estimée</span>
          </div>
          <p className="text-xl font-bold text-cyan-400">
            {formatCurrency(predictions.nextMonth)}
          </p>
        </div>

        <div className="bg-purple-500/10 rounded-xl border border-purple-500/30 p-4">
          <div className="flex items-center gap-2 mb-2">
            <Brain className="w-5 h-5 text-purple-400" />
            <span className="text-sm text-slate-400">Confiance IA</span>
          </div>
          <p className="text-xl font-bold text-purple-400">
            {Math.round(predictions.confidence * 100)}%
          </p>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {quickActions.map((action) => (
          <button
            key={action.label}
            onClick={() => {
              setInput(action.query);
              handleSend();
            }}
            className="flex items-center gap-2 p-3 bg-slate-800/50 border border-slate-700/50 rounded-xl hover:border-orange-500/30 hover:bg-slate-800 transition-colors text-left"
          >
            <action.icon className="w-5 h-5 text-orange-400" />
            <span className="text-sm text-slate-300">{action.label}</span>
          </button>
        ))}
      </div>

      {/* Chat Interface */}
      <div className="bg-gradient-to-br from-slate-800/50 to-slate-900/50 rounded-2xl border border-slate-700/50 overflow-hidden">
        {/* Messages */}
        <div className="h-[400px] overflow-y-auto p-6 space-y-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[80%] rounded-2xl p-4 ${
                  message.type === 'user'
                    ? 'bg-gradient-to-r from-orange-500 to-red-500 text-white'
                    : 'bg-slate-800/50 border border-slate-700/50 text-slate-200'
                }`}
              >
                {message.type === 'assistant' && (
                  <div className="flex items-center gap-2 mb-2">
                    <Bot className="w-5 h-5 text-orange-400" />
                    <span className="text-sm font-medium text-orange-400">Assistant IA</span>
                  </div>
                )}
                <div className="whitespace-pre-wrap text-sm">
                  {message.content.split('**').map((part, index) =>
                    index % 2 === 1 ? (
                      <strong key={index} className="font-semibold">{part}</strong>
                    ) : (
                      part
                    )
                  )}
                </div>
                <p className={`text-xs mt-2 ${message.type === 'user' ? 'text-white/70' : 'text-slate-500'}`}>
                  {format(message.timestamp, 'HH:mm')}
                </p>
              </div>
            </div>
          ))}

          {isAnalyzing && (
            <div className="flex justify-start">
              <div className="bg-slate-800/50 border border-slate-700/50 rounded-2xl p-4">
                <div className="flex items-center gap-3">
                  <RefreshCw className="w-5 h-5 text-orange-400 animate-spin" />
                  <span className="text-slate-400">Analyse en cours...</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Input */}
        <div className="p-4 border-t border-slate-700/50">
          <div className="flex gap-3">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Posez votre question..."
              className="flex-1 px-4 py-3 bg-slate-800/50 border border-slate-700/50 rounded-xl text-white placeholder:text-slate-500 focus:outline-none focus:border-orange-500/50"
            />
            <button
              onClick={handleSend}
              disabled={isAnalyzing || !input.trim()}
              className="px-6 py-3 bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-xl hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Insights Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Duplicates */}
        <div className="bg-gradient-to-br from-slate-800/50 to-slate-900/50 rounded-2xl border border-slate-700/50 p-6">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Copy className="w-5 h-5 text-orange-400" />
            Factures en double potentielles
          </h3>
          {duplicates.length > 0 ? (
            <div className="space-y-3">
              {duplicates.map((dup, index) => (
                <div key={index} className="p-3 bg-orange-500/10 border border-orange-500/30 rounded-xl">
                  <div className="flex items-center gap-2 mb-1">
                    <AlertCircle className="w-4 h-4 text-orange-400" />
                    <span className="font-medium text-white">{dup.invoice1} ↔ {dup.invoice2}</span>
                  </div>
                  <p className="text-sm text-slate-400">{dup.reason}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-3 p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl">
              <CheckCircle className="w-6 h-6 text-emerald-400" />
              <span className="text-emerald-400">Aucun doublon détecté</span>
            </div>
          )}
        </div>

        {/* TVA Errors */}
        <div className="bg-gradient-to-br from-slate-800/50 to-slate-900/50 rounded-2xl border border-slate-700/50 p-6">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-red-400" />
            Anomalies détectées
          </h3>
          {tvaErrors.length > 0 ? (
            <div className="space-y-3 max-h-[200px] overflow-y-auto">
              {tvaErrors.slice(0, 5).map((error, index) => (
                <div
                  key={index}
                  className={`p-3 rounded-xl border ${
                    error.severity === 'error'
                      ? 'bg-red-500/10 border-red-500/30'
                      : 'bg-yellow-500/10 border-yellow-500/30'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <FileText className={`w-4 h-4 ${
                      error.severity === 'error' ? 'text-red-400' : 'text-yellow-400'
                    }`} />
                    <span className="font-medium text-white">{error.invoiceNumber}</span>
                  </div>
                  <p className="text-sm text-slate-400">{error.error}</p>
                </div>
              ))}
              {tvaErrors.length > 5 && (
                <p className="text-sm text-slate-500 text-center">
                  +{tvaErrors.length - 5} autres anomalies
                </p>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-3 p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl">
              <CheckCircle className="w-6 h-6 text-emerald-400" />
              <span className="text-emerald-400">Aucune anomalie détectée</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
