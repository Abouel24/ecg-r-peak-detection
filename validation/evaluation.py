"""Validation sur MIT-BIH 100. pip install numpy scipy wfdb ; placer 100.dat/.hea/.atr ici."""
import numpy as np, wfdb
from scipy.signal import firwin, find_peaks
r=wfdb.rdrecord('100'); ann=wfdb.rdann('100','atr'); fs=r.fs
x=np.round((r.p_signal[:,0])*200).astype(np.int64)*16          # Q1.15, 12 bits utiles
h=np.round(firwin(101,[5,15],pass_zero=False,fs=fs)*32768).astype(np.int64)
y=np.clip(np.convolve(x,h)[:len(x)]>>15,-32768,32767)
z=np.convolve(np.diff(y,prepend=0).astype(float)**2,np.ones(54)/54)[:len(x)]
cand,_=find_peaks(z,distance=72)
def detect(adaptatif):
    mx=z[101:10*fs].max(); spk,npk=.6*mx,.05*mx; out=[]
    for c in cand[cand>101]:
        th=npk+.25*(spk-npk) if adaptatif else .35*mx
        if adaptatif and out and c-out[-1]>500: th*=.5
        if z[c]>th: out.append(c); spk=.125*z[c]+.875*spk
        else: npk=.125*z[c]+.875*npk
    return np.array(out)-(50+27)                                 # retard de la chaine
ref=np.array([s for s,k in zip(ann.sample,ann.symbol) if k in 'NLRBAaJSVrFejnE/fQ'])
for nom,a in (('seuil fixe',False),('seuil adaptatif',True)):
    d=detect(a); libre=np.ones(len(d),bool); tp=0
    for s in ref:
        j=np.where(libre&(np.abs(d-s)<=int(.15*fs)))[0]
        if len(j): libre[j[0]]=False; tp+=1
    print(f'{nom}: {len(ref)} battements, VP={tp}, FN={len(ref)-tp}, FP={len(d)-tp}, '
          f'sensibilite={100*tp/len(ref):.2f} %, precision={100*tp/len(d):.2f} %')
np.savetxt('entree.txt',x[:3600],fmt='%d'); np.savetxt('attendu.txt',y[:3600],fmt='%d')
np.savetxt('coeffs.txt',h,fmt='%d')
