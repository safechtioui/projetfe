from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import joblib
import numpy as np
from fastapi import FastAPI
from pydantic import BaseModel, Field

from train import METADATA_PATH, MODEL_PATH, SKILLS, feature_vector, train_model


class ScoringRequest(BaseModel):
    moyenne: float = Field(default=0.0, ge=0.0, le=20.0)
    niveau: str = ""
    ecole: str = ""
    competences: str = ""
    sujetPfe: str = ""
    description: str = ""


class ScoringResponse(BaseModel):
    score: float
    confidence: float
    recommendation: str
    reasons: list[str]
    source: str
    modelVersion: str


app = FastAPI(title="InternshipFlow AI Model", version="1.0.0")


def load_bundle() -> dict[str, Any]:
    if not MODEL_PATH.exists():
        train_model()
    return joblib.load(MODEL_PATH)


def load_metadata() -> dict[str, Any]:
    if not METADATA_PATH.exists():
        train_model()
    return json.loads(METADATA_PATH.read_text(encoding="utf-8"))


def build_reasoning(payload: ScoringRequest, features: list[float], importances: list[float]) -> list[str]:
    ranked = sorted(
        zip(load_metadata()["feature_names"], features, importances),
        key=lambda item: item[1] * item[2],
        reverse=True,
    )
    reasons: list[str] = []
    for feature_name, value, _ in ranked[:3]:
        if value <= 0:
            continue
        if feature_name == "moyenne":
            reasons.append(f"Moyenne academique solide ({payload.moyenne}/20)")
        elif feature_name == "alignement_sujet":
            reasons.append("Les competences sont bien alignees avec le sujet propose")
        elif feature_name == "competences_count":
            reasons.append("Le profil declare plusieurs competences pertinentes")
        elif feature_name == "ecole_ingenierie":
            reasons.append("Le parcours vient d'une ecole d'ingenierie compatible")
        elif feature_name == "niveau_ingenierie":
            reasons.append("Le niveau d'etude ingenierie renforce le dossier")
        elif feature_name == "niveau_m2":
            reasons.append("Le niveau M2 est favorable pour un stage de fin d'etudes")
        elif feature_name == "profil_completude":
            reasons.append("Le profil etudiant est bien renseigne")
        elif feature_name == "richesse_description":
            reasons.append("La description de candidature est suffisamment detaillee")
    if not reasons:
        reasons.append("Le modele a detecte un potentiel moyen avec peu de signaux forts")
    return reasons


@app.on_event("startup")
def startup() -> None:
    load_bundle()
    load_metadata()


@app.get("/health")
def health() -> dict[str, Any]:
    metadata = load_metadata()
    return {
        "status": "UP",
        "modelVersion": metadata["model_version"],
        "samplesCount": metadata["samples_count"],
    }


@app.post("/predict", response_model=ScoringResponse)
def predict(payload: ScoringRequest) -> ScoringResponse:
    bundle = load_bundle()
    metadata = load_metadata()
    vector = np.array([feature_vector(
        {
            "moyenne": payload.moyenne,
            "niveau": payload.niveau,
            "ecole": payload.ecole,
            "competences": payload.competences,
            "sujet_pfe": payload.sujetPfe,
            "description": payload.description,
        }
    )], dtype=float)
    raw_score = float(bundle["model"].predict(vector)[0])
    score = round(max(0.0, min(100.0, raw_score)), 1)
    confidence = round(min(0.96, 0.55 + (abs(score - 50.0) / 100.0)), 2)
    recommendation = "FORT_POTENTIEL" if score >= 75 else "MOYEN_POTENTIEL" if score >= 55 else "A_REVOIR"
    reasons = build_reasoning(payload, vector[0].tolist(), list(bundle["model"].feature_importances_))
    return ScoringResponse(
        score=score,
        confidence=confidence,
        recommendation=recommendation,
        reasons=reasons,
        source="ml-model",
        modelVersion=metadata["model_version"],
    )


@app.post("/retrain")
def retrain() -> dict[str, Any]:
    train_model()
    return {"status": "retrained", **health()}
