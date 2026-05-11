# (RE)Sources Relationnelles — prototype

Stack : **React (Vite + TypeScript)** et **Python (FastAPI + SQLAlchemy + SQLite)**.

## Démarrage

1. **API** (terminal 1), depuis le dossier `backend` :

```bash
pip install -r requirements.txt
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

2. **Interface** (terminal 2), depuis le dossier `frontend` :

```bash
npm install
npm run dev
```

Ouvrir `http://localhost:5173`. Le proxy Vite envoie `/api` vers `http://127.0.0.1:8000` (modifiable, voir ci-dessous).

Comptes de démonstration (mot de passe partout : `demo1234`) : voir la page **Aide** dans l’application.

## WinError 10013 (Windows)

Ce code signifie en général **« accès refusé » sur une socket** (pas seulement « port occupé »). Pistes :

1. **Port déjà utilisé** — une autre instance tourne encore. Vérifier : `netstat -ano | findstr ":8000"` puis arrêter le processus (Gestionnaire des tâches, ou `taskkill /PID <pid> /F`).
2. **Changer de port pour l’API** — par exemple `8800` :
   ```bash
   python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8800
   ```
   Créer `frontend/.env.development` avec :
   ```env
   VITE_API_TARGET=http://127.0.0.1:8800
   ```
3. **Pare-feu / antivirus** — autoriser **Python** (ou le terminal utilisé) pour le trafic local, ou tester après désactivation temporaire pour isoler la cause.
4. **Conflit sur le port du front** — lancer `npm run dev:alt` (port **5180** ; le CORS backend inclut déjà ce port).

Préférer `--host 127.0.0.1` plutôt que `0.0.0.0` en local si le pare-feu bloque l’écoute sur toutes les interfaces.

## Portée du prototype

Catalogue public, comptes, création de ressources (brouillon / validation), commentaires, progression (favoris, exploité, mis de côté), modération, administration (statistiques, catégories, création de comptes staff pour super-admin). Pour la production : RGPD, RGAA, secrets forts, base PostgreSQL, tests automatisés.
