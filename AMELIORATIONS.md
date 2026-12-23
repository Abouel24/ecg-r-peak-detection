# Améliorations

## Validation sur MIT-BIH, enregistrement 100 (30 min)
2273 battements annotés : 2272 détectés, 1 manqué, 0 fausse détection.
Sensibilité 99,96 %, précision 100 %. Seuil fixe et adaptatif : même résultat sur cet enregistrement.
Évaluation en Python (`validation/evaluation.py`), avec un seul enregistrement, réputé facile.

## VHDL
`vhdl/fir_bp_serie.vhd` : passe-bande 5-15 Hz, 101 coefficients, un seul multiplieur, saturation.
Simulation GHDL sur 3600 échantillons : 0 écart avec le modèle en virgule fixe.
Seul le filtre est en VHDL. Il n’a pas été synthétisé ni testé sur carte.

## Relancer la simulation (dans validation/)
    ghdl -a --std=08 ../vhdl/fir_bp_serie.vhd ../vhdl/tb_fir_bp_serie.vhd
    ghdl -e --std=08 tb_fir_bp_serie
    ghdl -r --std=08 tb_fir_bp_serie
