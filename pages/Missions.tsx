import React, { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import Modal from '../components/Modal';
import { FirebaseService } from '../services/firebaseService'; // Use Real Service
import { Mission, MissionStatus } from '../types';
import { Play, DollarSign, Copy, Check } from 'lucide-react';

const Missions: React.FC = () => {
  const [missions, setMissions] = useState<(Mission & { clientName: string })[]>([]);
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  
  // Balance Link Modal
  const [isLinkModalOpen, setIsLinkModalOpen] = useState(false);
  const [generatedLink, setGeneratedLink] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetchMissions();
  }, []);

  const fetchMissions = async () => {
    try {
        const data = await FirebaseService.getMissions();
        const clients = await FirebaseService.getClients();
        
        // Join client data
        const missionsWithClients = data.map(m => ({
          ...m,
          clientName: clients.find(c => c.id === m.clientId)?.fullName || 'Inconnu'
        }));
        setMissions(missionsWithClients);
    } catch (e) {
        console.error(e);
    }
  };

  const handleStatusChange = async (id: string, status: MissionStatus) => {
    await FirebaseService.updateMissionStatus(id, status);
    fetchMissions();
  };

  const handleGenerateBalance = async (missionId: string) => {
    try {
        const payment = await FirebaseService.generateBalancePayment(missionId);
        setGeneratedLink(payment.url);
        setIsLinkModalOpen(true);
    } catch(e) {
        console.error(e);
        alert("Erreur lors de la génération du solde");
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(generatedLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getStatusColor = (status: MissionStatus) => {
    switch(status) {
      case MissionStatus.PENDING: return 'bg-yellow-100 text-yellow-800';
      case MissionStatus.DEPOSIT_PAID: return 'bg-blue-100 text-blue-800';
      case MissionStatus.IN_PROGRESS: return 'bg-indigo-100 text-indigo-800';
      case MissionStatus.BALANCE_PAID: return 'bg-green-100 text-green-800';
      case MissionStatus.COMPLETED: return 'bg-green-100 text-green-800 border border-green-200';
      case MissionStatus.CANCELLED: return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const filteredMissions = selectedStatus === 'all' 
    ? missions 
    : missions.filter(m => m.status === selectedStatus);

  return (
    <Layout>
       <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Missions</h1>
          <p className="mt-1 text-sm text-gray-500">Suivi des projets en cours et archivés.</p>
        </div>
        <div className="flex bg-white rounded-lg shadow-sm border border-gray-200 p-1">
          {['all', 'En cours', 'Terminée'].map((filter) => (
             <button
               key={filter}
               onClick={() => setSelectedStatus(filter === 'all' ? 'all' : filter === 'En cours' ? MissionStatus.IN_PROGRESS : MissionStatus.COMPLETED)}
               className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
                 (selectedStatus === 'all' && filter === 'all') || selectedStatus === filter || (filter === 'En cours' && selectedStatus === MissionStatus.IN_PROGRESS) || (filter === 'Terminée' && selectedStatus === MissionStatus.COMPLETED)
                 ? 'bg-blue-600 text-white' 
                 : 'text-gray-500 hover:text-gray-900'
               }`}
             >
               {filter === 'all' ? 'Toutes' : filter}
             </button>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        {filteredMissions.map((mission) => (
          <div key={mission.id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 transition hover:shadow-md">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between">
              <div className="flex-1 mb-4 lg:mb-0">
                <div className="flex items-center space-x-3 mb-2">
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(mission.status)}`}>
                        {mission.status}
                    </span>
                    <span className="text-sm text-gray-500">
                        {mission.startDate ? new Date(mission.startDate).toLocaleDateString() : 'N/A'} 
                        {mission.endDate ? ` → ${new Date(mission.endDate).toLocaleDateString()}` : ''}
                    </span>
                </div>
                <h3 className="text-lg font-bold text-gray-900">{mission.title}</h3>
                <p className="text-sm text-gray-500 mt-1">Client: <span className="font-medium text-gray-900">{mission.clientName}</span></p>
                <p className="text-sm text-gray-400 mt-2 line-clamp-2">{mission.description}</p>
              </div>

              <div className="flex flex-col sm:flex-row items-start sm:items-center space-y-4 sm:space-y-0 sm:space-x-8 lg:ml-8">
                <div className="text-right">
                    <p className="text-xs text-gray-500">Prix Total</p>
                    <p className="text-lg font-bold text-gray-900">{mission.totalPrice.toLocaleString()} <span className="text-xs font-normal">FCFA</span></p>
                    <div className="mt-1 flex space-x-1 text-xs text-gray-400">
                        <span className={mission.status === MissionStatus.PENDING ? "text-orange-500" : "text-green-600"}>● Acompte</span>
                        <span className={mission.status === MissionStatus.BALANCE_PAID || mission.status === MissionStatus.COMPLETED ? "text-green-600" : "text-gray-300"}>● Solde</span>
                    </div>
                </div>
                
                <div className="flex items-center space-x-2">
                    {/* Status Actions */}
                    {mission.status === MissionStatus.DEPOSIT_PAID && (
                         <button 
                            onClick={() => handleStatusChange(mission.id, MissionStatus.IN_PROGRESS)}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg tooltip border border-blue-100"
                            title="Démarrer la mission"
                         >
                            <Play size={20} />
                         </button>
                    )}
                    
                    {mission.status === MissionStatus.IN_PROGRESS && (
                        <button 
                            onClick={() => handleGenerateBalance(mission.id)}
                            className="p-2 text-green-600 hover:bg-green-50 rounded-lg border border-green-100 flex items-center space-x-1"
                            title="Demander le solde"
                         >
                            <DollarSign size={18} />
                            <span className="text-sm font-medium">Solde</span>
                         </button>
                    )}

                    <select 
                        className="ml-2 form-select block w-32 pl-3 pr-8 py-1.5 text-xs border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 rounded-md"
                        value={mission.status}
                        onChange={(e) => handleStatusChange(mission.id, e.target.value as MissionStatus)}
                    >
                        {Object.values(MissionStatus).map((s) => (
                            <option key={s} value={s}>{s}</option>
                        ))}
                    </select>
                </div>
              </div>
            </div>
          </div>
        ))}

        {filteredMissions.length === 0 && (
            <div className="text-center py-12 text-gray-500 bg-white rounded-xl border border-dashed border-gray-200">
                Aucune mission trouvée pour ce filtre.
            </div>
        )}
      </div>

       {/* --- Modal: Balance Link --- */}
       <Modal 
        isOpen={isLinkModalOpen} 
        onClose={() => setIsLinkModalOpen(false)} 
        title="Lien de paiement du solde"
        footer={
            <button
            onClick={() => setIsLinkModalOpen(false)}
            className="w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none sm:ml-3 sm:w-auto sm:text-sm"
          >
            Fermer
          </button>
        }
      >
        <div className="text-center space-y-4">
            <p className="text-sm text-gray-500">
                Lien généré pour demander les 40% restants.
            </p>
            <div className="flex mt-2 rounded-md shadow-sm">
                <input
                  type="text"
                  readOnly
                  value={generatedLink}
                  className="flex-1 min-w-0 block w-full px-3 py-2 rounded-none rounded-l-md border border-gray-300 bg-gray-50 text-sm"
                />
                <button
                  type="button"
                  onClick={copyToClipboard}
                  className="inline-flex items-center px-3 py-2 border border-l-0 border-gray-300 rounded-r-md bg-gray-50 hover:bg-gray-100 text-gray-500 text-sm"
                >
                    {copied ? <Check size={16} className="text-green-600"/> : <Copy size={16} />}
                </button>
            </div>
        </div>
      </Modal>
    </Layout>
  );
};

export default Missions;