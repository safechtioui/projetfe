# AI Service

Ce service fournit un vrai modele de scoring pour les candidatures.

## Demarrage local

```powershell
cd ai-service
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python train.py
uvicorn app:app --host 0.0.0.0 --port 8090
```

## Endpoints

- `GET /health`
- `POST /predict`
- `POST /retrain`

## Donnees d'entrainement

Le fichier `training_data.json` peut contenir des exemples reels sous cette forme :

```json
[
  {
    "moyenne": 15.6,
    "niveau": "M2",
    "ecole": "ESPRIT",
    "competences": "java, spring boot, angular, docker",
    "sujet_pfe": "Portail RH intelligent",
    "description": "Projet de recrutement avec scoring IA",
    "score": 84.0
  }
]
```
