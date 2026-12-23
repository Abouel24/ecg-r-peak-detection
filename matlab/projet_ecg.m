%% Projet : Filtrage d'un signal ECG et detection des pics R
% Module : FPGA, VHDL et Traitement de Signal Numerique (Master IISE S3)
% Auteurs : Mohamed Azeddagh et Youssef Abouelmahassine
%
% Equivalent MATLAB du script projet_ecg.py.
% Signal : enregistrement 100 de la base MIT-BIH (PhysioNet), fs = 360 Hz.
% Telecharger 100.dat depuis https://physionet.org/files/mitdb/1.0.0/
% et le placer dans le dossier courant, ou utiliser la fonction rdmat/rdsamp
% de la WFDB Toolbox si elle est installee.
clear; clc; close all;
rng(42);

%% 1. Lecture du signal (format 212 : 2 voies, 12 bits)
fs = 360; duree = 60; N = fs*duree;
fid = fopen('100.dat','rb');
if fid < 0
    error('Fichier 100.dat introuvable : le telecharger depuis PhysioNet.');
end
b = fread(fid, [3, N], 'uint8'); fclose(fid);
ch1 = b(1,:) + 256*bitand(b(2,:), 15);          % voie MLII
ch1(ch1 >= 2048) = ch1(ch1 >= 2048) - 4096;     % complement a 2
ecg_clean = (ch1 - 1024)/200;                   % gain 200 adu/mV
t = (0:N-1)/fs;

%% 2. Artefacts controles (pour mesurer l'effet du filtrage)
derive = 0.25*sin(2*pi*0.3*t);                  % respiration / mouvement
secteur = 0.08*sin(2*pi*50*t);                  % interference 50 Hz
bruit = 0.03*randn(size(t));                    % bruit musculaire (EMG)
ecg_brut = ecg_clean + derive + secteur + bruit;

%% 3. Filtrage : passe-bande Butterworth 0,5-40 Hz + notch 50 Hz
[b_bp, a_bp] = butter(4, [0.5 40]/(fs/2), 'bandpass');
[b_nt, a_nt] = iirnotch(50/(fs/2), 50/(fs/2)/30);
ecg_filt = filtfilt(b_nt, a_nt, filtfilt(b_bp, a_bp, ecg_brut));

%% 4. Spectre avant / apres (FFT, fenetre de Hann)
fen = hann(N)';
S_brut = 20*log10(abs(fft(ecg_brut.*fen))/N + 1e-12);
S_filt = 20*log10(abs(fft(ecg_filt.*fen))/N + 1e-12);
f = (0:N-1)*fs/N;

%% 5. Detection des pics R (principe de Pan-Tompkins)
derivee = gradient(ecg_filt)*fs;                % accentue les pentes du QRS
carre = derivee.^2;                             % energie, valeurs positives
win = round(0.150*fs);                          % fenetre d'integration 150 ms
integre = conv(carre, ones(1,win)/win, 'same');
seuil = 0.35*prctile(integre, 99.5);            % seuil adaptatif simplifie
[~, cand] = findpeaks(integre, 'MinPeakHeight', seuil, ...
                      'MinPeakDistance', round(0.2*fs));  % refractaire 200 ms
pics = zeros(size(cand));
for k = 1:numel(cand)                           % raffinement : max local
    lo = max(1, cand(k)-round(0.1*fs));
    hi = min(N, cand(k)+round(0.1*fs));
    [~, idx] = max(ecg_filt(lo:hi));
    pics(k) = lo + idx - 1;
end
pics = unique(pics);

%% 6. Intervalles RR, frequence cardiaque, variabilite (VFC)
RR = diff(pics)/fs;                             % secondes
FC = 60./RR;                                    % bpm instantanee
fprintf('Pics R detectes : %d\n', numel(pics));
fprintf('FC moyenne : %.2f bpm (min %.2f, max %.2f)\n', mean(FC), min(FC), max(FC));
fprintf('RR moyen : %.1f ms | SDNN : %.2f ms | RMSSD : %.2f ms\n', ...
        mean(RR)*1000, std(RR)*1000, sqrt(mean(diff(RR).^2))*1000);

%% 7. Figures
z = t >= 5 & t <= 15;
figure; subplot(2,1,1); plot(t(z), ecg_brut(z)); grid on;
title('ECG brut'); ylabel('Amplitude (mV)');
subplot(2,1,2); plot(t(z), ecg_filt(z)); grid on;
title('ECG filtre'); xlabel('Temps (s)'); ylabel('Amplitude (mV)');

figure; plot(f(f<=100), S_brut(f<=100), f(f<=100), S_filt(f<=100)); grid on;
xlabel('Frequence (Hz)'); ylabel('Amplitude (dB)');
legend('Brut','Filtre'); title('Spectre avant / apres filtrage');

figure; plot(t, ecg_filt); hold on;
plot(t(pics), ecg_filt(pics), 'ro'); grid on;
xlabel('Temps (s)'); ylabel('Amplitude (mV)');
title(sprintf('Pics R detectes (%d)', numel(pics)));

figure; plot(t(pics(2:end)), RR*1000, 'o-'); grid on;
xlabel('Temps (s)'); ylabel('RR (ms)'); title('Tachogramme');
