# Rapport de Réalisation : Portail AI-Insight Amen Bank

Ce document résume les étapes techniques et les fonctionnalités implémentées pour la création du portail analytique d'Amen Bank.

## 1. Vue d'Ensemble du Projet
Le portail **AI-Insight Amen Bank** est une plateforme web moderne conçue pour centraliser les rapports Power BI et offrir une gestion sécurisée des utilisateurs. Il a été optimisé pour une exécution locale rapide et une expérience utilisateur premium.

## 2. Architecture Technique
Le projet repose sur une architecture Full-Stack découplée :

### Frontend (Client)
- **Framework** : React.js avec Vite (pour une rapidité de chargement maximale).
- **Styling** : Tailwind CSS (pour le responsive) et Vanilla CSS (pour les effets de design avancés).
- **Design System** : Thème sombre (Dark Mode) avec effets de "Glassmorphism" et dégradés aux couleurs de la banque.

### Backend (Serveur API)
- **Framework** : FastAPI (Python).
- **Base de données** : PostgreSQL (connectée via psycopg2 pour une gestion robuste des données).
- **Authentification** : Gestion des tokens JWT pour sécuriser l'accès aux tableaux de bord.
- **Stockage Persistant** : Utilisation de tables relationnelles pour les utilisateurs et les sessions.

## 3. Fonctionnalités Implémentées

### Authentification & Sécurité (RBAC)
- **Système de Rôles** : Distinction entre **Administrateurs** (accès complet) et **Consultants** (accès aux dashboards uniquement).
- **Page de Connexion** : Interface modernisée avec un design horizontal et le logo Amen Bank.

### Tableau de Bord (Dashboard)
- **KPIs en Temps Réel** : Cartes dynamiques affichant le total des comptes, transactions, crédits et agences.
- **Analytique Avancée** : Graphique d'évolution mensuelle des ouvertures de comptes (2022-2025) utilisant Recharts.
- **Moteur de Recherche d'Agences** : Barre de recherche avec autocomplétion pour explorer les statistiques par agence (clients, ressources moyennes).
- **Bannière de Bienvenue** : Carte interactive affichant le nom de l'utilisateur, son rôle et la date actuelle.
- **Centralisation Power BI** : Intégration de 6 onglets analytiques via des iframes Power BI.
- **Navigation Dynamique** : Badges de rôle dans la navbar (Vert pour Admin, Bleu pour Consultant).

## 4. Intégration du Data Warehouse (DWH)
Le portail est désormais connecté directement au schéma `dwh` de la base PostgreSQL :
- **KPIs** : Calculés dynamiquement via des agrégations SQL complexes.
- **Evolution** : Analyse temporelle basée sur la table de dimension temps.
- **Agences** : Jointures multi-tables pour obtenir une vue à 360° des performances par point de vente.

## 4. Personnalisation Visuelle (UI/UX)
Une attention particulière a été portée à l'identité visuelle de la banque :
- **Logo Officiel** : Intégration du logo avec la sphère et le texte arabe/français.
- **Slogan** : Mise en place du slogan officiel : *"le partenaire de ton succès"*.
- **Mise en page Login** : Refonte totale de la page de connexion avec une disposition horizontale, un logo grand format à droite et un formulaire élégant à gauche.

## 5. Optimisation et Nettoyage
Le projet a subi une phase de nettoyage rigoureuse pour garantir sa performance :
- **Simplification** : Retrait des dépendances IA/LLM complexes pour se concentrer sur l'outil de BI.
- **Suppression de Docker** : Transition vers un mode d'exécution direct (plus simple pour les démonstrations locales).
- **Nettoyage de fichiers** : Suppression de tous les fichiers inutiles (caches, configurations redondantes, documentation obsolète).

## 6. Guide d'Exécution
Le lancement du projet est automatisé via un script unique :
1. Exécuter le fichier `lancer.bat`.
2. Le Backend démarre sur `http://localhost:8000`.
3. Le Frontend démarre sur `http://localhost:5173` et s'ouvre automatiquement dans le navigateur.

---
*Réalisé pour le Projet de Fin d'Études (PFE) - Amen Bank AI Insight Portal*
