import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { FirebaseService } from '../services/firebaseService'; // Use Real Service
import { Payment, Mission, Client, PaymentStatus } from '../types';
import { CheckCircle, Download, AlertTriangle, Lock } from 'lucide-react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';

declare global {
  interface Window {
    openKkiapayWidget: (config: any) => void;
  }
}

const PublicPayment: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [loading, setLoading] = useState(true);
  const [payment, setPayment] = useState<Payment | undefined>(undefined);
  const [mission, setMission] = useState<Mission | undefined>(undefined);
  const [client, setClient] = useState<Client | undefined>(undefined);
  const [isKkiaPayReady, setIsKkiaPayReady] = useState(false);

  // Load KkiaPay Script
  useEffect(() => {
    const script = document.createElement('script');
    script.src = "https://cdn.kkiapay.me/k.js";
    script.async = true;
    script.onload = () => setIsKkiaPayReady(true);
    document.body.appendChild(script);
    return () => {
      document.body.removeChild(script);
    };
  }, []);

  // Fetch Data & Real-time Listener
  useEffect(() => {
    const fetchData = async () => {
      if (!id) return;
      
      // 1. Initial Fetch
      try {
        const p = await FirebaseService.getPaymentById(id);
        if (p) {
          setPayment(p);
          // Fetch linked data (could be optimized, but ok for single view)
          const missions = await FirebaseService.getMissions();
          const clients = await FirebaseService.getClients();
          setMission(missions.find(m => m.id === p.missionId));
          setClient(clients.find(c => c.id === p.clientId));
          
          // 2. Setup Real-time Listener for status updates
          const unsub = onSnapshot(doc(db, 'paiements', id), (docSnap) => {
             const data = docSnap.data();
             if (data && data.status !== p.status) {
                 setPayment({ ...p, status: data.status, paidAt: data.paidAt?.toMillis() });
             }
          });
          return () => unsub();
        }
      } catch (e) {
        console.error("Error fetching payment", e);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id]);

  const handlePay = () => {
    if (!payment || !client || !window.openKkiapayWidget) return;

    window.openKkiapayWidget({
      amount: payment.amount,
      api_key: process.env.NEXT_PUBLIC_KKIAPAY_PUBLIC_KEY || "VOTRE_CLE_PUBLIQUE_KKIAPAY",
      sandbox: true, // Mettre à false en production
      email: client.email,
      phone: client.phone, // "22997000000" format required
      name: client.fullName,
      reason: `Paiement ${payment.type} - ${mission?.title}`,
      data: {
          paymentId: payment.id // Important pour le webhook
      }
    });
  };

  const handleDownloadInvoice = () => {
      // In production, this would open the Storage URL stored in the payment or invoice document
      if(payment?.id) alert("Téléchargement de la facture depuis Firebase Storage...");
  };

  if (loading) return <div className="flex h-screen items-center justify-center text-gray-500">Chargement...</div>;

  if (!payment || !mission || !client) {
    return (
      <div className="flex h-screen items-center justify-center flex-col text-red-500">
        <AlertTriangle size={48} className="mb-4" />
        <h1 className="text-xl font-bold">Lien de paiement invalide</h1>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center py-12 px-4 sm:px-6 lg:px-8">
      {/* Brand Header */}
      <div className="mb-8 text-center">
         <div className="mx-auto h-12 w-12 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold text-xl mb-2">L</div>
         <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Logonova Agency</h2>
         <p className="text-sm text-gray-500">Sécurisé par KKiaPay</p>
      </div>

      <div className="bg-white w-full max-w-lg rounded-2xl shadow-xl overflow-hidden border border-gray-100">
        {/* Payment Success View */}
        {payment.status === PaymentStatus.CONFIRMED ? (
            <div className="p-8 text-center">
                <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-green-100 mb-6">
                    <CheckCircle className="h-8 w-8 text-green-600" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Paiement Reçu !</h2>
                <p className="text-gray-500 mb-8">
                    Merci {client.fullName}. La transaction pour <strong>{mission.title}</strong> a été validée.
                </p>
                
                <div className="bg-gray-50 rounded-lg p-4 mb-6 text-left">
                    <div className="flex justify-between mb-2">
                        <span className="text-sm text-gray-500">Montant payé</span>
                        <span className="text-sm font-bold text-gray-900">{payment.amount.toLocaleString()} FCFA</span>
                    </div>
                    <div className="flex justify-between mb-2">
                        <span className="text-sm text-gray-500">Date</span>
                        <span className="text-sm text-gray-900">{new Date(payment.paidAt || Date.now()).toLocaleDateString()}</span>
                    </div>
                    {payment.kkiaPayTransactionId && (
                        <div className="flex justify-between">
                            <span className="text-sm text-gray-500">Référence</span>
                            <span className="text-sm text-gray-900 font-mono">{payment.kkiaPayTransactionId}</span>
                        </div>
                    )}
                </div>

                <button 
                    onClick={handleDownloadInvoice}
                    className="w-full flex items-center justify-center px-4 py-3 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none transition-all"
                >
                    <Download className="mr-2 h-4 w-4" />
                    Télécharger la Facture PDF
                </button>
            </div>
        ) : (
            // Payment Form View
            <div className="p-8">
                <div className="border-b border-gray-100 pb-6 mb-6">
                    <h1 className="text-xl font-bold text-gray-900">Paiement : {payment.type}</h1>
                    <p className="text-sm text-gray-500 mt-1">Mission: {mission.title}</p>
                </div>

                <div className="space-y-4 mb-8">
                    <div className="flex justify-between items-center py-2">
                        <span className="text-gray-600">Client</span>
                        <span className="font-medium text-gray-900">{client.fullName}</span>
                    </div>
                    <div className="flex justify-between items-center py-2">
                        <span className="text-gray-600">Description</span>
                        <span className="font-medium text-gray-900 text-right text-sm max-w-xs">{mission.description.substring(0, 50)}...</span>
                    </div>
                    <div className="flex justify-between items-center py-4 border-t border-gray-100 border-dashed">
                        <span className="text-lg font-bold text-gray-900">Total à payer</span>
                        <span className="text-2xl font-bold text-blue-600">{payment.amount.toLocaleString()} <span className="text-sm font-normal text-gray-500">FCFA</span></span>
                    </div>
                </div>

                {/* KKiaPay Widget Button */}
                <div className="space-y-4">
                    <button 
                        onClick={handlePay}
                        disabled={!isKkiaPayReady}
                        className={`w-full flex items-center justify-center px-4 py-4 border border-transparent rounded-xl shadow-md text-base font-bold text-white transition-all transform hover:scale-[1.02] ${!isKkiaPayReady ? 'bg-gray-400 cursor-not-allowed' : 'bg-[#2ECC71] hover:bg-[#27ae60]'}`}
                    >
                        Payer avec KKiaPay (Mobile Money / Carte)
                    </button>
                    <div className="flex items-center justify-center space-x-2 text-xs text-gray-400 mt-4">
                        <Lock size={12} />
                        <span>Paiement 100% sécurisé et chiffré</span>
                    </div>
                </div>
            </div>
        )}
      </div>
      
      <div className="mt-8 text-center text-xs text-gray-400">
        &copy; {new Date().getFullYear()} Logonova Agency. Tous droits réservés.
      </div>
    </div>
  );
};

export default PublicPayment;