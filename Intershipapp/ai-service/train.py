from __future__ import annotations

import json
import random
from dataclasses import dataclass, asdict
from pathlib import Path
from typing import Any

import joblib
import numpy as np
from sklearn.ensemble import RandomForestRegressor


BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = BASE_DIR / "model.joblib"
METADATA_PATH = BASE_DIR / "model-metadata.json"
TRAINING_DATA_PATH = BASE_DIR / "training_data.json"

LEVELS = ["L3", "M1", "M2", "Ingenierie"]
SCHOOLS = [
    "ESPRIT",
    "SUPCOM",
    "ENIT",
    "INSAT",
    "FST",
    "ISI",
    "ISET",
    "ENISO",
]
SKILLS = [
    "java",
    "spring",
    "spring boot",
    "angular",
    "typescript",
    "javascript",
    "python",
    "sql",
    "docker",
    "git",
    "camunda",
    "machine learning",
    "data analysis",
    "linux",
    "microservices",
    "rest api",
]
TOPICS = [
    "application web de gestion des stages",
    "portail RH avec angular et spring boot",
    "workflow camunda pour le recrutement",
    "tableau de bord analytique pour les candidatures",
    "plateforme GED avec alfresco",
    "moteur de scoring IA pour les stages PFE",
    "systeme de notification temps reel",
]


@dataclass
class TrainingSample:
    moyenne: float
    niveau: str
    ecole: str
    competences: str
    sujet_pfe: str
    description: str
    score: float


def normalize(value: str | None) -> str:
    return (value or "").strip().lower()


def feature_vector(sample: dict[str, Any]) -> list[float]:
    niveau = normalize(sample.get("niveau"))
    ecole = normalize(sample.get("ecole"))
    competences = normalize(sample.get("competences"))
    sujet = normalize(sample.get("sujet_pfe"))
    description = normalize(sample.get("description"))
    text = f"{sujet} {description}"

    skills = [skill for skill in SKILLS if skill in competences]
    aligned = [skill for skill in skills if skill in text]
    profile_fields = [
        sample.get("moyenne"),
        sample.get("niveau"),
        sample.get("ecole"),
        sample.get("competences"),
    ]

    return [
        float(sample.get("moyenne") or 0.0),
        1.0 if niveau == "l3" else 0.0,
        1.0 if niveau == "m1" else 0.0,
        1.0 if niveau == "m2" else 0.0,
        1.0 if "ingen" in niveau else 0.0,
        float(sum(1 for value in profile_fields if value not in (None, "", []))),
        float(len(skills)),
        float(len(aligned)),
        1.0 if any(key in ecole for key in ("esprit", "supcom", "ensi", "polytech", "enit", "insat")) else 0.0,
        float(len(text.split())),
        float(len(competences.split(","))) if competences else 0.0,
    ]


def heuristic_score(sample: dict[str, Any]) -> float:
    moyenne = max(0.0, min(20.0, float(sample.get("moyenne") or 0.0)))
    features = feature_vector(sample)
    score = 0.0
    score += (moyenne / 20.0) * 45.0
    score += features[3] * 6.0
    score += features[4] * 10.0
    score += min(features[6] * 3.0, 18.0)
    score += min(features[7] * 4.0, 12.0)
    score += features[8] * 5.0
    score += min(features[5] * 1.5, 8.0)
    score += random.uniform(-4.0, 4.0)
    return round(max(0.0, min(100.0, score)), 2)


def generate_random_sample() -> TrainingSample:
    niveau = random.choice(LEVELS)
    skills = random.sample(SKILLS, k=random.randint(3, 8))
    topic = random.choice(TOPICS)
    moyenne = round(random.uniform(9.0, 18.5), 2)
    payload = {
        "moyenne": moyenne,
        "niveau": niveau,
        "ecole": random.choice(SCHOOLS),
        "competences": ", ".join(skills),
        "sujet_pfe": topic,
        "description": f"Projet autour de {topic} avec {', '.join(skills[:3])}.",
    }
    return TrainingSample(score=heuristic_score(payload), **payload)


def load_samples() -> list[TrainingSample]:
    samples = [generate_random_sample() for _ in range(500)]

    if TRAINING_DATA_PATH.exists():
        raw_samples = json.loads(TRAINING_DATA_PATH.read_text(encoding="utf-8"))
        for raw in raw_samples:
            payload = {
                "moyenne": float(raw.get("moyenne") or 0.0),
                "niveau": raw.get("niveau", ""),
                "ecole": raw.get("ecole", ""),
                "competences": raw.get("competences", ""),
                "sujet_pfe": raw.get("sujet_pfe", ""),
                "description": raw.get("description", ""),
            }
            score = raw.get("score")
            samples.append(
                TrainingSample(
                    score=float(score) if score is not None else heuristic_score(payload),
                    **payload,
                )
            )
    return samples


def train_model() -> None:
    random.seed(42)
    np.random.seed(42)

    samples = load_samples()
    rows = [asdict(sample) for sample in samples]
    x = np.array([feature_vector(row) for row in rows], dtype=float)
    y = np.array([row["score"] for row in rows], dtype=float)

    model = RandomForestRegressor(
        n_estimators=180,
        max_depth=8,
        min_samples_leaf=3,
        max_features="sqrt",
        random_state=42,
    )
    model.fit(x, y)

    feature_names = [
        "moyenne",
        "niveau_l3",
        "niveau_m1",
        "niveau_m2",
        "niveau_ingenierie",
        "profil_completude",
        "competences_count",
        "alignement_sujet",
        "ecole_ingenierie",
        "richesse_description",
        "nombre_competences_declarees",
    ]

    joblib.dump({"model": model, "feature_names": feature_names}, MODEL_PATH)
    metadata = {
        "model_version": "rf-v1",
        "samples_count": len(samples),
        "feature_names": feature_names,
    }
    METADATA_PATH.write_text(json.dumps(metadata, indent=2), encoding="utf-8")


if __name__ == "__main__":
    train_model()
