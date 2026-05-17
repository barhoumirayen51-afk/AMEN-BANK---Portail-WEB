# Guide d'Utilisation et Récapitulatif du Portail

Ce tableau résume le fonctionnement et l'accès aux différentes sections du portail AI-Insight Amen Bank.

| Page | Accès | Fonctionnalités Clés | Visibilité |
| :--- | :--- | :--- | :--- |
| **Connexion (Login)** | Public | Authentification sécurisée, Inscription. | Accessible à tous. |
| **Tableau de Bord** | Utilisateurs connectés | 6 rapports Power BI, Bannière de bienvenue personnalisée. | Consultant & Admin. |
| **Administration** | **Administrateurs uniquement** | Gestion complète des utilisateurs (Ajout, Liste, Suppression). | Admin seulement. |

## Comment naviguer ?

1.  **Dashboard** : Après la connexion, vous arrivez ici. Utilisez les onglets en haut pour changer de rapport Power BI.
2.  **Administration** : Si vous êtes Admin, un bouton **"Admin"** apparaît dans la barre de navigation en haut à droite. Cliquez dessus pour gérer les comptes.
3.  **Déconnexion** : Utilisez le bouton rouge (icône de sortie) en haut à droite pour quitter votre session en toute sécurité.

## Rappel technique pour l'exécution

| Composant | Commande / Action | URL par défaut |
| :--- | :--- | :--- |
| **Projet Complet** | Double-clic sur `lancer.bat` | `http://localhost:5173` |
| **Backend API** | `uvicorn main:app` (dans /backend) | `http://localhost:8000` |
| **Frontend UI** | `npm run dev` (dans /client) | `http://localhost:5173` |
