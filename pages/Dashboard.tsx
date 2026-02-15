import React, { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import { FirebaseService } from '../services/firebaseService'; // Use Real Service
import { PaymentStatus } from '../types';
import { Users, Briefcase, CreditCard, Wallet, TrendingUp } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

const Dashboard: React.FC = () => {
  const [stats, setStats] = useState({
    activeClients: 0,
    activeMissions: 0,
    pendingAmount: 0,
    revenueMonth: 0,
  });
  const [chartData, setChartData] = useState<any[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
          const clients = await FirebaseService.getClients();
          const missions = await FirebaseService.getMissions();
          const payments = await FirebaseService.getPayments();

          const activeMissions = missions.filter(m => m.status !== 'Terminée' && m.status !== 'Annulée').length;
          
          const pendingAmount = payments
            .filter(p => p.status === PaymentStatus.PENDING)
            .reduce((sum, p) => sum + p.amount, 0);

          const currentMonth = new Date().getMonth();
          const revenueMonth = payments
            .filter(p => p.status === PaymentStatus.CONFIRMED && new Date(p.paidAt || 0).getMonth() === currentMonth)
            .reduce((sum, p) => sum + p.amount, 0);

          // Mock Chart Data for UI (Real implementation would aggregation from Firestore)
          const mockChartData = [
            { name: 'Sep', total: 1500000 },
            { name: 'Oct', total: 2200000 },
            { name: 'Nov', total: 900000 },
            { name: 'Dec', total: 3500000 },
            { name: 'Jan', total: 2800000 },
            { name: 'Feb', total: revenueMonth + 1200000 }, 
          ];

          setStats({
            activeClients: clients.length,
            activeMissions,
            pendingAmount,
            revenueMonth
          });
          setChartData(mockChartData);
      } catch (e) {
          console.error("Failed to load dashboard data", e);
      }
    };

    fetchData();
  }, []);

  const StatCard = ({ title, value, icon, color, subValue }: any) => (
    <div className="bg-white overflow-hidden rounded-xl shadow-sm border border-gray-100 p-6">
      <div className="flex items-center">
        <div className={`p-3 rounded-lg ${color} bg-opacity-10`}>
          {React.cloneElement(icon, { className: `w-6 h-6 ${color.replace('bg-', 'text-')}` })}
        </div>
        <div className="ml-5 w-0 flex-1">
          <dl>
            <dt className="text-sm font-medium text-gray-500 truncate">{title}</dt>
            <dd>
              <div className="text-2xl font-bold text-gray-900">{value}</div>
            </dd>
            {subValue && <dd className="text-xs text-gray-400 mt-1">{subValue}</dd>}
          </dl>
        </div>
      </div>
    </div>
  );

  return (
    <Layout>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Tableau de bord</h1>
        <p className="mt-1 text-sm text-gray-500">Vue d'ensemble de l'activité Logonova.</p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        <StatCard 
          title="Clients Actifs" 
          value={stats.activeClients} 
          icon={<Users />} 
          color="bg-blue-500" 
        />
        <StatCard 
          title="Missions en cours" 
          value={stats.activeMissions} 
          icon={<Briefcase />} 
          color="bg-purple-500" 
        />
        <StatCard 
          title="En attente de paiement" 
          value={`${(stats.pendingAmount).toLocaleString()} FCFA`} 
          icon={<Wallet />} 
          color="bg-orange-500" 
        />
        <StatCard 
          title="Revenus du mois" 
          value={`${(stats.revenueMonth).toLocaleString()} FCFA`} 
          icon={<CreditCard />} 
          color="bg-green-500"
          subValue="+12% vs mois dernier"
        />
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-gray-900">Évolution des Revenus</h3>
          <div className="flex items-center space-x-2 text-sm text-gray-500">
            <TrendingUp size={16} className="text-green-500" />
            <span>Derniers 6 mois</span>
          </div>
        </div>
        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
              <XAxis dataKey="name" axisLine={false} tickLine={false} />
              <YAxis axisLine={false} tickLine={false} tickFormatter={(value) => `${value / 1000}k`} />
              <Tooltip 
                cursor={{ fill: '#f9fafb' }}
                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
              />
              <Bar dataKey="total" fill="#3b82f6" radius={[4, 4, 0, 0]} barSize={40} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </Layout>
  );
};

export default Dashboard;