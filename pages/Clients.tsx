import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import Modal from '../components/Modal';
import { FirebaseService } from '../services/firebaseService'; // Changed to Real Service
import { Client, Mission } from '../types';
import { Search, Plus, Building, Phone, Mail, MapPin, Copy, Check } from 'lucide-react';

const Clients: React.FC = () => {
  const [clients, setClients] = useState<Client[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modal States
  const [isClientModalOpen, setIsClientModalOpen] = useState(false);
  const [isMissionModalOpen, setIsMissionModalOpen] = useState(false);
  const [isLinkModalOpen, setIsLinkModalOpen] = useState(false);

  // Form States
  const [newClient, setNewClient] = useState<Partial<Client>>({});
  const [createdClient, setCreatedClient] = useState<Client | null>(null);
  const [newMission, setNewMission] = useState<Partial<Mission>>({
    title: '', description: '', totalPrice: 0, startDate: '', endDate: ''
  });
  const [generatedLink, setGeneratedLink] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    loadClients();
  }, []);

  const loadClients = async () => {
    try {
        const data = await FirebaseService.getClients();
        setClients(data);
    } catch (error) {
        console.error("Failed to load clients", error);
    }
  };

  const handleCreateClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClient.fullName || !newClient.email) return;

    try {
        const client = await FirebaseService.addClient(newClient as any);
        setCreatedClient(client);
        setClients([client, ...clients]); // Prepend for UX
        
        // Switch modals
        setIsClientModalOpen(false);
        setIsMissionModalOpen(true);
    } catch (e) {
        console.error(e);
        alert("Erreur lors de la création du client");
    }
  };

  const handleCreateMission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createdClient || !newMission.title || !newMission.totalPrice) return;

    try {
        const { payment } = await FirebaseService.createMission({
            clientId: createdClient.id,
            title: newMission.title!,
            description: newMission.description || '',
            totalPrice: Number(newMission.totalPrice),
            startDate: newMission.startDate!,
            endDate: newMission.endDate!
        });

        setGeneratedLink(payment.url);
        setIsMissionModalOpen(false);
        setIsLinkModalOpen(true);
    } catch (e) {
        console.error(e);
        alert("Erreur lors de la création de la mission");
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(generatedLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const filteredClients = clients.filter(c => {
    const term = searchTerm.toLowerCase();
    return (
      c.fullName.toLowerCase().includes(term) || 
      c.email.toLowerCase().includes(term) ||
      (c.companyName && c.companyName.toLowerCase().includes(term)) ||
      c.address.toLowerCase().includes(term)
    );
  });

  return (
    <Layout>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Clients</h1>
          <p className="mt-1 text-sm text-gray-500">Gérez votre base client et leurs missions.</p>
        </div>
        <button 
          onClick={() => { setNewClient({}); setIsClientModalOpen(true); }}
          className="mt-4 sm:mt-0 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center shadow-sm transition-colors"
        >
          <Plus size={18} className="mr-2" />
          Nouveau Client
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-4 border-b border-gray-100">
          <div className="relative max-w-md">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search size={18} className="text-gray-400" />
            </div>
            <input
              type="text"
              placeholder="Rechercher par nom, email, entreprise..."
              className="block w-full pl-10 pr-3 py-2 border border-gray-200 rounded-lg leading-5 bg-gray-50 placeholder-gray-400 focus:outline-none focus:bg-white focus:ring-1 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <ul className="divide-y divide-gray-100">
          {filteredClients.map((client) => (
            <li key={client.id} className="hover:bg-gray-50 transition-colors">
              <div className="px-4 py-4 sm:px-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <div className="flex-shrink-0 h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold">
                      {client.fullName.charAt(0)}
                    </div>
                    <div className="ml-4">
                      <div className="text-sm font-medium text-blue-600">{client.fullName}</div>
                      <div className="flex items-center text-sm text-gray-500 mt-1">
                        {client.companyName && (
                          <span className="flex items-center mr-3">
                            <Building size={14} className="mr-1" />
                            {client.companyName}
                          </span>
                        )}
                        <span className="flex items-center">
                          <Mail size={14} className="mr-1" />
                          {client.email}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end text-sm text-gray-500">
                    <div className="flex items-center mb-1">
                      <Phone size={14} className="mr-1" />
                      {client.phone}
                    </div>
                    <div className="flex items-center">
                      <MapPin size={14} className="mr-1" />
                      {client.address}
                    </div>
                  </div>
                </div>
              </div>
            </li>
          ))}
          {filteredClients.length === 0 && (
            <li className="px-4 py-8 text-center text-gray-500">Aucun client trouvé.</li>
          )}
        </ul>
      </div>

      {/* --- Modal: New Client --- */}
      <Modal 
        isOpen={isClientModalOpen} 
        onClose={() => setIsClientModalOpen(false)} 
        title="Ajouter un nouveau client"
        footer={
          <button
            onClick={handleCreateClient}
            className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-blue-600 text-base font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:ml-3 sm:w-auto sm:text-sm"
          >
            Suivant : Créer Mission
          </button>
        }
      >
        <form className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Nom Complet</label>
            <input 
              type="text" 
              required
              className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
              value={newClient.fullName || ''}
              onChange={e => setNewClient({...newClient, fullName: e.target.value})}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Email</label>
              <input 
                type="email" 
                required
                className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                value={newClient.email || ''}
                onChange={e => setNewClient({...newClient, email: e.target.value})}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Téléphone</label>
              <input 
                type="text" 
                className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                value={newClient.phone || ''}
                onChange={e => setNewClient({...newClient, phone: e.target.value})}
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Entreprise</label>
            <input 
              type="text" 
              className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
              value={newClient.companyName || ''}
              onChange={e => setNewClient({...newClient, companyName: e.target.value})}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Adresse</label>
            <input 
              type="text" 
              className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
              value={newClient.address || ''}
              onChange={e => setNewClient({...newClient, address: e.target.value})}
            />
          </div>
        </form>
      </Modal>

      {/* --- Modal: New Mission --- */}
      <Modal 
        isOpen={isMissionModalOpen} 
        onClose={() => setIsMissionModalOpen(false)} 
        title={`Nouvelle mission pour ${createdClient?.fullName}`}
        footer={
          <button
            onClick={handleCreateMission}
            className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-green-600 text-base font-medium text-white hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 sm:ml-3 sm:w-auto sm:text-sm"
          >
            Créer & Générer Lien de Paiement
          </button>
        }
      >
        <form className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Titre de la mission</label>
            <input 
              type="text" 
              placeholder="Ex: Refonte site web"
              className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
              value={newMission.title}
              onChange={e => setNewMission({...newMission, title: e.target.value})}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Description</label>
            <textarea 
              rows={3}
              className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
              value={newMission.description}
              onChange={e => setNewMission({...newMission, description: e.target.value})}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Prix Total (FCFA)</label>
            <input 
              type="number" 
              className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
              value={newMission.totalPrice || ''}
              onChange={e => setNewMission({...newMission, totalPrice: Number(e.target.value)})}
            />
            {newMission.totalPrice ? (
               <p className="text-xs text-gray-500 mt-1">
                 Acompte (60%): <span className="font-bold text-gray-900">{(newMission.totalPrice * 0.6).toLocaleString()} FCFA</span>
               </p>
            ) : null}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Début</label>
              <input 
                type="date" 
                className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                value={newMission.startDate}
                onChange={e => setNewMission({...newMission, startDate: e.target.value})}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Fin estimée</label>
              <input 
                type="date" 
                className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                value={newMission.endDate}
                onChange={e => setNewMission({...newMission, endDate: e.target.value})}
              />
            </div>
          </div>
        </form>
      </Modal>

      {/* --- Modal: Payment Link --- */}
      <Modal 
        isOpen={isLinkModalOpen} 
        onClose={() => setIsLinkModalOpen(false)} 
        title="Lien de paiement généré"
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
            <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100">
                <Check className="h-6 w-6 text-green-600" />
            </div>
            <p className="text-sm text-gray-500">
                L'acompte a été créé. Envoyez ce lien à <strong>{createdClient?.fullName}</strong>.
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

export default Clients;