# Détection des pics R sur un signal ECG

Filtrage d’un signal ECG, détection des pics R (méthode inspirée de Pan-Tompkins) et estimation de la fréquence cardiaque.

Projet en binôme : **Mohamed Azeddagh** et **Youssef Abouelmahassine**.
Master d’Excellence IISE, Université Ibn Zohr (Agadir), module FPGA, VHDL et Traitement de Signal Numérique, Pr. El Farnane, 2026.

![Pics R détectés](figures/fig5_pics_r.png)

## Chaîne de traitement
Passe-bande 5-15 Hz → dérivée → carré → intégration (150 ms) → seuil → pics R → fréquence cardiaque.
L’étude sous Simulink compare la double précision à un CAN 12 bits avec des coefficients Q1.15.

## Contenu
| Dossier | Contenu |
|---|---|
| `matlab/` | Script de filtrage et de détection |
| `vhdl/` | Filtre FIR (conception, non testé) |
| `figures/` | Résultats |
| `docs/` | Rapport |
| `demo/` | Simulateur interactif sur signal synthétique (ouvrir le fichier HTML) |

## Exécution
1. Télécharger `100.dat` depuis [MIT-BIH sur PhysioNet](https://physionet.org/content/mitdb/) et le placer dans `matlab/`.
2. Lancer `projet_ecg.m` dans MATLAB (Signal Processing et DSP System Toolbox).

## Limites connues
- Le script fourni traite 60 s avec des artefacts ajoutés (dont 50 Hz). Il diffère de la chaîne décrite dans le rapport (30 min, signal d’origine).
- Les coefficients du filtre VHDL ne réalisent pas un passe-bande 5-15 Hz (gain proche de 1 à 0 Hz). À corriger.
- Le VHDL n’a été ni simulé ni testé sur carte.
- Le modèle Simulink n’est pas inclus.
