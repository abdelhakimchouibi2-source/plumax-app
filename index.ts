import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, ArrowRight, Shield, Zap, BarChart3 } from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase } from '../lib/supabase';

interface LoginProps {
  onLogin: () => void;
}

export default function Login({ onLogin }: LoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        toast.error('Email ou mot de passe incorrect');
        console.error('Login error:', error);
      } else if (data.user) {
        toast.success('Connexion réussie! Bienvenue sur PLUMAX ENERGIE');
        onLogin();
        navigate('/');
      }
    } catch (err) {
      toast.error('Erreur de connexion. Veuillez réessayer.');
      console.error('Login error:', err);
    }

    setIsLoading(false);
  };

  const features = [
    { icon: BarChart3, title: 'Tableau de bord', desc: 'Visualisez vos données en temps réel' },
    { icon: Shield, title: 'Sécurisé', desc: 'Protection des données garantie' },
    { icon: Zap, title: 'Rapide', desc: 'Calculs TVA instantanés' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex">
      {/* Left Panel - Login Form */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          {/* Logo */}
          <div className="text-center mb-8">
            <img
              src="/logo.png"
              alt="PLUMAX ENERGIE"
              className="h-20 w-auto mx-auto mb-6"
            />
            <h1 className="text-2xl font-bold text-white mb-2">
              Bienvenue sur votre Dashboard
            </h1>
            <p className="text-slate-400">
              Connectez-vous pour gérer votre TVA et facturation
            </p>
          </div>

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Adresse email
                </label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="votre@email.com"
                    className="w-full pl-12 pr-4 py-3 bg-slate-800/50 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Mot de passe
                </label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-12 pr-12 py-3 bg-slate-800/50 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  className="w-4 h-4 rounded border-slate-600 text-orange-500 focus:ring-orange-500 bg-slate-800"
                />
                <span className="ml-2 text-sm text-slate-400">Se souvenir de moi</span>
              </label>
              <a href="#" className="text-sm text-orange-400 hover:text-orange-300 transition-colors">
                Mot de passe oublié?
              </a>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 px-4 bg-gradient-to-r from-orange-500 to-red-600 text-white font-semibold rounded-xl hover:from-orange-600 hover:to-red-700 focus:ring-2 focus:ring-orange-500 focus:ring-offset-2 focus:ring-offset-slate-900 transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-70"
            >
              {isLoading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Connexion en cours...
                </>
              ) : (
                <>
                  Se connecter
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          </form>

          {/* Credentials info */}
          <div className="mt-6 p-4 bg-slate-800/30 rounded-xl border border-slate-700/50">
            <p className="text-sm text-slate-400 text-center">
              <span className="text-orange-400 font-medium">Identifiants:</span><br/>
              Email: tiyfoaqi@minimax.com<br/>
              Mot de passe: K87ud90d8H
            </p>
          </div>

          {/* Footer */}
          <p className="mt-8 text-center text-sm text-slate-500">
            © 2025 PLUMAX ENERGIE. Tous droits réservés.
          </p>
        </div>
      </div>

      {/* Right Panel - Features */}
      <div className="hidden lg:flex flex-1 bg-gradient-to-br from-orange-500/10 to-red-600/10 border-l border-orange-500/20 items-center justify-center p-12">
        <div className="max-w-lg">
          <h2 className="text-3xl font-bold text-white mb-4">
            Gérez votre TVA et Facturation avec simplicité
          </h2>
          <p className="text-slate-400 mb-8">
            PLUMAX ENERGIE vous offre une solution complète pour la gestion de vos factures,
            le calcul automatique de la TVA marocaine et l'analyse intelligente de vos finances.
          </p>

          <div className="space-y-6">
            {features.map((feature, index) => (
              <div
                key={index}
                className="flex items-start gap-4 p-4 bg-slate-800/30 rounded-xl border border-slate-700/50 hover:border-orange-500/30 transition-colors"
              >
                <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-red-600 rounded-xl flex items-center justify-center flex-shrink-0">
                  <feature.icon className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="font-semibold text-white">{feature.title}</h3>
                  <p className="text-sm text-slate-400">{feature.desc}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Company info */}
          <div className="mt-12 p-6 bg-slate-900/50 rounded-xl border border-orange-500/20">
            <div className="flex items-center gap-4 mb-4">
              <img
                src="/logo.png"
                alt="PLUMAX ENERGIE"
                className="h-12 w-auto"
              />
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              Spécialisée dans les services énergétiques, l'installation de tuyauteries,
              le soudage, les systèmes de sécurité incendie, les systèmes de fluides
              et les travaux industriels.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
